import { useEffect, useState, type FormEvent } from 'react'
import { Minus, Plus } from 'lucide-react'
import type { RecordSaleInput } from '../hooks/useBukuWangiData'
import {
  formatNumericInput,
  formatNumber,
  formatRupiah,
  parseRupiahInput,
} from '../lib/format'
import type { Perfume } from '../types/database'
import { ModalSheet } from './ModalSheet'

interface RecordSaleModalProps {
  perfume: Perfume | null
  suggestedUnitPrice: number | null
  suggestedPriceSource: 'default' | 'last_sale' | null
  onClose: () => void
  onSubmit: (input: RecordSaleInput) => Promise<void>
}

export function RecordSaleModal({
  perfume,
  suggestedUnitPrice,
  suggestedPriceSource,
  onClose,
  onSubmit,
}: RecordSaleModalProps) {
  const [quantity, setQuantity] = useState(1)
  const [priceMode, setPriceMode] = useState<'total' | 'per_bottle'>('per_bottle')
  const [priceText, setPriceText] = useState('')
  const [note, setNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (perfume) {
      setQuantity(1)
      setPriceMode('per_bottle')
      setPriceText(
        suggestedUnitPrice && suggestedUnitPrice > 0
          ? formatNumericInput(String(Math.round(suggestedUnitPrice)))
          : '',
      )
      setNote('')
      setError(null)
    }
  }, [perfume, suggestedUnitPrice])

  if (!perfume) return null

  const numericPrice = parseRupiahInput(priceText)
  const totalAmount =
    priceMode === 'per_bottle' ? numericPrice * quantity : numericPrice
  const costBasis = quantity * perfume.cost_per_bottle
  const estimatedProfit = totalAmount - costBasis

  const handleClose = () => {
    if (submitting) return
    onClose()
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (quantity < 1 || quantity > perfume.current_stock) {
      setError(
        `Jumlah terjual harus antara 1 sampai ${perfume.current_stock} botol.`,
      )
      return
    }
    if (totalAmount <= 0) {
      setError('Masukkan harga jual yang valid.')
      return
    }

    setSubmitting(true)
    try {
      await onSubmit({
        perfume,
        quantity,
        totalAmount,
        note,
      })
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal mencatat penjualan.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalSheet
      open={Boolean(perfume)}
      onClose={handleClose}
      title={`Catat Terjual — ${perfume.name}`}
      subtitle={`Sisa stok: ${formatNumber(perfume.current_stock)} botol · Modal ${formatRupiah(perfume.cost_per_bottle)}/botol`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Jumlah Botol */}
        <div>
          <label
            htmlFor="sale-qty"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Jumlah Botol Terjual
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
              id="sale-qty"
              type="number"
              min={1}
              max={perfume.current_stock}
              value={quantity}
              onChange={(e) => {
                const parsed = Number.parseInt(e.target.value, 10)
                if (Number.isNaN(parsed)) {
                  setQuantity(1)
                } else {
                  setQuantity(Math.min(perfume.current_stock, Math.max(1, parsed)))
                }
              }}
              disabled={submitting}
              className="min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-center text-base font-semibold text-[#18181B] tabular-nums focus:border-[#18181B] focus:outline-none"
            />
            <button
              type="button"
              onClick={() =>
                setQuantity((q) => Math.min(perfume.current_stock, q + 1))
              }
              disabled={submitting || quantity >= perfume.current_stock}
              aria-label="Tambah jumlah"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] text-[#18181B] hover:bg-[#F0EFE9] disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mode Input Harga Jual */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="sale-price"
              className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
            >
              {priceMode === 'per_bottle'
                ? 'Harga Jual per Botol (Rp)'
                : 'Harga Jual Total (Rp)'}
            </label>
            <div className="inline-flex rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setPriceMode('per_bottle')}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  priceMode === 'per_bottle'
                    ? 'bg-[#18181B] text-white'
                    : 'text-[#71717A] hover:text-[#18181B]'
                }`}
              >
                Per Botol
              </button>
              <button
                type="button"
                onClick={() => setPriceMode('total')}
                className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                  priceMode === 'total'
                    ? 'bg-[#18181B] text-white'
                    : 'text-[#71717A] hover:text-[#18181B]'
                }`}
              >
                Total
              </button>
            </div>
          </div>

          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-[#71717A]">
              Rp
            </span>
            <input
              id="sale-price"
              type="text"
              inputMode="numeric"
              required
              placeholder={priceMode === 'per_bottle' ? '95.000' : '190.000'}
              value={priceText}
              onChange={(e) => setPriceText(formatNumericInput(e.target.value))}
              disabled={submitting}
              className="min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] pl-10 pr-3.5 text-sm text-[#18181B] tabular-nums placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
            />
          </div>
          {suggestedUnitPrice && suggestedUnitPrice > 0 && suggestedPriceSource && (
            <p className="mt-1 text-[11px] text-[#71717A] tabular-nums">
              {suggestedPriceSource === 'default'
                ? `Terisi otomatis dari harga jual default (${formatRupiah(suggestedUnitPrice)}/botol).`
                : `Terisi otomatis dari harga jual terakhir (${formatRupiah(suggestedUnitPrice)}/botol).`}
            </p>
          )}
        </div>

        {/* Catatan Singkat */}
        <div>
          <label
            htmlFor="sale-note"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Catatan (Opsional)
          </label>
          <input
            id="sale-note"
            type="text"
            placeholder="Contoh: Order WA / Shopee"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={submitting}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
          />
        </div>

        {/* Ringkasan Laba */}
        <div className="space-y-1.5 rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] px-4 py-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#71717A]">Total Pemasukan</span>
            <span className="font-semibold text-[#15803D] tabular-nums">
              {formatRupiah(totalAmount)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[#71717A]">
              HPP ({formatNumber(quantity)} × {formatRupiah(perfume.cost_per_bottle)})
            </span>
            <span className="font-medium text-[#18181B] tabular-nums">
              {formatRupiah(costBasis)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-[#E5E5E0] pt-1.5">
            <span className="font-medium text-[#18181B]">Estimasi Laba</span>
            <span
              className={`font-semibold tabular-nums ${
                estimatedProfit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
              }`}
            >
              {estimatedProfit > 0 ? '+' : ''}
              {formatRupiah(estimatedProfit)}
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
            {submitting ? 'Menyimpan...' : 'Simpan Penjualan'}
          </button>
        </div>
      </form>
    </ModalSheet>
  )
}
