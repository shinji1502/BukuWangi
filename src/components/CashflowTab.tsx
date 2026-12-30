import { useState } from 'react'
import { Plus, ReceiptText } from 'lucide-react'
import type { RecordExpenseInput } from '../hooks/useBukuWangiData'
import { getTransactionCategory } from '../lib/finance'
import { formatDateTime, formatNumber, formatRupiah } from '../lib/format'
import type { Transaction } from '../types/database'
import { AddExpenseModal } from './AddExpenseModal'

interface CashflowTabProps {
  transactions: Transaction[]
  canWrite: boolean
  onRecordExpense: (input: RecordExpenseInput) => Promise<void>
}

export function CashflowTab({
  transactions,
  canWrite,
  onRecordExpense,
}: CashflowTabProps) {
  const [expenseOpen, setExpenseOpen] = useState(false)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#18181B] md:text-2xl">
            Riwayat Kas
          </h1>
          <p className="mt-1 text-sm text-[#71717A] tabular-nums">
            {formatNumber(transactions.length)} transaksi tercatat
          </p>
        </div>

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
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E5E5E0] bg-[#FFFFFF]">
          <ul className="divide-y divide-[#E5E5E0]">
            {transactions.map((tx) => {
              const isIncome = tx.type === 'income'
              const category = getTransactionCategory(tx)
              const txProfit = isIncome ? tx.amount - tx.cost_basis : null

              return (
                <li
                  key={tx.id}
                  className="flex items-start justify-between gap-4 px-4 py-4 transition-colors hover:bg-[#FAF9F6] md:px-5"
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

                  <div className="shrink-0 text-right">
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
    </div>
  )
}
