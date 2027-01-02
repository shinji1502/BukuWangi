import type { Perfume, Transaction } from '../types/database'

export interface FinancialSummary {
  totalIncome: number
  totalExpense: number
  totalCapitalExpense: number
  totalOperationalExpense: number
  totalCostBasis: number
  grossProfit: number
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

export type TransactionCategory = 'Penjualan' | 'Modal' | 'Pengeluaran'

export type PeriodFilterValue = 'all' | 'this_month' | 'last_month' | (string & {})

export interface MonthOption {
  key: string
  label: string
}

export interface TopPerfumeItem {
  key: string
  perfumeId: string | null
  name: string
  photoUrl: string | null
  currentStock: number | null
  soldBottles: number
  revenue: number
  profit: number
}

export function getTransactionCategory(tx: Transaction): TransactionCategory {
  if (tx.type === 'income') {
    return 'Penjualan'
  }
  if (tx.perfume_id || tx.quantity > 0) {
    return 'Modal'
  }
  return 'Pengeluaran'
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

export function toMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function formatMonthKeyLabel(key: string): string {
  const [yearStr, monthStr] = key.split('-')
  const monthIdx = Number.parseInt(monthStr ?? '', 10) - 1
  if (!yearStr || Number.isNaN(monthIdx) || monthIdx < 0 || monthIdx > 11) {
    return key
  }
  return `${MONTH_SHORT_ID[monthIdx]} ${yearStr}`
}

export function getPeriodLabel(period: PeriodFilterValue): string {
  if (period === 'all') return 'Semua Waktu'
  if (period === 'this_month') return 'Bulan Ini'
  if (period === 'last_month') return 'Bulan Lalu'
  return formatMonthKeyLabel(period)
}

export function getAvailableMonthOptions(
  transactions: Transaction[],
): MonthOption[] {
  const seen = new Set<string>()
  for (const tx of transactions) {
    const date = new Date(tx.transaction_date)
    if (Number.isNaN(date.getTime())) continue
    seen.add(toMonthKey(date))
  }

  return Array.from(seen)
    .sort((a, b) => b.localeCompare(a))
    .map((key) => ({
      key,
      label: formatMonthKeyLabel(key),
    }))
}

export function filterTransactionsByPeriod(
  transactions: Transaction[],
  period: PeriodFilterValue,
): Transaction[] {
  if (period === 'all') return transactions

  const now = new Date()
  let targetKey = period

  if (period === 'this_month') {
    targetKey = toMonthKey(now)
  } else if (period === 'last_month') {
    const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    targetKey = toMonthKey(prevMonth)
  }

  return transactions.filter((tx) => {
    const date = new Date(tx.transaction_date)
    if (Number.isNaN(date.getTime())) return false
    return toMonthKey(date) === targetKey
  })
}

/**
 * Menghitung seluruh metrik keuangan berdasarkan data Supabase:
 * - Total Pemasukan: jumlah amount transaksi 'income'
 * - Total Modal Stok: jumlah amount transaksi kategori 'Modal'
 * - Total Pengeluaran Operasional: jumlah amount transaksi kategori 'Pengeluaran'
 * - Total Pengeluaran: Modal + Operasional
 * - Laba Penjualan (Gross Profit): Total Pemasukan - Total HPP (cost_basis)
 * - Laba Bersih (Net Profit): Laba Penjualan - Total Pengeluaran Operasional
 * - Selisih Kas Bersih: Total Pemasukan - Total Pengeluaran
 */
export function computeFinancialSummary(
  perfumes: Perfume[],
  transactions: Transaction[],
): FinancialSummary {
  let totalIncome = 0
  let totalCapitalExpense = 0
  let totalOperationalExpense = 0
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
      const category = getTransactionCategory(tx)
      if (category === 'Modal') {
        totalCapitalExpense += amount
      } else {
        totalOperationalExpense += amount
      }
    }
  }

  const totalExpense = totalCapitalExpense + totalOperationalExpense
  const grossProfit = totalIncome - totalCostBasis
  const netProfit = grossProfit - totalOperationalExpense

  const totalRemainingStock = perfumes.reduce(
    (sum, p) => sum + (Number(p.current_stock) || 0),
    0,
  )

  return {
    totalIncome,
    totalExpense,
    totalCapitalExpense,
    totalOperationalExpense,
    totalCostBasis,
    grossProfit,
    netProfit,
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
      soldMap[tx.perfume_id] =
        (soldMap[tx.perfume_id] ?? 0) + (Number(tx.quantity) || 0)
    }
  }
  return soldMap
}

/**
 * Mengambil harga jual per botol terakhir untuk setiap parfum berdasarkan riwayat penjualan.
 */
export function computeLastSalePriceByPerfume(
  transactions: Transaction[],
): Record<string, number> {
  const latestMap: Record<string, { timestamp: number; unitPrice: number }> = {}

  for (const tx of transactions) {
    if (tx.type !== 'income' || !tx.perfume_id) continue
    const qty = Number(tx.quantity) || 0
    const amount = Number(tx.amount) || 0
    if (qty <= 0 || amount <= 0) continue

    const timestamp = new Date(tx.transaction_date).getTime()
    const safeTs = Number.isNaN(timestamp) ? 0 : timestamp
    const existing = latestMap[tx.perfume_id]
    if (!existing || safeTs >= existing.timestamp) {
      latestMap[tx.perfume_id] = {
        timestamp: safeTs,
        unitPrice: Math.round(amount / qty),
      }
    }
  }

  const result: Record<string, number> = {}
  for (const [perfumeId, data] of Object.entries(latestMap)) {
    result[perfumeId] = data.unitPrice
  }
  return result
}

function inferNameFromSaleNote(note: string | null): string {
  const cleaned = note?.trim()
  if (!cleaned) return 'Parfum Terhapus'
  if (cleaned.includes(' — ')) {
    const [first] = cleaned.split(' — ')
    if (first?.trim()) return first.trim()
  }
  if (cleaned.toLowerCase().startsWith('penjualan ')) {
    const rest = cleaned.slice('penjualan '.length).trim()
    if (rest) return rest
  }
  return cleaned
}

/**
 * Menghitung daftar parfum terlaris berdasarkan jumlah botol terjual dan omzet.
 */
export function computeTopPerfumes(
  perfumes: Perfume[],
  transactions: Transaction[],
  limit = 5,
): TopPerfumeItem[] {
  const perfumeById = new Map<string, Perfume>()
  for (const perfume of perfumes) {
    perfumeById.set(perfume.id, perfume)
  }

  const statsMap = new Map<string, TopPerfumeItem>()

  for (const tx of transactions) {
    if (tx.type !== 'income') continue
    const qty = Number(tx.quantity) || 0
    const revenue = Number(tx.amount) || 0
    const profit = revenue - (Number(tx.cost_basis) || 0)

    const matchedPerfume = tx.perfume_id
      ? (perfumeById.get(tx.perfume_id) ?? null)
      : null

    const key = matchedPerfume
      ? `id:${matchedPerfume.id}`
      : tx.perfume_id
        ? `id:${tx.perfume_id}`
        : `name:${inferNameFromSaleNote(tx.note).toLowerCase()}`

    const existing = statsMap.get(key)
    if (existing) {
      existing.soldBottles += qty
      existing.revenue += revenue
      existing.profit += profit
    } else {
      statsMap.set(key, {
        key,
        perfumeId: matchedPerfume?.id ?? tx.perfume_id,
        name: matchedPerfume?.name ?? inferNameFromSaleNote(tx.note),
        photoUrl: matchedPerfume?.photo_url ?? null,
        currentStock: matchedPerfume ? matchedPerfume.current_stock : null,
        soldBottles: qty,
        revenue,
        profit,
      })
    }
  }

  return Array.from(statsMap.values())
    .sort((a, b) => {
      if (b.soldBottles !== a.soldBottles) return b.soldBottles - a.soldBottles
      return b.revenue - a.revenue
    })
    .slice(0, limit)
}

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
