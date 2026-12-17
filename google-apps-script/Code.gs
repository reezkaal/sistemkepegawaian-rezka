/**
 * HRIS PPSDMPU — Google Apps Script Web App
 *
 * Endpoint:
 *   GET ?resource=all          → { employees: RemoteEmployeeRow[], leave: RemoteLeaveYearRow[] }
 *   GET ?resource=employees    → RemoteEmployeeRow[]   (backward-compat)
 *   GET ?resource=leave        → RemoteLeaveYearRow[]  (backward-compat)
 *   GET ?resource=persuratan   → NaskahItem[]
 *   GET ?resource=upt          → RemoteEmployeeRow[]
 *   GET ?resource=peta-jabatan → RemotePetaJabatanPayload
 *
 * Deploy sebagai Web App:
 *   - Execute as: Me
 *   - Who has access: Anyone
 *
 * Lihat docs/google-apps-script.md untuk panduan deploy lengkap.
 *
 * DATA MINIMIZATION (keamanan):
 * Script ini HANYA mengembalikan field yang dibutuhkan oleh type Employee,
 * LeaveRecord, dan LeaveYearValue di aplikasi frontend. Seluruh kolom
 * spreadsheet lain tidak dikirim ke client.
 *
 * CACHE:
 * Hasil getAllData_() di-cache via CacheService.getScriptCache() selama
 * CACHE_TTL_SECONDS. Cache miss/expired: baca Spreadsheet, simpan cache,
 * return. Cache hit: parse JSON, return langsung (tanpa baca Spreadsheet).
 * Jika data terlalu besar untuk cache (> 100 KB), fallback ke Spreadsheet.
 * Endpoint ?resource=employees dan ?resource=leave tetap tanpa cache
 * (backward-compat, jarang dipakai oleh frontend saat ini).
 *
 * CATATAN KOLOM (0-indexed, berdasarkan baris ke-6 sheet DUK):
 *   0=NO | 1=PEGAWAI | 2=NIP | 3=TMT Gol | 4=GOL | 5=Pendidikan(angkat)
 *   6=TMT Angkat | 7=TMT Jabatan | 8=JABATAN | 9=KLS JABATAN | 10=ESELON
 *   11=STATUS | 12=SATKER | 13=BIDANG/BAGIAN | 14=SUB BAGIAN
 *   15=NO.ABSENSI | 16=JK | 17=TEMPAT LAHIR | 18=TTL | 19=AGAMA
 *   20=Depan(gelar) | 21=Belakang | 22=Tingkat(pendidikan) | 23=Thn Lulus
 *   24=Institusi | 25=Jurusan | 26=ALAMAT | 27=EMAIL PRIBADI | 28=EMAIL DINAS
 *   29=ID BKN | 30=KERPEG | 31,32=(kosong) | 33=NIK | 34=NO HP
 *   35=NAMA REK | 36=NO REK | 37=BANK | 38=NPWP | 39-44=(kosong)
 *   45-47=N-2/N-1/N 2024 | 48-50=2025 | 51-53=2026 | 54-56=2027
 *   57-59=2028 | 60-62=2029 | 63-65=2030 | 66-68=2031 | 69-71=2032 | 72-74=2033
 */

// === Konfigurasi ===

var SPREADSHEET_ID = '1KKsrAxfSZ0XOLocHBg82eMZwtYeFtYF_1KTpTHXzz_8';
// Fallback langsung ke spreadsheet DUK sumber apabila tab DUK pada SPREADSHEET_ID
// memakai IMPORTRANGE yang gagal/kosong saat dibaca server-side oleh Apps Script.
var MASTER_DUK_SPREADSHEET_ID = '1hrVRcCnnr9Ge0LaYliCflQcomPtUSDpCiHeTqWmku-0';
var SHEET_NAME = 'DUK';

var REKAP_CUTI_SHEET_NAME = 'REKAP CUTI';
var REKAP_CUTI_DATA_START_ROW = 10;
var REKAP_CUTI_LAST_COL = 32; // Kolom A..AF (11-12=SISA N-1/N, 13-19=Jenis Cuti, 20-31=Bulan Jan-Des)

var REKAP_JENIS_COLS = [
  { col: 13, kode: 'CUTI', jenis: 'Cuti Tahunan' },
  { col: 14, kode: 'CBSR', jenis: 'Cuti Besar' },
  { col: 15, kode: 'CSKT', jenis: 'Cuti Sakit' },
  { col: 16, kode: 'CBSN', jenis: 'Cuti Bersalin' },
  { col: 17, kode: 'CKAP', jenis: 'Cuti Karena Alasan Penting' },
  { col: 18, kode: 'CLTN', jenis: 'Cuti Diluar Tanggungan Negara' },
  { col: 19, kode: 'SKIT', jenis: 'Sakit' }
];

var UPT_SHEET_NAME = 'UPT';
var UPT_DATA_START_ROW = 4;
var UPT_LAST_COL = 26;

var PERSURATAN_SPREADSHEET_ID = '17qiF2ZrxbrQrHopfVuaUFxKBfkS4YBqNiktS2Xm0UUg';
var PERSURATAN_SHEET_NAME = 'Persuratan';
var PERSURATAN_DATA_START_ROW = 2;
var PERSURATAN_LAST_COL = 9;

var PETA_JABATAN_SPREADSHEET_ID = '1r8tUNNo5OykstEY45NWOH6WQ9tCtOTUM4_4jno40vm4';
var PETA_JABATAN_CACHE_KEY = 'hris_peta_jabatan_data_v3';

/**
 * Baris data pertama (1-indexed). Sheet DUK memiliki 7 baris header:
 *   Baris 1-5 = sub-header dan label grup kolom
 *   Baris 6   = header kolom utama (NO, PEGAWAI, NIP, ...)
 *   Baris 7   = nomor kolom (1, 2, 3, ...)
 *   Baris 8+  = data pegawai
 */
var DATA_START_ROW = 8;

/** Tahun-tahun yang dibaca untuk nilai cuti (sesuai blok kolom di DUK). */
var LEAVE_YEARS = [2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

/** Indeks kolom 0-based untuk N-2 tahun pertama (2024). */
var LEAVE_COL_START = 45;

/**
 * Kolom terakhir (1-indexed) yang dibutuhkan employees: kolom 39 (NPWP, 0-based=38).
 * Tidak perlu baca kolom 40-75+ untuk endpoint employees.
 */
// Kolom terakhir untuk endpoint ?resource=employees (1-based).
// Mencakup kolom AKTIF KERJA (2024..2033, JAN..DES) di kolom 77..196 (0-based 76..195).
var AKTIF_YEARS = [2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];
var AKTIF_COL_START = 76; // 0-based index untuk 2024 JAN
var AKTIF_LAST_COL = 196; // 1-based index untuk 2033 DES
var EMPLOYEES_LAST_COL = 196;

/**
 * Kolom terakhir (1-indexed) yang dibutuhkan leave: kolom 75 (0-based=74,
 * yaitu N tahun 2033 = LEAVE_COL_START + 9*3 + 2 = 45+29 = 74, 1-indexed=75).
 */
var LEAVE_LAST_COL = 75;

/**
 * Cache key untuk CacheService. Satu key menyimpan seluruh gabungan
 * employees + leave (?resource=all) sebagai JSON string.
 */
var CACHE_KEY = 'hris_all_data_v2';

/**
 * TTL cache dalam detik.
 * 180 detik (3 menit): cukup fresh untuk sistem internal yang datanya
 * jarang berubah, cukup lama untuk mengurangi Spreadsheet reads.
 * Maksimum CacheService GAS: 21600 detik (6 jam).
 */
var CACHE_TTL_SECONDS = 180;

// === Autentikasi Shared Secret (Opsional — Wajib di Produksi) ===

/**
 * Validasi shared secret dari Script Properties (`GAS_API_SECRET`).
 *
 * Cara mengaktifkan di Google Apps Script:
 * 1. Buka Project Settings (ikon gerigi) -> Script Properties -> Add script property
 * 2. Property: GAS_API_SECRET | Value: <string acak panjang yang sama dengan env Vercel>
 * 3. Deploy ulang Web App (New version).
 *
 * Apabila properti GAS_API_SECRET belum diisi, permintaan tetap diteruskan agar
 * proses rollout tidak memutus aplikasi sebelum kedua sisi dikonfigurasi.
 */
function verifyApiToken_(e) {
  var expected = PropertiesService.getScriptProperties().getProperty('GAS_API_SECRET');
  if (!expected) return true;

  var provided = e && e.parameter && e.parameter.token ? String(e.parameter.token) : '';
  var maxLen = Math.max(expected.length, provided.length);
  var diff = expected.length ^ provided.length;
  for (var i = 0; i < maxLen; i++) {
    diff |= (expected.charCodeAt(i) || 0) ^ (provided.charCodeAt(i) || 0);
  }
  return diff === 0;
}

// === Entry Point ===

function doGet(e) {
  if (!verifyApiToken_(e)) {
    return errorResponse_('Unauthorized: token API tidak valid atau tidak ditemukan.');
  }

  var resource = e && e.parameter && e.parameter.resource;
  var forceRefresh = e && e.parameter && e.parameter.refresh === '1';

  try {
    var data;
    if (resource === 'all') {
      data = getAllDataCached_();
    } else if (resource === 'employees') {
      data = getEmployees_();
    } else if (resource === 'leave') {
      data = getLeaveRecords_();
    } else if (resource === 'persuratan') {
      data = getPersuratan_();
    } else if (resource === 'upt') {
      data = getUptEmployees_();
    } else if (resource === 'peta-jabatan') {
      data = getPetaJabatanCached_(forceRefresh);
    } else {
      return errorResponse_('Parameter ?resource= tidak valid. Gunakan "all", "employees", "leave", "persuratan", "upt", atau "peta-jabatan".');
    }
    return jsonResponse_(data);
  } catch (err) {
    return errorResponse_('Gagal memproses permintaan.');
  }
}

// === Cache Layer ===

/**
 * Ambil data gabungan employees + leave, dengan cache.
 *
 * Alur:
 * 1. Cek CacheService.getScriptCache() — jika ada, parse JSON dan return.
 * 2. Jika tidak ada / expired — baca Spreadsheet via getAllData_().
 * 3. Serialize ke JSON — coba simpan ke cache.
 *    Jika data > 100 KB, put() gagal — tangkap error, lanjut tanpa cache.
 *    Data tetap dikembalikan ke caller.
 * 4. Return data.
 */
function getAllDataCached_() {
  var cache = CacheService.getScriptCache();

  // Cache hit
  var cached = cache.get(CACHE_KEY);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch (_parseErr) {
      // Cache rusak/corrupt — lanjut baca Spreadsheet
    }
  }

  // Cache miss atau expired — baca Spreadsheet
  var data = getAllData_();

  // Coba simpan ke cache — graceful fallback jika gagal (mis. data > 100 KB)
  try {
    cache.put(CACHE_KEY, JSON.stringify(data), CACHE_TTL_SECONDS);
  } catch (_cacheErr) {
    // Tidak mempengaruhi response — data tetap dikembalikan.
  }

  return data;
}

// === All Resource (baca spreadsheet 1x, return keduanya) ===

/**
 * Baca spreadsheet SEKALI hingga kolom LEAVE_LAST_COL, proses employees dan
 * leave dari data yang sama. Menghindari 2 round-trip pembacaan sheet.
 * Dipanggil hanya oleh getAllDataCached_().
 */
function getAllData_() {
  var rows = getDataRowsUpTo_(Math.max(LEAVE_LAST_COL, AKTIF_LAST_COL));
  return {
    employees: buildEmployees_(rows),
    leave: buildLeaveRecords_(rows)
  };
}

// === Employee Resource ===

function getEmployees_() {
  var rows = getDataRowsUpTo_(EMPLOYEES_LAST_COL);
  return buildEmployees_(rows);
}

function getCurrentYearMonth_() {
  var parts = Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM').split('-');
  return {
    year: parseInt(parts[0], 10),
    month: parseInt(parts[1], 10) - 1
  };
}

var AKTIF_MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function isAktifChecked_(val) {
  if (val === true || val === 1) return true;
  var str = String(val === null || val === undefined ? '' : val).trim().toLowerCase();
  return str === 'true' || str === '1';
}

function getAktifInfo_(r, ym) {
  var aktifBulanCount = 0;
  var aktifMulai;
  var aktifSampai;
  var segments = [];
  var segStart;
  var segEnd;

  for (var y = 0; y < AKTIF_YEARS.length; y++) {
    for (var m = 0; m < 12; m++) {
      var idx = AKTIF_COL_START + y * 12 + m;
      var checked = idx < r.length && isAktifChecked_(r[idx]);
      if (checked) {
        aktifBulanCount += 1;
        var label = AKTIF_MONTH_LABELS[m] + ' ' + AKTIF_YEARS[y];
        if (!aktifMulai) aktifMulai = label;
        aktifSampai = label;
        if (!segStart) segStart = label;
        segEnd = label;
      } else if (segStart) {
        segments.push(segStart === segEnd ? segStart : segStart + ' – ' + segEnd);
        segStart = undefined;
        segEnd = undefined;
      }
    }
  }
  if (segStart) {
    segments.push(segStart === segEnd ? segStart : segStart + ' – ' + segEnd);
  }
  var aktifPeriode = segments.length > 0 ? segments.join(', ') : undefined;

  var yearIdx = AKTIF_YEARS.indexOf(ym.year);
  var statusAktif = false;
  if (yearIdx === -1) {
    if (ym.year < AKTIF_YEARS[0]) {
      statusAktif = true;
    } else {
      var lastCol = AKTIF_COL_START + (AKTIF_YEARS.length - 1) * 12 + 11;
      statusAktif = lastCol < r.length && isAktifChecked_(r[lastCol]);
    }
  } else {
    var curCol = AKTIF_COL_START + yearIdx * 12 + ym.month;
    statusAktif = curCol < r.length && isAktifChecked_(r[curCol]);
  }

  return {
    statusAktif: statusAktif,
    aktifBulanCount: aktifBulanCount,
    aktifMulai: aktifMulai,
    aktifSampai: aktifSampai,
    aktifPeriode: aktifPeriode
  };
}

function buildEmployees_(rows) {
  var result = [];
  var ym = getCurrentYearMonth_();

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];

    var nip = toString_(r[2]);
    var nama = toString_(r[1]);
    if (!isValidDukIdentity_(nama, nip)) continue;

    var aktifInfo = getAktifInfo_(r, ym);

    result.push({
      // Identitas utama
      nama:    nama,
      nip:     nip,

      // Kepegawaian
      tmtGolongan:            toDateString_(r[3]),
      golongan:               toString_(r[4]),
      pendidikanPengangkatan: toString_(r[5]),
      tmtPengangkatan:        toDateString_(r[6]),
      tmtJabatan:             toDateString_(r[7]),
      jabatan:                toString_(r[8]),
      kelasJabatan:           toString_(r[9]),
      eselon:                 toString_(r[10]),
      status:                 toString_(r[11]),
      satker:                 toString_(r[12]),
      bidangBagian:           toString_(r[13]),
      subBagian:              toString_(r[14]),
      nomorAbsensi:           toString_(r[15]),

      // Data Pribadi
      jenisKelamin:           toJK_(r[16]),
      tempatLahir:            toString_(r[17]),
      tanggalLahir:           toISODate_(r[18]),
      agama:                  toString_(r[19]),
      gelarDepan:             toString_(r[20]),
      gelarBelakang:          toString_(r[21]),

      // Pendidikan
      tingkatPendidikan:      toString_(r[22]),
      tahunLulus:             toString_(r[23]),
      institusiPendidikan:    toString_(r[24]),
      jurusan:                toString_(r[25]),

      // Kontak & Administrasi
      alamat:                 toString_(r[26]),
      emailPribadi:           toString_(r[27]),
      emailDinas:             toString_(r[28]),
      idBkn:                  toString_(r[29]),
      kerpeg:                 toString_(r[30]),
      // r[31] dan r[32] = kosong, dilewati
      nik:                    toString_(r[33]),
      noHp:                   toString_(r[34]),
      namaRekening:           toString_(r[35]),
      noRekening:             toString_(r[36]),
      bank:                   toString_(r[37]),
      npwp:                   toString_(r[38]),
      statusAktif:            aktifInfo.statusAktif,
      aktifBulanCount:        aktifInfo.aktifBulanCount,
      aktifMulai:             aktifInfo.aktifMulai,
      aktifSampai:            aktifInfo.aktifSampai,
      aktifPeriode:           aktifInfo.aktifPeriode
    });
  }

  return result;
}

// === Peta Jabatan Resource (100% dari spreadsheet 1r8tUNNo5OykstEY45NWOH6WQ9tCtOTUM4_4jno40vm4) ===

function getPetaJabatanCached_(forceRefresh) {
  var cache = CacheService.getScriptCache();
  if (!forceRefresh) {
    var cached = cache.get(PETA_JABATAN_CACHE_KEY);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (_parseErr) {
        // Cache rusak/corrupt — lanjut baca Spreadsheet
      }
    }
  }

  var data = getPetaJabatan_();

  try {
    cache.put(PETA_JABATAN_CACHE_KEY, JSON.stringify(data), CACHE_TTL_SECONDS);
  } catch (_cacheErr) {
    // Graceful fallback jika ukuran payload melebihi batas 100 KB CacheService.
  }

  return data;
}

function getPetaJabatan_() {
  var petaSs = SpreadsheetApp.openById(PETA_JABATAN_SPREADSHEET_ID);
  var sheetPeriod = readPetaSettingsPeriod_(petaSs);

  var settingsLookup = readSettingsJabatanMap_(petaSs);
  var inputJabatan = readInputJabatan_(petaSs, settingsLookup);
  var pemangku = readPemangkuSnapshot_(petaSs);
  var anjab = readMonitoringAnjab_(petaSs);
  var proyeksi5Tahun = readProyeksi5Tahun_(petaSs);
  var usulanFormasi = readInputProyeksi_(petaSs);
  var evaluasiFormasi = readEvaluasiFormasi_(petaSs);
  var tusi = readTusi_(petaSs);
  var dukPegawai = readDukPetaPegawai_(petaSs, sheetPeriod);

  return {
    generatedAt: Utilities.formatDate(new Date(), 'Asia/Jakarta', "yyyy-MM-dd'T'HH:mm:ss'+07:00'"),
    currentYear: sheetPeriod.year,
    currentMonth: sheetPeriod.month,
    availableYears: inputJabatan.years,
    jabatanFormasi: inputJabatan.items,
    dukPegawai: dukPegawai,
    pemangkuSnapshot: pemangku,
    monitoringAnjab: anjab,
    proyeksi5Tahun: proyeksi5Tahun,
    usulanFormasi: usulanFormasi,
    evaluasiFormasi: evaluasiFormasi,
    tusiTim: tusi
  };
}

function readPetaSettingsPeriod_(ss) {
  var ym = getCurrentYearMonth_();
  var fallback = { year: ym.year, month: ym.month + 1 };
  var sheet = ss.getSheetByName('SETTINGS');
  if (!sheet) return fallback;

  var rawYear = toNumber_(sheet.getRange(2, 2).getValue());
  var rawMonth = sheet.getRange(2, 3).getValue();

  var monthNames = {
    januari: 1,
    februari: 2,
    maret: 3,
    april: 4,
    mei: 5,
    juni: 6,
    juli: 7,
    agustus: 8,
    september: 9,
    oktober: 10,
    november: 11,
    desember: 12
  };

  var monthNum = toNumber_(rawMonth);
  if (monthNum === undefined) {
    var rawMonthStr = toString_(rawMonth);
    var mKey = rawMonthStr ? rawMonthStr.toLowerCase() : '';
    monthNum = monthNames[mKey];
  }

  return {
    year: rawYear && rawYear >= 2020 && rawYear <= 2035 ? rawYear : fallback.year,
    month: monthNum && monthNum >= 1 && monthNum <= 12 ? monthNum : fallback.month
  };
}

function normalizeJabatanKey_(value) {
  var s = toString_(value);
  return s ? s.toLowerCase().replace(/\s+/g, ' ') : '';
}

function normalizeBidangKode_(value) {
  var s = toString_(value);
  if (!s) return '';
  var upper = s.toUpperCase().replace(/\s+/g, ' ');
  if (upper.indexOf('UMUM') !== -1) return 'UMUM';
  if (upper.indexOf('PENDIDIKAN') !== -1) return 'PENDIDIKAN';
  if (upper.indexOf('PELATIHAN') !== -1) return 'PELATIHAN';
  return upper;
}

function unitLabelFromKode_(kode) {
  if (kode === 'UMUM') return 'Bagian Umum';
  if (kode === 'PENDIDIKAN') return 'Bidang Pendidikan';
  if (kode === 'PELATIHAN') return 'Bidang Pelatihan';
  return kode || 'Lainnya';
}

function splitCommaNames_(value) {
  var raw = toString_(value);
  if (!raw) return [];
  var parts = raw.split(/[\r\n,]+/);
  var names = [];
  for (var i = 0; i < parts.length; i++) {
    var clean = toString_(parts[i]);
    if (clean) names.push(clean);
  }
  return names;
}

function readSettingsJabatanMap_(ss) {
  var map = {};
  var sheet = ss.getSheetByName('SETTINGS');
  if (!sheet) return map;

  var lastRow = Math.min(sheet.getLastRow(), 300);
  if (lastRow < 5) return map;

  // Kolom AC (29) = Jabatan, AD (30) = KLS, AE (31) = JF
  var rows = sheet.getRange(5, 29, lastRow - 4, 3).getValues();
  for (var i = 0; i < rows.length; i++) {
    var jbt = normalizeJabatanKey_(rows[i][0]);
    if (!jbt) continue;
    var kls = toNumber_(rows[i][1]);
    var jf = toString_(rows[i][2]);
    map[jbt] = {
      kelasJabatan: kls !== undefined ? kls : undefined,
      jenisJabatan: jf
    };
  }
  return map;
}

function readInputJabatan_(ss, settingsLookup) {
  var sheet = ss.getSheetByName('Input Jabatan');
  if (!sheet) {
    throw new Error('Sheet Input Jabatan tidak ditemukan.');
  }

  var lastRow = Math.min(sheet.getLastRow(), 200);
  var lastCol = Math.min(sheet.getLastColumn(), 47);
  if (lastRow < 5 || lastCol < 8) {
    return { years: [], items: [] };
  }

  var rows = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  var yearHeaderRow = rows[0];
  var yearColumns = [];
  var years = [];

  for (var c = 5; c + 2 < lastCol; c += 3) {
    var y = toNumber_(yearHeaderRow[c]);
    if (y !== undefined && y >= 2020 && y <= 2030) {
      yearColumns.push({ year: y, existCol: c, pnsCol: c + 1, pppkCol: c + 2 });
      years.push(y);
    }
  }

  var items = [];
  var currentUnitGroup = 'PIMPINAN';

  for (var rIdx = 3; rIdx < rows.length; rIdx++) {
    var r = rows[rIdx];
    var colD = toString_(r[3]);
    if (colD) {
      var colDUpper = colD.toUpperCase();
      if (
        colDUpper === 'PIMPINAN' ||
        colDUpper === 'BAGIAN UMUM' ||
        colDUpper === 'BIDANG PENDIDIKAN' ||
        colDUpper === 'BIDANG PELATIHAN'
      ) {
        currentUnitGroup = colDUpper;
        continue;
      }
    }

    var jabatan = toString_(r[4]);
    if (!jabatan) continue;

    var bidangRaw = normalizeBidangKode_(r[2]);
    var bidang = bidangRaw || normalizeBidangKode_(currentUnitGroup) || 'UMUM';
    var settingInfo = settingsLookup[normalizeJabatanKey_(jabatan)] || {};
    var jenisJabatan = toString_(r[1]) || settingInfo.jenisJabatan || '';

    var perTahun = {};
    for (var yIdx = 0; yIdx < yearColumns.length; yIdx++) {
      var yc = yearColumns[yIdx];
      var existVal = toNumber_(r[yc.existCol]);
      var pnsVal = toNumber_(r[yc.pnsCol]);
      var pppkVal = toNumber_(r[yc.pppkCol]);
      perTahun[String(yc.year)] = {
        exist: existVal === 1,
        kebutuhanPns: pnsVal !== undefined ? pnsVal : 0,
        kebutuhanPppk: pppkVal !== undefined ? pppkVal : 0
      };
    }

    items.push({
      id: (currentUnitGroup === 'PIMPINAN' ? 'PIMPINAN::' : '') + bidang + '::' + jabatan,
      unitGroup: currentUnitGroup,
      bidang: bidang,
      unitKerja: currentUnitGroup === 'PIMPINAN' ? 'Pimpinan' : unitLabelFromKode_(bidang),
      jabatan: jabatan,
      jenisJabatan: jenisJabatan,
      kelasJabatan: settingInfo.kelasJabatan !== undefined ? settingInfo.kelasJabatan : null,
      perTahun: perTahun
    });
  }

  return { years: years, items: items };
}

function readPemangkuSnapshot_(ss) {
  var sheet = ss.getSheetByName('Pemangku');
  if (!sheet) return [];

  var lastRow = Math.min(sheet.getLastRow(), 150);
  if (lastRow < 8) return [];

  var rows = sheet.getRange(8, 1, lastRow - 7, Math.min(sheet.getLastColumn(), 15)).getValues();
  var list = [];

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var bidangRaw = toString_(r[2]);
    var jabatan = toString_(r[4]);
    if (!jabatan || !bidangRaw || bidangRaw.toLowerCase() === 'xxx') continue;

    list.push({
      bidang: normalizeBidangKode_(bidangRaw),
      jabatan: jabatan,
      bezettingPns: toNumber_(r[5]) || 0,
      pemangkuPns: splitCommaNames_(r[6]),
      bezettingPppk: toNumber_(r[7]) || 0,
      pemangkuPppk: splitCommaNames_(r[8]),
      asnEksisting: toNumber_(r[9]) || 0,
      kebutuhanAbk: toNumber_(r[11]) || 0,
      selisih: toNumber_(r[12]) || 0,
      proyeksiPengajuan: splitCommaNames_(r[13]),
      proyeksiHasilAkhir: splitCommaNames_(r[14])
    });
  }

  return list;
}

function readMonitoringAnjab_(ss) {
  var sheet = ss.getSheetByName('Monitoring Anjab');
  if (!sheet) return [];

  var lastRow = Math.min(sheet.getLastRow(), 200);
  if (lastRow < 3) return [];

  var rows = sheet.getRange(3, 2, lastRow - 2, 6).getValues();
  var list = [];

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var bidang = normalizeBidangKode_(r[1]);
    var jabatan = toString_(r[2]);
    if (!jabatan) continue;

    var rawAnjab = toString_(r[4]);
    var numAnjab = toNumber_(r[4]);

    list.push({
      bidang: bidang,
      jabatan: jabatan,
      bazeting: toNumber_(r[3]) || 0,
      anjab: numAnjab !== undefined ? numAnjab : null,
      anjabRaw: numAnjab === undefined && rawAnjab ? rawAnjab : null,
      selisih: toNumber_(r[5]) || 0
    });
  }

  return list;
}

function readProyeksi5Tahun_(ss) {
  var sheet = ss.getSheetByName('Proyeksi 5 Tahun');
  if (!sheet) return [];

  var lastRow = Math.min(sheet.getLastRow(), 150);
  var lastCol = Math.min(sheet.getLastColumn(), 42);
  if (lastRow < 13 || lastCol < 16) return [];

  var rows = sheet.getRange(13, 1, lastRow - 12, lastCol).getValues();
  var list = [];

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var bidangRaw = toString_(r[2]);
    var jabatan = toString_(r[4]);
    if (!jabatan || !bidangRaw || bidangRaw.toLowerCase() === 'xxx') continue;

    list.push({
      bidang: normalizeBidangKode_(bidangRaw),
      jabatan: jabatan,
      eksistingPns: toNumber_(r[5]) || 0,
      eksistingPppk: toNumber_(r[6]) || 0,
      eksistingPppkPw: toNumber_(r[7]) || 0,
      eksistingTotal: toNumber_(r[8]) || 0,
      kebutuhanAbk: toNumber_(r[9]) || 0,
      selisih: toNumber_(r[10]) || 0,
      pensiun: {
        '2026': toNumber_(r[11]) || 0,
        '2027': toNumber_(r[12]) || 0,
        '2028': toNumber_(r[13]) || 0,
        '2029': toNumber_(r[14]) || 0,
        '2030': toNumber_(r[15]) || 0
      },
      rekrutmen: {
        '2026': {
          cpns: toNumber_(r[16]) || 0,
          polbit: toNumber_(r[17]) || 0,
          stan: toNumber_(r[18]) || 0,
          pppk: toNumber_(r[19]) || 0,
          total: toNumber_(r[20]) || 0
        },
        '2027': {
          cpns: toNumber_(r[21]) || 0,
          polbit: toNumber_(r[22]) || 0,
          stan: toNumber_(r[23]) || 0,
          pppk: toNumber_(r[24]) || 0,
          total: toNumber_(r[25]) || 0
        },
        '2028': {
          cpns: toNumber_(r[26]) || 0,
          polbit: toNumber_(r[27]) || 0,
          stan: toNumber_(r[28]) || 0,
          pppk: toNumber_(r[29]) || 0,
          total: toNumber_(r[30]) || 0
        },
        '2029': {
          cpns: toNumber_(r[31]) || 0,
          polbit: toNumber_(r[32]) || 0,
          stan: toNumber_(r[33]) || 0,
          pppk: toNumber_(r[34]) || 0,
          total: toNumber_(r[35]) || 0
        },
        '2030': {
          cpns: toNumber_(r[36]) || 0,
          polbit: toNumber_(r[37]) || 0,
          stan: toNumber_(r[38]) || 0,
          pppk: toNumber_(r[39]) || 0,
          total: toNumber_(r[40]) || 0
        }
      },
      totalProyeksi5Tahun: toNumber_(r[41]) || 0
    });
  }

  return list;
}

function readInputProyeksi_(ss) {
  var sheet = ss.getSheetByName('Input Proyeksi');
  if (!sheet) return [];

  var lastRow = Math.min(sheet.getLastRow(), 200);
  if (lastRow < 5) return [];

  var rows = sheet.getRange(5, 1, lastRow - 4, 11).getValues();
  var list = [];

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var jabatan = toString_(r[4]);
    if (!jabatan) continue;

    list.push({
      tahun: toNumber_(r[1]) || 0,
      jenisPengadaan: toString_(r[2]) || '',
      jenisFormasi: toString_(r[3]) || '',
      jabatan: jabatan,
      jenjangPendidikan: toString_(r[5]) || '',
      kualifikasiPendidikan: toString_(r[6]) || '',
      formasi: toNumber_(r[7]) || 0,
      unitKerja: normalizeBidangKode_(r[8]),
      realisasi: toNumber_(r[9]) || 0,
      keterangan: toString_(r[10]) || ''
    });
  }

  return list;
}

function readEvaluasiFormasi_(ss) {
  var sheet = ss.getSheetByName('Evaluasi Realisasi Formasi');
  if (!sheet) return [];

  var lastRow = Math.min(sheet.getLastRow(), 100);
  if (lastRow < 6) return [];

  var tahunEval = toNumber_(sheet.getRange(1, 2).getValue()) || 2024;
  var rows = sheet.getRange(6, 1, lastRow - 5, 10).getValues();
  var list = [];

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var jabatan = toString_(r[3]);
    if (!jabatan) continue;

    list.push({
      tahun: tahunEval,
      jenisPengadaan: toString_(r[1]) || '',
      jenisFormasi: toString_(r[2]) || '',
      jabatan: jabatan,
      kualifikasiPendidikan: toString_(r[4]) || '',
      formasi: toNumber_(r[5]) || 0,
      realisasi: toNumber_(r[6]) || 0,
      sisaFormasi: toNumber_(r[7]) || 0,
      unitKerja: toString_(r[8]) || '',
      bidang: normalizeBidangKode_(r[8]),
      keterangan: toString_(r[9]) || ''
    });
  }

  return list;
}

function readTusi_(ss) {
  var sheet = ss.getSheetByName('Tusi');
  if (!sheet) return [];

  var lastRow = Math.min(sheet.getLastRow(), 200);
  if (lastRow < 5) return [];

  var rows = sheet.getRange(5, 1, lastRow - 4, 3).getValues();
  var teams = [];
  var currentTeam = null;

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var namaTim = toString_(r[0]);
    var uraian = toString_(r[1]);
    var anggota = splitCommaNames_(r[2]);

    if (namaTim) {
      var upperTim = namaTim.toUpperCase();
      var bidangKode = 'UMUM';
      if (upperTim.indexOf('PD ') === 0) bidangKode = 'PENDIDIKAN';
      else if (upperTim.indexOf('PL ') === 0) bidangKode = 'PELATIHAN';

      currentTeam = {
        namaTim: namaTim,
        bidang: bidangKode,
        unitKerja: unitLabelFromKode_(bidangKode),
        butirTusi: []
      };
      teams.push(currentTeam);
    }

    if (currentTeam && (uraian || anggota.length > 0)) {
      currentTeam.butirTusi.push({
        uraian: uraian || '-',
        anggota: anggota
      });
    }
  }

  return teams;
}

function readDukPetaPegawai_(petaSs, sheetPeriod) {
  var sheet = petaSs.getSheetByName('DUK');
  var list = [];
  var periodYearKey = String(sheetPeriod.year);

  if (sheet) {
    var lastRow = Math.min(sheet.getLastRow(), 500);
    if (lastRow >= 8) {
      // Sheet DUK internal di 1r8tUNNo5OykstEY45NWOH6WQ9tCtOTUM4_4jno40vm4:
      // B=PEGAWAI(1), C=NIP(2), D=GOL(3), E=JABATAN(4), F=ESELON(5), G=BIDANG/BAGIAN(6), H=STATUS(7)
      var rows = sheet.getRange(8, 1, lastRow - 7, Math.min(sheet.getLastColumn(), 8)).getValues();

      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var nama = toString_(r[1]);
        var nip = toString_(r[2]);
        if (!isValidDukIdentity_(nama, nip)) continue;

        var bidang = normalizeBidangKode_(r[6]);
        var aktifPerTahun = {};
        aktifPerTahun[periodYearKey] = [sheetPeriod.month];

        list.push({
          nama: nama,
          nip: nip,
          golongan: toString_(r[3]) || '',
          jabatan: toString_(r[4]) || '',
          kelasJabatan: '',
          eselon: toString_(r[5]) || '',
          status: (toString_(r[7]) || '').toUpperCase(),
          satker: 'PPSDMPU',
          bidangBagian: bidang,
          statusAktifSaatIni: true,
          aktifPerTahun: aktifPerTahun
        });
      }
    }
  }

  if (list.length > 0) {
    return list;
  }

  // Fallback langsung ke DUK utama/master bila sheet DUK Peta Jabatan kosong
  // atau IMPORTRANGE-nya menghasilkan "Tidak ada data valid".
  var dukRows = [];
  try {
    dukRows = getDataRowsUpTo_(EMPLOYEES_LAST_COL);
  } catch (_err) {
    dukRows = [];
  }

  var curYm = getCurrentYearMonth_();
  for (var j = 0; j < dukRows.length; j++) {
    var dr = dukRows[j];
    var dNama = toString_(dr[1]);
    var dNip = toString_(dr[2]);
    if (!isValidDukIdentity_(dNama, dNip)) continue;

    var dAktifPerTahun = {};
    for (var y = 0; y < AKTIF_YEARS.length; y++) {
      var yearMonths = [];
      for (var m = 0; m < 12; m++) {
        var idx = AKTIF_COL_START + y * 12 + m;
        if (idx < dr.length && isAktifChecked_(dr[idx])) {
          yearMonths.push(m + 1);
        }
      }
      if (yearMonths.length > 0) {
        dAktifPerTahun[String(AKTIF_YEARS[y])] = yearMonths;
      }
    }

    var dAktifInfo = getAktifInfo_(dr, curYm);

    list.push({
      nama: dNama,
      nip: dNip,
      golongan: toString_(dr[4]) || '',
      jabatan: toString_(dr[8]) || '',
      kelasJabatan: toString_(dr[9]) || '',
      eselon: toString_(dr[10]) || '',
      status: (toString_(dr[11]) || '').toUpperCase(),
      satker: toString_(dr[12]) || 'PPSDMPU',
      bidangBagian: normalizeBidangKode_(dr[13]),
      statusAktifSaatIni: dAktifInfo.statusAktif,
      aktifPerTahun: dAktifPerTahun
    });
  }

  return list;
}

// === Leave Resource ===

function getLeaveRecords_() {
  var rows = getDataRowsUpTo_(LEAVE_LAST_COL);
  return buildLeaveRecords_(rows);
}

/**
 * Membaca SISA CUTI TAHUNAN (N-2, N-1, N) dari sheet "REKAP CUTI"
 * untuk tahun yang tertera pada sel C2 (misal 2026).
 * Mengembalikan null jika sheet "REKAP CUTI" tidak ditemukan.
 */
function readRekapCuti_() {
  var ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(REKAP_CUTI_SHEET_NAME);
  if (!sheet) return null;

  var tahunCell = toNumber_(sheet.getRange(2, 3).getValue());
  var tahun = tahunCell || Number(Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy'));

  var lastRow = sheet.getLastRow();
  if (lastRow < REKAP_CUTI_DATA_START_ROW) {
    return { tahun: tahun, records: [] };
  }

  var numRows = lastRow - REKAP_CUTI_DATA_START_ROW + 1;
  var numCols = Math.min(REKAP_CUTI_LAST_COL, sheet.getLastColumn());
  var rows = sheet.getRange(REKAP_CUTI_DATA_START_ROW, 1, numRows, numCols).getValues();
  var records = [];

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];

    var nama = toString_(r[2]); // Kolom C: Nama Pegawai
    if (!nama) continue;

    var nip = toString_(r[3]) || '-'; // Kolom D: NIP
    var unitKerja = toString_(r[4]) || ''; // Kolom E: Bidang Bagian

    // Kolom K, L, M (0-based: 10, 11, 12) = SISA CUTI TAHUNAN (N-2, N-1, N)
    var nMinus2 = r.length > 10 ? toNumber_(r[10]) : undefined;
    var nMinus1 = r.length > 11 ? toNumber_(r[11]) : undefined;
    var n       = r.length > 12 ? toNumber_(r[12]) : undefined;

    if (nMinus2 === undefined && nMinus1 === undefined && n === undefined) {
      continue;
    }

    // Kolom N..T (0-based: 13..19) = Jumlah hari per jenis cuti yang dipakai
    var jenisCutiDipakai = [];
    for (var jIdx = 0; jIdx < REKAP_JENIS_COLS.length; jIdx++) {
      var spec = REKAP_JENIS_COLS[jIdx];
      var hariJenis = r.length > spec.col ? toNumber_(r[spec.col]) : undefined;
      if (hariJenis !== undefined && hariJenis > 0) {
        jenisCutiDipakai.push({
          kode: spec.kode,
          jenis: spec.jenis,
          hari: hariJenis
        });
      }
    }

    // Kolom U..AF (0-based: 20..31) = Jumlah hari cuti tahunan per bulan (Jan..Des)
    var bulanCutiDipakai = [];
    for (var mIdx = 0; mIdx < AKTIF_MONTH_LABELS.length; mIdx++) {
      var colBulan = 20 + mIdx;
      var hariBulan = r.length > colBulan ? toNumber_(r[colBulan]) : undefined;
      if (hariBulan !== undefined && hariBulan > 0) {
        bulanCutiDipakai.push({
          bulan: AKTIF_MONTH_LABELS[mIdx],
          hari: hariBulan
        });
      }
    }

    records.push({
      nip:              nip,
      nama:             nama,
      unitKerja:        unitKerja,
      tahun:            tahun,
      nMinus2:          nMinus2,
      nMinus1:          nMinus1,
      n:                n,
      jenisCutiDipakai: jenisCutiDipakai,
      bulanCutiDipakai: bulanCutiDipakai
    });
  }

  return { tahun: tahun, records: records };
}

function buildLeaveRecords_(rows) {
  var result = [];
  var rekap = readRekapCuti_();

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];

    var nip = toString_(r[2]);
    var nama = toString_(r[1]);
    if (!isValidDukIdentity_(nama, nip)) continue;

    var unitKerja = toString_(r[13]);

    for (var t = 0; t < LEAVE_YEARS.length; t++) {
      var tahun   = LEAVE_YEARS[t];
      // Untuk tahun berjalan pada sheet REKAP CUTI, gunakan data aktual REKAP CUTI
      if (rekap && tahun === rekap.tahun) {
        continue;
      }

      var baseCol = LEAVE_COL_START + (t * 3);

      // Pastikan kolom ada (rows pendek tidak akan punya indeks ini)
      var nMinus2 = r.length > baseCol     ? toNumber_(r[baseCol])     : undefined;
      var nMinus1 = r.length > baseCol + 1 ? toNumber_(r[baseCol + 1]) : undefined;
      var n       = r.length > baseCol + 2 ? toNumber_(r[baseCol + 2]) : undefined;

      // Lewati tahun yang seluruh nilainya kosong
      if (nMinus2 === undefined && nMinus1 === undefined && n === undefined) {
        continue;
      }

      result.push({
        nip:       nip,
        nama:      nama,
        unitKerja: unitKerja,
        tahun:     tahun,
        nMinus2:   nMinus2,
        nMinus1:   nMinus1,
        n:         n
      });
    }
  }

  if (rekap && rekap.records.length > 0) {
    for (var j = 0; j < rekap.records.length; j++) {
      result.push(rekap.records[j]);
    }
  }

  return result;
}

// === UPT Resource ===

function getUptEmployees_() {
  var ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(UPT_SHEET_NAME);

  if (!sheet) {
    throw new Error('Sheet UPT tidak ditemukan.');
  }

  var lastRow = sheet.getLastRow();
  if (lastRow < UPT_DATA_START_ROW) {
    return [];
  }

  var numRows = lastRow - UPT_DATA_START_ROW + 1;
  var numCols = Math.min(UPT_LAST_COL, sheet.getLastColumn());
  var rows    = sheet.getRange(UPT_DATA_START_ROW, 1, numRows, numCols).getValues();

  return buildUptEmployees_(rows);
}

function buildUptEmployees_(rows) {
  var result = [];

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];

    var nama = toString_(r[2]);
    if (!nama) continue;

    var satker = toString_(r[1]);
    if (satker && satker.toUpperCase() === 'PPSDMPU') continue;

    var nip = toString_(r[3]) || '';

    result.push({
      nama:                   nama,
      nip:                    nip,
      satker:                 satker,
      status:                 toString_(r[4]),
      tempatLahir:            toString_(r[5]),
      tanggalLahir:           toISODate_(r[6]),
      agama:                  toString_(r[7]),
      jenisKelamin:           toJK_(r[8]),
      tmtPengangkatan:        toDateString_(r[9]),
      golongan:               toString_(r[10]),
      tmtGolongan:            toDateString_(r[11]),
      jabatan:                toString_(r[12]),
      tmtJabatan:             toDateString_(r[13]),
      institusiPendidikan:    toString_(r[19]),
      jurusan:                toString_(r[20]),
      tahunLulus:             toString_(r[21]),
      tingkatPendidikan:      toString_(r[22]),
      noHp:                   toString_(r[23]),
      emailPribadi:           toString_(r[24]),
      emailDinas:             toString_(r[25]),
      statusAktif:            true
    });
  }

  return result;
}

// === Persuratan Resource ===

function getPersuratan_() {
  var ss    = SpreadsheetApp.openById(PERSURATAN_SPREADSHEET_ID);
  var sheet = ss.getSheetByName(PERSURATAN_SHEET_NAME);

  if (!sheet) {
    throw new Error('Sheet Persuratan tidak ditemukan.');
  }

  var lastRow = sheet.getLastRow();
  if (lastRow < PERSURATAN_DATA_START_ROW) {
    return [];
  }

  var numRows = lastRow - PERSURATAN_DATA_START_ROW + 1;
  var numCols = Math.min(PERSURATAN_LAST_COL, sheet.getLastColumn());
  var rows    = sheet.getRange(PERSURATAN_DATA_START_ROW, 1, numRows, numCols).getValues();
  var result  = [];

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var kelompok = toString_(r[1]);
    var uraian   = toString_(r[4]);
    if (!kelompok && !uraian) continue;

    result.push({
      noUrut:          toNumber_(r[0]) || (i + 1),
      kelompokNaskah:  kelompok || '',
      jenisNaskah:     toString_(r[2]) || '',
      sifatNaskah:     normalizeSifat_(r[3]),
      uraianInformasi: uraian || '',
      tanggalDiterima: toIndoOrISODate_(r[5]) || null,
      tanggalNaskah:   toISODate_(r[6]) || null,
      typeNaskah:      normalizeDash_(r[7]),
      konseptorOpr:    normalizeDash_(r[8])
    });
  }

  return result;
}

// === Helper: Sheet Access ===

function isValidDukIdentity_(nama, nip) {
  if (!nama || !nip) return false;
  var invalidValues = {
    'tidak ada data valid': true,
    'loading...': true,
    '#ref!': true,
    '#n/a': true,
    '#value!': true,
    '#name?': true,
    '#error!': true
  };
  var nLower = nama.toLowerCase();
  var nipLower = nip.toLowerCase();
  return !invalidValues[nLower] && !invalidValues[nipLower];
}

function hasValidDukRows_(rows) {
  if (!rows || rows.length === 0) return false;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    if (isValidDukIdentity_(toString_(r[1]), toString_(r[2]))) {
      return true;
    }
  }
  return false;
}

function readDukRowsFromSpreadsheet_(spreadsheetId, lastCol) {
  var ss = SpreadsheetApp.openById(spreadsheetId);
  var sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    return null;
  }

  var lastRow = sheet.getLastRow();
  if (lastRow < DATA_START_ROW) {
    return [];
  }

  var numRows = lastRow - DATA_START_ROW + 1;
  // Batasi kolom: tidak lebih dari lastCol dan tidak lebih dari kolom yang ada
  var actualLastCol = Math.min(lastCol, sheet.getLastColumn());
  if (actualLastCol < 1) {
    return [];
  }

  return sheet.getRange(DATA_START_ROW, 1, numRows, actualLastCol).getValues();
}

/**
 * Baca data dari baris DATA_START_ROW hingga lastRow, dengan jumlah kolom
 * dibatasi hingga lastCol (1-indexed). Jika tab DUK pada SPREADSHEET_ID
 * kosong/terhenti (misalnya IMPORTRANGE belum termaterialisasi), otomatis
 * membaca langsung dari MASTER_DUK_SPREADSHEET_ID.
 *
 * @param {number} lastCol - Kolom terakhir yang perlu dibaca (1-indexed).
 */
function getDataRowsUpTo_(lastCol) {
  var primaryRows = null;
  var primaryErr = null;
  try {
    primaryRows = readDukRowsFromSpreadsheet_(SPREADSHEET_ID, lastCol);
  } catch (err) {
    primaryErr = err;
  }

  if (hasValidDukRows_(primaryRows)) {
    return primaryRows;
  }

  if (MASTER_DUK_SPREADSHEET_ID && MASTER_DUK_SPREADSHEET_ID !== SPREADSHEET_ID) {
    try {
      var masterRows = readDukRowsFromSpreadsheet_(MASTER_DUK_SPREADSHEET_ID, lastCol);
      if (hasValidDukRows_(masterRows)) {
        return masterRows;
      }
      if (masterRows !== null && primaryRows === null) {
        return masterRows;
      }
    } catch (_masterErr) {
      // Fallback gagal — lanjut kembalikan hasil primary atau error awal
    }
  }

  if (primaryErr) {
    throw primaryErr;
  }

  if (primaryRows === null) {
    throw new Error('Sheet tidak ditemukan.');
  }

  return primaryRows;
}

// === Helper: Konversi Nilai ===

function toString_(value) {
  if (value === null || value === undefined || value === '') return undefined;
  var s = String(value).trim();
  return s === '' ? undefined : s;
}

function toNumber_(value) {
  if (value === null || value === undefined || value === '') return undefined;
  if (typeof value === 'string' && value.trim() === '') return undefined;
  var n = Number(value);
  return isNaN(n) ? undefined : n;
}

function toJK_(value) {
  var s = toString_(value);
  if (s === 'L' || s === 'P') return s;
  return undefined;
}

/**
 * Mengkonversi tanggal ke format ISO YYYY-MM-DD.
 * Menangani:
 * - Date object (dari Apps Script saat kolom berformat Date di Sheets)
 * - String "DD/MM/YYYY" (saat kolom diformat sebagai teks)
 */
function toISODate_(value) {
  if (value === null || value === undefined || value === '') return undefined;

  if (value instanceof Date) {
    if (isNaN(value.getTime())) return undefined;
    var y = value.getFullYear();
    var m = String(value.getMonth() + 1).padStart(2, '0');
    var d = String(value.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  var s = String(value).trim();
  if (!s) return undefined;

  var parts = s.split('/');
  if (parts.length === 3) {
    var day   = parts[0].padStart(2, '0');
    var month = parts[1].padStart(2, '0');
    var year  = parts[2];
    if (year && month && day) {
      return year + '-' + month + '-' + day;
    }
  }

  return undefined;
}

function toDateString_(value) {
  return toISODate_(value);
}

function normalizeDash_(value) {
  var s = toString_(value);
  if (!s || s === '-') return null;
  return s;
}

function normalizeSifat_(value) {
  var s = toString_(value);
  if (!s) return 'Biasa';
  var lower = s.toLowerCase();
  if (lower === 'biasa') return 'Biasa';
  if (lower === 'rahasia') return 'Rahasia';
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

var BULAN_INDO_MAP = {
  januari: '01', februari: '02', maret: '03', april: '04',
  mei: '05', juni: '06', juli: '07', agustus: '08',
  september: '09', oktober: '10', november: '11', desember: '12'
};

function toIndoOrISODate_(value) {
  if (value === null || value === undefined || value === '' || value === '-') return undefined;
  var iso = toISODate_(value);
  if (iso) return iso;

  var s = String(value).trim().toLowerCase();
  var parts = s.split(/\s+/);
  if (parts.length === 3) {
    var d = parts[0].padStart(2, '0');
    var m = BULAN_INDO_MAP[parts[1]];
    var y = parts[2];
    if (m && y && d && /^\d{4}$/.test(y) && /^\d{2}$/.test(d)) {
      return y + '-' + m + '-' + d;
    }
  }
  return undefined;
}

// === Helper: HTTP Response ===

function jsonResponse_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

function errorResponse_(message) {
  var payload = { error: true, message: message };
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}