import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { formatNumber } from '../lib/format'
import type { Perfume } from '../types/database'
import { ModalSheet } from './ModalSheet'

interface DeletePerfumeModalProps {
  perfume: Perfume | null
  onClose: () => void
  onConfirm: (perfume: Perfume) => Promise<void>
}

export function DeletePerfumeModal({
  perfume,
  onClose,
  onConfirm,
}: DeletePerfumeModalProps) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (perfume) {
      setError(null)
    }
  }, [perfume])

  if (!perfume) return null

  const handleClose = () => {
    if (submitting) return
    onClose()
  }

  const handleDelete = async () => {
    setError(null)
    setSubmitting(true)
    try {
      await onConfirm(perfume)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus parfum.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalSheet
      open={Boolean(perfume)}
      onClose={handleClose}
      title="Hapus Parfum"
      subtitle={perfume.name}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#B91C1C]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">
              Yakin ingin menghapus &ldquo;{perfume.name}&rdquo;?
            </p>
            <p className="text-xs leading-relaxed text-[#991B1B]">
              {perfume.current_stock > 0
                ? `Parfum ini masih memiliki sisa ${formatNumber(perfume.current_stock)} botol di stok. `
                : ''}
              Parfum akan dihapus dari daftar stok, tetapi riwayat penjualan dan
              kas sebelumnya tetap tersimpan aman.
            </p>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
          >
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="min-h-[44px] rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-4 text-sm font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => void handleDelete()}
            disabled={submitting}
            className="min-h-[44px] rounded-lg bg-[#B91C1C] px-5 text-sm font-medium text-white transition-colors hover:bg-[#991B1B] disabled:opacity-50"
          >
            {submitting ? 'Menghapus...' : 'Hapus Parfum'}
          </button>
        </div>
      </div>
    </ModalSheet>
  )
}
