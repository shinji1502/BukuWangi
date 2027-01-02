import { getTransactionCategory } from './finance'
import { formatDateTime } from './format'
import type { Transaction } from '../types/database'

function escapeCsvCell(value: string | number): string {
  const str = String(value)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function exportTransactionsToCsv(
  transactions: Transaction[],
  periodLabel: string,
  categoryLabel: string,
): void {
  const headers = [
    'Tanggal',
    'Kategori',
    'Catatan',
    'Jumlah Botol',
    'Pemasukan (Rp)',
    'Pengeluaran (Rp)',
    'HPP (Rp)',
    'Laba (Rp)',
  ]

  let totalBottles = 0
  let totalIncome = 0
  let totalExpense = 0
  let totalCostBasis = 0
  let totalProfit = 0

  const rows = transactions.map((tx) => {
    const category = getTransactionCategory(tx)
    const isIncome = tx.type === 'income'
    const amount = Math.round(Number(tx.amount) || 0)
    const costBasis = isIncome ? Math.round(Number(tx.cost_basis) || 0) : 0
    const profit = isIncome ? amount - costBasis : 0
    const qty = Number(tx.quantity) || 0

    totalBottles += qty
    if (isIncome) {
      totalIncome += amount
      totalCostBasis += costBasis
      totalProfit += profit
    } else {
      totalExpense += amount
    }

    return [
      formatDateTime(tx.transaction_date),
      category,
      tx.note?.trim() || category,
      qty,
      isIncome ? amount : 0,
      isIncome ? 0 : amount,
      costBasis,
      profit,
    ].map(escapeCsvCell)
  })

  const totalRow = [
    'TOTAL',
    `${categoryLabel} (${periodLabel})`,
    `${transactions.length} transaksi`,
    totalBottles,
    totalIncome,
    totalExpense,
    totalCostBasis,
    totalProfit,
  ].map(escapeCsvCell)

  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.join(',')),
    totalRow.join(','),
  ]

  // Tambahkan UTF-8 BOM agar Excel langsung membaca karakter & kolom dengan benar
  const csvContent = `\uFEFF${csvLines.join('\r\n')}`
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)

  const today = new Date().toISOString().slice(0, 10)
  const slug = `${categoryLabel}-${periodLabel}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

  const link = document.createElement('a')
  link.href = url
  link.download = `BukuWangi-${slug || 'riwayat-kas'}-${today}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
