import { useMemo, useState } from 'react'
import { Download, Pencil, Plus, ReceiptText, Trash2 } from 'lucide-react'
import type {
  DeleteTransactionInput,
  RecordExpenseInput,
  UpdateTransactionInput,
} from '../hooks/useBukuWangiData'
import { exportTransactionsToCsv } from '../lib/exportCsv'
import {
  filterTransactionsByPeriod,
  getAvailableMonthOptions,
  getPeriodLabel,
  getTransactionCategory,
  type PeriodFilterValue,
  type TransactionCategory,
} from '../lib/finance'
import { formatDateTime, formatNumber, formatRupiah } from '../lib/format'
import type { Perfume, Transaction } from '../types/database'
import { AddExpenseModal } from './AddExpenseModal'
import { DeleteTransactionModal } from './DeleteTransactionModal'
import { EditTransactionModal } from './EditTransactionModal'
import { PeriodFilterBar } from './PeriodFilterBar'

type CashflowFilter = 'all' | 'sold' | 'capital' | 'expense'

interface FilterOption {
  id: CashflowFilter
  label: string
  category?: TransactionCategory
}

const FILTER_OPTIONS: FilterOption[] = [
  { id: 'all', label: 'Semua' },
  { id: 'sold', label: 'Terjual', category: 'Penjualan' },
  { id: 'capital', label: 'Modal', category: 'Modal' },
  { id: 'expense', label: 'Pengeluaran', category: 'Pengeluaran' },
]

interface CashflowTabProps {
  perfumes: Perfume[]
  transactions: Transaction[]
  canWrite: boolean
  onRecordExpense: (input: RecordExpenseInput) => Promise<void>
  onUpdateTransaction: (input: UpdateTransactionInput) => Promise<void>
  onDeleteTransaction: (input: DeleteTransactionInput) => Promise<void>
}

export function CashflowTab({
  perfumes,
  transactions,
  canWrite,
  onRecordExpense,
  onUpdateTransaction,
  onDeleteTransaction,
}: CashflowTabProps) {
  const [expenseOpen, setExpenseOpen] = useState(false)
  const [activeFilter, setActiveFilter] = useState<CashflowFilter>('all')
  const [period, setPeriod] = useState<PeriodFilterValue>('all')
  const [editTarget, setEditTarget] = useState<Transaction | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null)

  const monthOptions = useMemo(
    () => getAvailableMonthOptions(transactions),
    [transactions],
  )

  const periodTransactions = useMemo(
    () => filterTransactionsByPeriod(transactions, period),
    [transactions, period],
  )

  const perfumeById = useMemo(() => {
    const map = new Map<string, Perfume>()
    for (const p of perfumes) {
      map.set(p.id, p)
    }
    return map
  }, [perfumes])

  const counts = useMemo(() => {
    const result: Record<CashflowFilter, number> = {
      all: periodTransactions.length,
      sold: 0,
      capital: 0,
      expense: 0,
    }

    for (const tx of periodTransactions) {
      const category = getTransactionCategory(tx)
      if (category === 'Penjualan') {
        result.sold += 1
      } else if (category === 'Modal') {
        result.capital += 1
      } else {
        result.expense += 1
      }
    }

    return result
  }, [periodTransactions])

  const filteredTransactions = useMemo(() => {
    if (activeFilter === 'all') return periodTransactions
    const targetCategory = FILTER_OPTIONS.find(
      (option) => option.id === activeFilter,
    )?.category
    if (!targetCategory) return periodTransactions
    return periodTransactions.filter(
      (tx) => getTransactionCategory(tx) === targetCategory,
    )
  }, [periodTransactions, activeFilter])

  const filteredTotal = useMemo(
    () =>
      filteredTransactions.reduce(
        (sum, tx) => sum + (Number(tx.amount) || 0),
        0,
      ),
    [filteredTransactions],
  )

  const activeFilterOption =
    FILTER_OPTIONS.find((option) => option.id === activeFilter) ??
    FILTER_OPTIONS[0]

  const periodLabel = getPeriodLabel(period)

  const handleExportCsv = () => {
    if (filteredTransactions.length === 0) return
    exportTransactionsToCsv(
      filteredTransactions,
      periodLabel,
      activeFilterOption.label,
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#18181B] md:text-2xl">
            Riwayat Kas
          </h1>
          <p className="mt-1 text-sm text-[#71717A] tabular-nums">
            {activeFilter === 'all'
              ? `${formatNumber(periodTransactions.length)} transaksi tercatat${period !== 'all' ? ` · ${periodLabel}` : ''}`
              : `${formatNumber(filteredTransactions.length)} transaksi ${activeFilterOption.label.toLowerCase()} · Total ${formatRupiah(filteredTotal)}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredTransactions.length === 0}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download className="h-4 w-4" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setExpenseOpen(true)}
            disabled={!canWrite}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#18181B] px-4 text-sm font-medium text-white transition-colors hover:bg-[#27272A] disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            <span>Catat Pengeluaran</span>
          </button>
        </div>
      </div>

      {/* Filter Periode & Menu Kategori */}
      <div className="space-y-3">
        <PeriodFilterBar
          value={period}
          onChange={setPeriod}
          monthOptions={monthOptions}
        />

        <div
          role="tablist"
          aria-label="Filter riwayat kas"
          className="flex items-center gap-2 overflow-x-auto pb-1"
        >
          {FILTER_OPTIONS.map((option) => {
            const isActive = activeFilter === option.id
            const count = counts[option.id]
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveFilter(option.id)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#18181B] text-white'
                    : 'border border-[#E5E5E0] bg-[#FFFFFF] text-[#71717A] hover:bg-[#FAF9F6] hover:text-[#18181B]'
                }`}
              >
                <span>{option.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                    isActive
                      ? 'bg-white/15 text-white'
                      : 'bg-[#FAF9F6] text-[#71717A]'
                  }`}
                >
                  {formatNumber(count)}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Daftar Transaksi */}
      {transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] text-[#71717A]">
            <ReceiptText className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#18181B]">
            Belum ada riwayat transaksi
          </h2>
          <p className="mt-1 max-w-sm text-sm text-[#71717A]">
            Semua penjualan, modal stok parfum, dan pengeluaran operasional akan
            tampil otomatis di sini.
          </p>
          <button
            type="button"
            onClick={() => setExpenseOpen(true)}
            disabled={!canWrite}
            className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18181B] px-5 text-sm font-medium text-white transition-colors hover:bg-[#27272A] disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            <span>Catat Pengeluaran</span>
          </button>
        </div>
      ) : filteredTransactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] text-[#71717A]">
            <ReceiptText className="h-5 w-5" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#18181B]">
            Belum ada riwayat{' '}
            {activeFilter === 'all'
              ? `di periode ${periodLabel}`
              : `${activeFilterOption.label.toLowerCase()}${period !== 'all' ? ` (${periodLabel})` : ''}`}
          </h2>
          <p className="mt-1 max-w-sm text-sm text-[#71717A]">
            {activeFilter === 'sold'
              ? 'Transaksi penjualan parfum yang tercatat akan tampil di sini.'
              : activeFilter === 'capital'
                ? 'Modal awal dan restock stok parfum akan tampil di sini.'
                : activeFilter === 'expense'
                  ? 'Pengeluaran operasional seperti ongkir, packaging, atau lainnya akan tampil di sini.'
                  : 'Coba pilih periode waktu lain untuk melihat transaksi sebelumnya.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {period !== 'all' && (
              <button
                type="button"
                onClick={() => setPeriod('all')}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] px-4 text-xs font-medium text-[#18181B] hover:bg-[#F0EFE9]"
              >
                Lihat Semua Waktu
              </button>
            )}
            {activeFilter === 'expense' && (
              <button
                type="button"
                onClick={() => setExpenseOpen(true)}
                disabled={!canWrite}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#18181B] px-4 text-xs font-medium text-white transition-colors hover:bg-[#27272A] disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
                <span>Catat Pengeluaran</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E5E5E0] bg-[#FFFFFF]">
          <ul className="divide-y divide-[#E5E5E0]">
            {filteredTransactions.map((tx) => {
              const isIncome = tx.type === 'income'
              const category = getTransactionCategory(tx)
              const txProfit = isIncome ? tx.amount - tx.cost_basis : null

              return (
                <li
                  key={tx.id}
                  className="flex flex-col gap-3 px-4 py-4 transition-colors hover:bg-[#FAF9F6] sm:flex-row sm:items-start sm:justify-between md:px-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          isIncome
                            ? 'bg-[#F0FDF4] text-[#15803D]'
                            : 'bg-[#FEF2F2] text-[#B91C1C]'
                        }`}
                      >
                        {category}
                      </span>

                      {tx.quantity > 0 && (
                        <span className="rounded-full border border-[#E5E5E0] bg-[#FAF9F6] px-2 py-0.5 text-[11px] font-medium text-[#18181B] tabular-nums">
                          {formatNumber(tx.quantity)} botol
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-sm font-medium text-[#18181B]">
                      {tx.note?.trim() || category}
                    </p>
                    <p className="mt-0.5 text-xs text-[#71717A] tabular-nums">
                      {formatDateTime(tx.transaction_date)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-start">
                    <div className="sm:text-right">
                      <p
                        className={`text-sm font-semibold tabular-nums md:text-base ${
                          isIncome ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {isIncome ? '+' : '-'} {formatRupiah(tx.amount)}
                      </p>
                      {txProfit !== null && tx.cost_basis > 0 && (
                        <p className="mt-0.5 text-xs text-[#71717A] tabular-nums">
                          Laba {txProfit > 0 ? '+' : ''}
                          {formatRupiah(txProfit)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditTarget(tx)}
                        disabled={!canWrite}
                        title="Edit transaksi"
                        aria-label={`Edit transaksi ${tx.note?.trim() || category}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] text-[#71717A] transition-colors hover:bg-[#F0EFE9] hover:text-[#18181B] disabled:opacity-40"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tx)}
                        disabled={!canWrite}
                        title="Hapus transaksi"
                        aria-label={`Hapus transaksi ${tx.note?.trim() || category}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#FECACA]/80 bg-[#FEF2F2]/60 text-[#B91C1C] transition-colors hover:border-[#FECACA] hover:bg-[#FEF2F2] disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <AddExpenseModal
        open={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        onSubmit={onRecordExpense}
      />
      <EditTransactionModal
        transaction={editTarget}
        linkedPerfume={
          editTarget?.perfume_id
            ? (perfumeById.get(editTarget.perfume_id) ?? null)
            : null
        }
        onClose={() => setEditTarget(null)}
        onSubmit={onUpdateTransaction}
      />
      <DeleteTransactionModal
        transaction={deleteTarget}
        linkedPerfume={
          deleteTarget?.perfume_id
            ? (perfumeById.get(deleteTarget.perfume_id) ?? null)
            : null
        }
        onClose={() => setDeleteTarget(null)}
        onConfirm={onDeleteTransaction}
      />
    </div>
  )
}
