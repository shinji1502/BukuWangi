import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import type { DeleteTransactionInput } from '../hooks/useBukuWangiData'
import { getTransactionCategory } from '../lib/finance'
import { formatDateTime, formatNumber, formatRupiah } from '../lib/format'
import type { Perfume, Transaction } from '../types/database'
import { ModalSheet } from './ModalSheet'

interface DeleteTransactionModalProps {
  transaction: Transaction | null
  linkedPerfume: Perfume | null
  onClose: () => void
  onConfirm: (input: DeleteTransactionInput) => Promise<void>
}

export function DeleteTransactionModal({
  transaction,
  linkedPerfume,
  onClose,
  onConfirm,
}: DeleteTransactionModalProps) {
  const [adjustStock, setAdjustStock] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (transaction) {
      setAdjustStock(true)
      setError(null)
    }
  }, [transaction])

  if (!transaction) return null

  const category = getTransactionCategory(transaction)
  const canAdjustStock = Boolean(
    linkedPerfume && transaction.quantity > 0 && category !== 'Pengeluaran',
  )

  const handleClose = () => {
    if (submitting) return
    onClose()
  }

  const handleDelete = async () => {
    setError(null)
    setSubmitting(true)
    try {
      await onConfirm({
        transaction,
        adjustStock: canAdjustStock && adjustStock,
      })
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus transaksi.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalSheet
      open={Boolean(transaction)}
      onClose={handleClose}
      title="Hapus Transaksi"
      subtitle={`${category} · ${formatDateTime(transaction.transaction_date)}`}
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3.5 text-sm text-[#B91C1C]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="space-y-1">
            <p className="font-semibold">
              Hapus catatan &ldquo;{transaction.note?.trim() || category}&rdquo;?
            </p>
            <p className="text-xs leading-relaxed text-[#991B1B] tabular-nums">
              Nominal {formatRupiah(transaction.amount)}
              {transaction.quantity > 0
                ? ` (${formatNumber(transaction.quantity)} botol)`
                : ''}{' '}
              akan dihapus permanen dari riwayat kas dan perhitungan ringkasan.
            </p>
          </div>
        </div>

        {canAdjustStock && linkedPerfume && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] p-3.5 text-xs text-[#18181B]">
            <input
              type="checkbox"
              checked={adjustStock}
              onChange={(e) => setAdjustStock(e.target.checked)}
              disabled={submitting}
              className="mt-0.5 h-4 w-4 rounded border-[#D4D4D8] accent-[#18181B]"
            />
            <span className="leading-relaxed">
              {category === 'Penjualan' ? (
                <>
                  <strong>
                    Kembalikan +{formatNumber(transaction.quantity)} botol
                  </strong>{' '}
                  ke stok <strong>{linkedPerfume.name}</strong> (menjadi{' '}
                  {formatNumber(
                    linkedPerfume.current_stock + transaction.quantity,
                  )}{' '}
                  botol).
                </>
              ) : (
                <>
                  <strong>
                    Kurangi -{formatNumber(transaction.quantity)} botol
                  </strong>{' '}
                  dari stok <strong>{linkedPerfume.name}</strong> (menjadi{' '}
                  {formatNumber(
                    Math.max(
                      0,
                      linkedPerfume.current_stock - transaction.quantity,
                    ),
                  )}{' '}
                  botol).
                </>
              )}
            </span>
          </label>
        )}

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
            {submitting ? 'Menghapus...' : 'Hapus Transaksi'}
          </button>
        </div>
      </div>
    </ModalSheet>
  )
}
