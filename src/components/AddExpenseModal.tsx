import { useState, type FormEvent } from 'react'
import type { RecordExpenseInput } from '../hooks/useBukuWangiData'
import { formatNumericInput, parseRupiahInput } from '../lib/format'
import { ModalSheet } from './ModalSheet'

interface AddExpenseModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (input: RecordExpenseInput) => Promise<void>
}

export function AddExpenseModal({
  open,
  onClose,
  onSubmit,
}: AddExpenseModalProps) {
  const [amountText, setAmountText] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const resetForm = () => {
    setAmountText('')
    setNote('')
    setError(null)
  }

  const handleClose = () => {
    if (submitting) return
    resetForm()
    onClose()
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    const amount = parseRupiahInput(amountText)
    if (amount <= 0) {
      setError('Nominal pengeluaran harus lebih dari Rp0.')
      return
    }
    if (!note.trim()) {
      setError('Tuliskan keperluan pengeluaran.')
      return
    }

    setSubmitting(true)
    try {
      await onSubmit({ amount, note: note.trim() })
      resetForm()
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mencatat pengeluaran.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalSheet
      open={open}
      onClose={handleClose}
      title="Catat Pengeluaran"
      subtitle="Untuk biaya di luar stok botol (bubble wrap, ongkir, decant, dll)."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="expense-amount"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Nominal Pengeluaran (Rp)
          </label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-[#71717A]">
              Rp
            </span>
            <input
              id="expense-amount"
              type="text"
              inputMode="numeric"
              required
              placeholder="25.000"
              value={amountText}
              onChange={(e) => setAmountText(formatNumericInput(e.target.value))}
              disabled={submitting}
              className="min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] pl-10 pr-3.5 text-sm text-[#18181B] tabular-nums placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="expense-note"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Keperluan / Catatan
          </label>
          <input
            id="expense-note"
            type="text"
            required
            placeholder="Contoh: Bubble wrap, ongkir paket, botol decant"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={submitting}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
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
            {submitting ? 'Menyimpan...' : 'Simpan Pengeluaran'}
          </button>
        </div>
      </form>
    </ModalSheet>
  )
}
