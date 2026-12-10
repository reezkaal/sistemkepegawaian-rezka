import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface EmployeePaginationProps {
  page: number
  totalPages: number
  totalResults: number
  onPageChange: (page: number) => void
  /** Satuan data pada teks ringkasan, mis. "pegawai" atau "jabatan". */
  unitLabel?: string
}

export default function EmployeePagination({
  page,
  totalPages,
  totalResults,
  onPageChange,
  unitLabel = 'pegawai',
}: EmployeePaginationProps) {
  if (totalResults === 0) return null

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-border px-4 py-3 sm:flex-row sm:px-6">
      <p className="text-xs text-muted-foreground sm:text-sm">
        Halaman <span className="font-medium text-foreground">{page}</span> dari{' '}
        <span className="font-medium text-foreground">{totalPages}</span> ({totalResults}{' '}
        {unitLabel})
      </p>
      <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1 sm:flex-initial"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          Sebelumnya
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="flex-1 sm:flex-initial"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Berikutnya
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
