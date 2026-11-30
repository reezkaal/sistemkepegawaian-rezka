/**
 * HRIS PPSDMPU — Google Apps Script Web App
 *
 * Endpoint:
 *   GET ?resource=all         → { employees: RemoteEmployeeRow[], leave: RemoteLeaveYearRow[] }
 *   GET ?resource=employees   → RemoteEmployeeRow[]   (backward-compat)
 *   GET ?resource=leave       → RemoteLeaveYearRow[]  (backward-compat)
 *   GET ?resource=persuratan  → NaskahItem[]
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
var CACHE_KEY = 'hris_all_data';

/**
 * TTL cache dalam detik.
 * 180 detik (3 menit): cukup fresh untuk sistem internal yang datanya
 * jarang berubah, cukup lama untuk mengurangi Spreadsheet reads.
 * Maksimum CacheService GAS: 21600 detik (6 jam).
 */
var CACHE_TTL_SECONDS = 180;

// === Entry Point ===

function doGet(e) {
  var resource = e && e.parameter && e.parameter.resource;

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
    } else {
      return errorResponse_('Parameter ?resource= tidak valid. Gunakan "all", "employees", "leave", "persuratan", atau "upt".');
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
    if (!nip) continue;

    var nama = toString_(r[1]);
    if (!nama) continue;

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
    if (!nip) continue;

    var nama = toString_(r[1]);
    if (!nama) continue;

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

/**
 * Baca data dari baris DATA_START_ROW hingga lastRow, dengan jumlah kolom
 * dibatasi hingga lastCol (1-indexed). Ini menghindari pembacaan seluruh
 * kolom spreadsheet yang tidak diperlukan.
 *
 * @param {number} lastCol - Kolom terakhir yang perlu dibaca (1-indexed).
 */
function getDataRowsUpTo_(lastCol) {
  var ss    = SpreadsheetApp.openById(SPREADSHEET_ID);
  var sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    throw new Error('Sheet tidak ditemukan.');
  }

  var lastRow = sheet.getLastRow();
  if (lastRow < DATA_START_ROW) {
    return [];
  }

  var numRows = lastRow - DATA_START_ROW + 1;
  // Batasi kolom: tidak lebih dari lastCol dan tidak lebih dari kolom yang ada
  var actualLastCol = Math.min(lastCol, sheet.getLastColumn());
  var numCols = actualLastCol;

  return sheet.getRange(DATA_START_ROW, 1, numRows, numCols).getValues();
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