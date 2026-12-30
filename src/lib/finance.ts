import type { Perfume, Transaction } from '../types/database'

export interface FinancialSummary {
  totalIncome: number
  totalExpense: number
  totalCostBasis: number
  netProfit: number
  netCashflow: number
  totalSoldBottles: number
  totalRemainingStock: number
}

export interface MonthlyCashflowPoint {
  key: string
  label: string
  income: number
  expense: number
}

/**
 * Menghitung seluruh metrik keuangan berdasarkan data Supabase:
 * - Total Pemasukan: jumlah amount transaksi 'income'
 * - Total Pengeluaran: jumlah amount transaksi 'expense'
 * - Total Terjual: jumlah quantity transaksi 'income'
 * - Laba Bersih: Total Pemasukan - Total cost_basis (laba riil botol terjual)
 * - Selisih Kas Bersih: Total Pemasukan - Total Pengeluaran
 */
export function computeFinancialSummary(
  perfumes: Perfume[],
  transactions: Transaction[],
): FinancialSummary {
  let totalIncome = 0
  let totalExpense = 0
  let totalCostBasis = 0
  let totalSoldBottles = 0

  for (const tx of transactions) {
    const amount = Number(tx.amount) || 0
    const quantity = Number(tx.quantity) || 0
    const costBasis = Number(tx.cost_basis) || 0

    if (tx.type === 'income') {
      totalIncome += amount
      totalCostBasis += costBasis
      totalSoldBottles += quantity
    } else if (tx.type === 'expense') {
      totalExpense += amount
    }
  }

  const totalRemainingStock = perfumes.reduce(
    (sum, p) => sum + (Number(p.current_stock) || 0),
    0,
  )

  return {
    totalIncome,
    totalExpense,
    totalCostBasis,
    netProfit: totalIncome - totalCostBasis,
    netCashflow: totalIncome - totalExpense,
    totalSoldBottles,
    totalRemainingStock,
  }
}

/**
 * Menghitung total botol terjual per parfum ID.
 */
export function computeSoldByPerfume(
  transactions: Transaction[],
): Record<string, number> {
  const soldMap: Record<string, number> = {}
  for (const tx of transactions) {
    if (tx.type === 'income' && tx.perfume_id) {
      soldMap[tx.perfume_id] = (soldMap[tx.perfume_id] ?? 0) + (Number(tx.quantity) || 0)
    }
  }
  return soldMap
}

const MONTH_SHORT_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
]

/**
 * Menghasilkan data arus kas 6 bulan terakhir (berakhir di bulan saat ini).
 */
export function computeMonthlyCashflow(
  transactions: Transaction[],
  monthsCount = 6,
): MonthlyCashflowPoint[] {
  const now = new Date()
  const buckets: MonthlyCashflowPoint[] = []
  const indexByKey = new Map<string, number>()

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const year = d.getFullYear()
    const month = d.getMonth()
    const key = `${year}-${String(month + 1).padStart(2, '0')}`
    indexByKey.set(key, buckets.length)
    buckets.push({
      key,
      label: MONTH_SHORT_ID[month],
      income: 0,
      expense: 0,
    })
  }

  for (const tx of transactions) {
    const date = new Date(tx.transaction_date)
    if (Number.isNaN(date.getTime())) continue
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const idx = indexByKey.get(key)
    if (idx === undefined) continue

    const amount = Number(tx.amount) || 0
    if (tx.type === 'income') {
      buckets[idx].income += amount
    } else if (tx.type === 'expense') {
      buckets[idx].expense += amount
    }
  }

  return buckets
}

export type TransactionCategory = 'Penjualan' | 'Modal' | 'Pengeluaran'

export function getTransactionCategory(tx: Transaction): TransactionCategory {
  if (tx.type === 'income') {
    return 'Penjualan'
  }
  if (tx.perfume_id || tx.quantity > 0) {
    return 'Modal'
  }
  return 'Pengeluaran'
}
