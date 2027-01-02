import { useMemo, useState } from 'react'
import {
  ImageOff,
  Package,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react'
import type {
  AddPerfumeInput,
  RecordRestockInput,
  RecordSaleInput,
  UpdatePerfumeInput,
} from '../hooks/useBukuWangiData'
import {
  computeLastSalePriceByPerfume,
  computeSoldByPerfume,
} from '../lib/finance'
import { formatNumber, formatRupiah } from '../lib/format'
import type { Perfume, Transaction } from '../types/database'
import { AddPerfumeModal } from './AddPerfumeModal'
import { DeletePerfumeModal } from './DeletePerfumeModal'
import { EditPerfumeModal } from './EditPerfumeModal'
import { RecordSaleModal } from './RecordSaleModal'
import { RestockModal } from './RestockModal'

type StockFilter = 'all' | 'available' | 'out'

interface StockTabProps {
  perfumes: Perfume[]
  transactions: Transaction[]
  defaultPrices: Record<string, number>
  canWrite: boolean
  onAddPerfume: (input: AddPerfumeInput) => Promise<void>
  onUpdatePerfume: (input: UpdatePerfumeInput) => Promise<void>
  onRecordSale: (input: RecordSaleInput) => Promise<void>
  onRecordRestock: (input: RecordRestockInput) => Promise<void>
  onDeletePerfume: (perfume: Perfume) => Promise<void>
}

export function StockTab({
  perfumes,
  transactions,
  defaultPrices,
  canWrite,
  onAddPerfume,
  onUpdatePerfume,
  onRecordSale,
  onRecordRestock,
  onDeletePerfume,
}: StockTabProps) {
  const [addOpen, setAddOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<Perfume | null>(null)
  const [saleTarget, setSaleTarget] = useState<Perfume | null>(null)
  const [restockTarget, setRestockTarget] = useState<Perfume | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Perfume | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [stockFilter, setStockFilter] = useState<StockFilter>('all')

  const soldByPerfume = useMemo(
    () => computeSoldByPerfume(transactions),
    [transactions],
  )

  const lastSalePriceByPerfume = useMemo(
    () => computeLastSalePriceByPerfume(transactions),
    [transactions],
  )

  const totalRemaining = useMemo(
    () => perfumes.reduce((sum, item) => sum + item.current_stock, 0),
    [perfumes],
  )

  const stockCounts = useMemo(() => {
    let available = 0
    let out = 0
    for (const item of perfumes) {
      if (item.current_stock > 0) available += 1
      else out += 1
    }
    return { all: perfumes.length, available, out }
  }, [perfumes])

  const filteredPerfumes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return perfumes.filter((item) => {
      if (stockFilter === 'available' && item.current_stock <= 0) return false
      if (stockFilter === 'out' && item.current_stock > 0) return false
      if (query && !item.name.toLowerCase().includes(query)) return false
      return true
    })
  }, [perfumes, searchQuery, stockFilter])

  const saleSuggestedPrice = useMemo(() => {
    if (!saleTarget) {
      return { price: null as number | null, source: null as 'default' | 'last_sale' | null }
    }
    const configured = defaultPrices[saleTarget.id]
    if (configured && configured > 0) {
      return { price: configured, source: 'default' as const }
    }
    const lastSale = lastSalePriceByPerfume[saleTarget.id]
    if (lastSale && lastSale > 0) {
      return { price: lastSale, source: 'last_sale' as const }
    }
    return { price: null, source: null }
  }, [saleTarget, defaultPrices, lastSalePriceByPerfume])

  const filterButtons: { id: StockFilter; label: string; count: number }[] = [
    { id: 'all', label: 'Semua', count: stockCounts.all },
    { id: 'available', label: 'Tersedia', count: stockCounts.available },
    { id: 'out', label: 'Stok Habis', count: stockCounts.out },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#18181B] md:text-2xl">
            Stok Parfum
          </h1>
          <p className="mt-1 text-sm text-[#71717A] tabular-nums">
            {formatNumber(perfumes.length)} varian ·{' '}
            {formatNumber(totalRemaining)} botol tersisa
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

      {/* Pencarian & Filter Stok */}
      {perfumes.length > 0 && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama parfum..."
              aria-label="Cari nama parfum"
              className="min-h-[42px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] pl-10 pr-9 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-[#71717A] hover:bg-[#FAF9F6] hover:text-[#18181B]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Filter ketersediaan stok"
            className="flex items-center gap-2 overflow-x-auto pb-0.5"
          >
            {filterButtons.map((btn) => {
              const isActive = stockFilter === btn.id
              return (
                <button
                  key={btn.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setStockFilter(btn.id)}
                  className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#18181B] text-white'
                      : 'border border-[#E5E5E0] bg-[#FFFFFF] text-[#71717A] hover:bg-[#FAF9F6] hover:text-[#18181B]'
                  }`}
                >
                  <span>{btn.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                      isActive
                        ? 'bg-white/15 text-white'
                        : 'bg-[#FAF9F6] text-[#71717A]'
                    }`}
                  >
                    {formatNumber(btn.count)}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      )}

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
      ) : filteredPerfumes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] text-[#71717A]">
            <Search className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#18181B]">
            Parfum tidak ditemukan
          </h2>
          <p className="mt-1 max-w-sm text-sm text-[#71717A]">
            Tidak ada varian yang cocok dengan kata kunci atau filter stok yang
            dipilih.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              setStockFilter('all')
            }}
            className="mt-4 inline-flex min-h-[40px] items-center rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] px-4 text-xs font-medium text-[#18181B] hover:bg-[#F0EFE9]"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        /* Grid Kartu Parfum */
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPerfumes.map((perfume) => {
            const soldCount = soldByPerfume[perfume.id] ?? 0
            const configuredDefaultPrice = defaultPrices[perfume.id] ?? null
            const isOutOfStock = perfume.current_stock <= 0
            const isLowStock =
              perfume.current_stock > 0 && perfume.current_stock <= 3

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
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditTarget(perfume)}
                        disabled={!canWrite}
                        title={`Edit ${perfume.name}`}
                        aria-label={`Edit ${perfume.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] text-[#18181B] transition-colors hover:bg-[#F0EFE9] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(perfume)}
                        disabled={!canWrite}
                        aria-label={`Hapus ${perfume.name}`}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#FECACA]/80 bg-[#FEF2F2]/60 px-2.5 text-xs font-medium text-[#B91C1C] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5 shrink-0" />
                        <span>Hapus</span>
                      </button>
                    </div>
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

                  {configuredDefaultPrice && configuredDefaultPrice > 0 && (
                    <div className="mt-2.5 flex items-center justify-between rounded-lg bg-[#FAF9F6] px-2.5 py-1.5 text-xs">
                      <span className="text-[#71717A]">Harga jual default</span>
                      <span className="font-semibold text-[#15803D] tabular-nums">
                        {formatRupiah(configuredDefaultPrice)}
                      </span>
                    </div>
                  )}

                  {/* Dua Tombol Aksi Langsung */}
                  <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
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
      <EditPerfumeModal
        perfume={editTarget}
        defaultSellingPrice={
          editTarget ? (defaultPrices[editTarget.id] ?? null) : null
        }
        onClose={() => setEditTarget(null)}
        onSubmit={onUpdatePerfume}
      />
      <RecordSaleModal
        perfume={saleTarget}
        suggestedUnitPrice={saleSuggestedPrice.price}
        suggestedPriceSource={saleSuggestedPrice.source}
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
