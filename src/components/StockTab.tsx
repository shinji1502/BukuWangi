import { useMemo, useState } from 'react'
import { ImageOff, Package, Plus, ShoppingBag, Trash2 } from 'lucide-react'
import type {
  AddPerfumeInput,
  RecordRestockInput,
  RecordSaleInput,
} from '../hooks/useBukuWangiData'
import { computeSoldByPerfume } from '../lib/finance'
import { formatNumber, formatRupiah } from '../lib/format'
import type { Perfume, Transaction } from '../types/database'
import { AddPerfumeModal } from './AddPerfumeModal'
import { DeletePerfumeModal } from './DeletePerfumeModal'
import { RecordSaleModal } from './RecordSaleModal'
import { RestockModal } from './RestockModal'

interface StockTabProps {
  perfumes: Perfume[]
  transactions: Transaction[]
  canWrite: boolean
  onAddPerfume: (input: AddPerfumeInput) => Promise<void>
  onRecordSale: (input: RecordSaleInput) => Promise<void>
  onRecordRestock: (input: RecordRestockInput) => Promise<void>
  onDeletePerfume: (perfume: Perfume) => Promise<void>
}

export function StockTab({
  perfumes,
  transactions,
  canWrite,
  onAddPerfume,
  onRecordSale,
  onRecordRestock,
  onDeletePerfume,
}: StockTabProps) {
  const [addOpen, setAddOpen] = useState(false)
  const [saleTarget, setSaleTarget] = useState<Perfume | null>(null)
  const [restockTarget, setRestockTarget] = useState<Perfume | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Perfume | null>(null)

  const soldByPerfume = useMemo(
    () => computeSoldByPerfume(transactions),
    [transactions],
  )

  const totalRemaining = useMemo(
    () => perfumes.reduce((sum, item) => sum + item.current_stock, 0),
    [perfumes],
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#18181B] md:text-2xl">
            Stok Parfum
          </h1>
          <p className="mt-1 text-sm text-[#71717A] tabular-nums">
            {formatNumber(perfumes.length)} varian · {formatNumber(totalRemaining)} botol tersisa
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          disabled={!canWrite}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#18181B] px-4 text-sm font-medium text-white transition-colors hover:bg-[#27272A] disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
          <span>Tambah Parfum</span>
        </button>
      </div>

      {/* Empty State */}
      {perfumes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] text-[#71717A]">
            <Package className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#18181B]">
            Belum ada varian parfum
          </h2>
          <p className="mt-1 max-w-sm text-sm text-[#71717A]">
            Mulai tambahkan varian parfum pertama beserta foto, modal per botol,
            dan stok awal untuk mencatat penjualan.
          </p>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            disabled={!canWrite}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18181B] px-5 text-sm font-medium text-white transition-colors hover:bg-[#27272A] disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Parfum</span>
          </button>
        </div>
      ) : (
        /* Grid Kartu Parfum */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {perfumes.map((perfume) => {
            const soldCount = soldByPerfume[perfume.id] ?? 0
            const isOutOfStock = perfume.current_stock <= 0
            const isLowStock = perfume.current_stock > 0 && perfume.current_stock <= 3

            return (
              <article
                key={perfume.id}
                className="flex flex-col overflow-hidden rounded-xl border border-[#E5E5E0] bg-[#FFFFFF]"
              >
                {/* Foto 1:1 */}
                <div className="relative aspect-square w-full overflow-hidden border-b border-[#E5E5E0] bg-[#FAF9F6]">
                  {perfume.photo_url ? (
                    <img
                      src={perfume.photo_url}
                      alt={perfume.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#A1A1AA]">
                      <ImageOff className="h-7 w-7 stroke-[1.5]" />
                      <span className="text-xs font-medium">Tanpa foto</span>
                    </div>
                  )}

                  {/* Badge Sisa Stok */}
                  <span
                    className={`absolute right-3 top-3 rounded-full border px-2.5 py-1 text-xs font-semibold tabular-nums ${
                      isOutOfStock || isLowStock
                        ? 'border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]'
                        : 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                    }`}
                  >
                    {isOutOfStock
                      ? 'Stok Habis'
                      : `Sisa ${formatNumber(perfume.current_stock)}`}
                  </span>
                </div>

                {/* Detail Parfum */}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="line-clamp-2 text-base font-semibold tracking-tight text-[#18181B]">
                      {perfume.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(perfume)}
                      disabled={!canWrite}
                      aria-label={`Hapus ${perfume.name}`}
                      className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg border border-[#FECACA]/80 bg-[#FEF2F2]/60 px-2.5 text-xs font-medium text-[#B91C1C] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5 shrink-0" />
                      <span>Hapus</span>
                    </button>
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-3 border-t border-[#E5E5E0] pt-3 text-xs">
                    <div>
                      <dt className="text-[#71717A]">Modal / botol</dt>
                      <dd className="mt-0.5 text-sm font-semibold text-[#18181B] tabular-nums">
                        {formatRupiah(perfume.cost_per_bottle)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#71717A]">Terjual</dt>
                      <dd className="mt-0.5 text-sm font-semibold text-[#18181B] tabular-nums">
                        {formatNumber(soldCount)} botol
                      </dd>
                    </div>
                  </dl>

                  {/* Dua Tombol Aksi Langsung */}
                  <div className="mt-4 grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setSaleTarget(perfume)}
                      disabled={!canWrite || isOutOfStock}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#18181B] px-3 text-xs font-medium text-white transition-colors hover:bg-[#27272A] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
                      <span>Catat Terjual</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRestockTarget(perfume)}
                      disabled={!canWrite}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] px-3 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F0EFE9] disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5 shrink-0" />
                      <span>Restock</span>
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Modals */}
      <AddPerfumeModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSubmit={onAddPerfume}
      />
      <RecordSaleModal
        perfume={saleTarget}
        onClose={() => setSaleTarget(null)}
        onSubmit={onRecordSale}
      />
      <RestockModal
        perfume={restockTarget}
        onClose={() => setRestockTarget(null)}
        onSubmit={onRecordRestock}
      />
      <DeletePerfumeModal
        perfume={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={onDeletePerfume}
      />
    </div>
  )
}
