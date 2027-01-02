import { useEffect, useState, type FormEvent } from 'react'
import { Minus, Plus } from 'lucide-react'
import type { UpdateTransactionInput } from '../hooks/useBukuWangiData'
import { getTransactionCategory } from '../lib/finance'
import {
  formatNumber,
  formatNumericInput,
  parseRupiahInput,
  toDateTimeLocalValue,
} from '../lib/format'
import type { Perfume, Transaction } from '../types/database'
import { ModalSheet } from './ModalSheet'

interface EditTransactionModalProps {
  transaction: Transaction | null
  linkedPerfume: Perfume | null
  onClose: () => void
  onSubmit: (input: UpdateTransactionInput) => Promise<void>
}

export function EditTransactionModal({
  transaction,
  linkedPerfume,
  onClose,
  onSubmit,
}: EditTransactionModalProps) {
  const [amountText, setAmountText] = useState('')
  const [quantity, setQuantity] = useState(0)
  const [note, setNote] = useState('')
  const [dateTimeLocal, setDateTimeLocal] = useState('')
  const [adjustStock, setAdjustStock] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (transaction) {
      setAmountText(formatNumericInput(String(Math.round(transaction.amount))))
      setQuantity(transaction.quantity)
      setNote(transaction.note ?? '')
      setDateTimeLocal(toDateTimeLocalValue(transaction.transaction_date))
      setAdjustStock(true)
      setError(null)
    }
  }, [transaction])

  if (!transaction) return null

  const category = getTransactionCategory(transaction)
  const hasBottleQty = category !== 'Pengeluaran'
  const qtyDiff = quantity - transaction.quantity

  const handleClose = () => {
    if (submitting) return
    onClose()
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    const amount = parseRupiahInput(amountText)
    if (amount <= 0) {
      setError('Nominal transaksi harus lebih dari Rp0.')
      return
    }
    if (!note.trim()) {
      setError('Catatan transaksi wajib diisi.')
      return
    }
    if (hasBottleQty && quantity < 1) {
      setError('Jumlah botol minimal 1.')
      return
    }
    if (!dateTimeLocal) {
      setError('Tanggal dan waktu transaksi wajib diisi.')
      return
    }

    const parsedDate = new Date(dateTimeLocal)
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Format tanggal tidak valid.')
      return
    }

    setSubmitting(true)
    try {
      await onSubmit({
        transaction,
        amount,
        quantity: hasBottleQty ? quantity : 0,
        note: note.trim(),
        transactionDateIso: parsedDate.toISOString(),
        adjustStock: Boolean(linkedPerfume && hasBottleQty && adjustStock),
      })
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memperbarui transaksi.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalSheet
      open={Boolean(transaction)}
      onClose={handleClose}
      title={`Edit Transaksi (${category})`}
      subtitle="Koreksi nominal, catatan, jumlah botol, atau tanggal transaksi."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Nominal */}
        <div>
          <label
            htmlFor="edit-tx-amount"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Nominal {category === 'Penjualan' ? 'Pemasukan' : 'Pengeluaran'} (Rp)
          </label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-[#71717A]">
              Rp
            </span>
            <input
              id="edit-tx-amount"
              type="text"
              inputMode="numeric"
              required
              value={amountText}
              onChange={(e) => setAmountText(formatNumericInput(e.target.value))}
              disabled={submitting}
              className="min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] pl-10 pr-3.5 text-sm text-[#18181B] tabular-nums focus:border-[#18181B] focus:outline-none"
            />
          </div>
        </div>

        {/* Jumlah Botol (untuk Penjualan & Modal) */}
        {hasBottleQty && (
          <div>
            <label
              htmlFor="edit-tx-qty"
              className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
            >
              Jumlah Botol
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={submitting || quantity <= 1}
                aria-label="Kurangi jumlah"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] text-[#18181B] hover:bg-[#F0EFE9] disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="edit-tx-qty"
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => {
                  const parsed = Number.parseInt(e.target.value, 10)
                  setQuantity(Number.isNaN(parsed) ? 1 : Math.max(1, parsed))
                }}
                disabled={submitting}
                className="min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-center text-base font-semibold text-[#18181B] tabular-nums focus:border-[#18181B] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                disabled={submitting}
                aria-label="Tambah jumlah"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] text-[#18181B] hover:bg-[#F0EFE9]"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            {linkedPerfume && qtyDiff !== 0 && (
              <label className="mt-2.5 flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] p-3 text-xs text-[#18181B]">
                <input
                  type="checkbox"
                  checked={adjustStock}
                  onChange={(e) => setAdjustStock(e.target.checked)}
                  disabled={submitting}
                  className="mt-0.5 h-4 w-4 rounded border-[#D4D4D8] accent-[#18181B]"
                />
                <span>
                  Sesuaikan stok <strong>{linkedPerfume.name}</strong> otomatis
                  (saat ini {formatNumber(linkedPerfume.current_stock)} botol).
                </span>
              </label>
            )}
          </div>
        )}

        {/* Catatan */}
        <div>
          <label
            htmlFor="edit-tx-note"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Catatan
          </label>
          <input
            id="edit-tx-note"
            type="text"
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={submitting}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none"
          />
        </div>

        {/* Tanggal & Waktu */}
        <div>
          <label
            htmlFor="edit-tx-date"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Tanggal &amp; Waktu
          </label>
          <input
            id="edit-tx-date"
            type="datetime-local"
            required
            value={dateTimeLocal}
            onChange={(e) => setDateTimeLocal(e.target.value)}
            disabled={submitting}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm text-[#18181B] tabular-nums focus:border-[#18181B] focus:outline-none"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
          >
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="min-h-[44px] rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-4 text-sm font-medium text-[#18181B] hover:bg-[#FAF9F6]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] rounded-lg bg-[#18181B] px-5 text-sm font-medium text-white hover:bg-[#27272A] disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>
    </ModalSheet>
  )
}
