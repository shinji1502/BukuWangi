import { useEffect, useState, type FormEvent } from 'react'
import { Minus, Plus } from 'lucide-react'
import type { RecordRestockInput } from '../hooks/useBukuWangiData'
import {
  formatNumericInput,
  formatNumber,
  formatRupiah,
  parseRupiahInput,
} from '../lib/format'
import type { Perfume } from '../types/database'
import { ModalSheet } from './ModalSheet'

interface RestockModalProps {
  perfume: Perfume | null
  onClose: () => void
  onSubmit: (input: RecordRestockInput) => Promise<void>
}

export function RestockModal({
  perfume,
  onClose,
  onSubmit,
}: RestockModalProps) {
  const [quantity, setQuantity] = useState(1)
  const [costText, setCostText] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (perfume) {
      setQuantity(1)
      setCostText(formatNumericInput(String(Math.round(perfume.cost_per_bottle))))
      setNote('')
      setError(null)
    }
  }, [perfume])

  if (!perfume) return null

  const costPerBottle = parseRupiahInput(costText)
  const totalModal = quantity * costPerBottle
  const nextStock = perfume.current_stock + quantity

  const handleClose = () => {
    if (submitting) return
    onClose()
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (quantity < 1) {
      setError('Jumlah tambahan stok minimal 1 botol.')
      return
    }
    if (costPerBottle <= 0) {
      setError('Modal per botol harus lebih dari Rp0.')
      return
    }

    setSubmitting(true)
    try {
      await onSubmit({
        perfume,
        quantity,
        costPerBottle,
        note,
      })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah stok.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalSheet
      open={Boolean(perfume)}
      onClose={handleClose}
      title={`Restock — ${perfume.name}`}
      subtitle={`Stok saat ini: ${formatNumber(perfume.current_stock)} botol`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Jumlah Tambahan */}
        <div>
          <label
            htmlFor="restock-qty"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Jumlah Tambahan Botol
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
              id="restock-qty"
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
        </div>

        {/* Modal per Botol */}
        <div>
          <label
            htmlFor="restock-cost"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Modal per Botol (Rp)
          </label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-[#71717A]">
              Rp
            </span>
            <input
              id="restock-cost"
              type="text"
              inputMode="numeric"
              required
              value={costText}
              onChange={(e) => setCostText(formatNumericInput(e.target.value))}
              disabled={submitting}
              className="min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] pl-10 pr-3.5 text-sm text-[#18181B] tabular-nums focus:border-[#18181B] focus:outline-none"
            />
          </div>
        </div>

        {/* Catatan Singkat */}
        <div>
          <label
            htmlFor="restock-note"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Catatan (Opsional)
          </label>
          <input
            id="restock-note"
            type="text"
            placeholder="Contoh: Restock supplier A"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={submitting}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
          />
        </div>

        {/* Ringkasan Restock */}
        <div className="space-y-1.5 rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] px-4 py-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#71717A]">Stok setelah restock</span>
            <span className="font-semibold text-[#18181B] tabular-nums">
              {formatNumber(nextStock)} botol
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#E5E5E0] pt-1.5">
            <span className="text-[#71717A]">Pengeluaran modal tercatat</span>
            <span className="font-semibold text-[#B91C1C] tabular-nums">
              {formatRupiah(totalModal)}
            </span>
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
            {submitting ? 'Menyimpan...' : 'Simpan Restock'}
          </button>
        </div>
      </form>
    </ModalSheet>
  )
}
