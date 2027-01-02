import { useMemo, useState } from 'react'
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
  type ChartOptions,
} from 'chart.js'
import { Bar, Doughnut } from 'react-chartjs-2'
import {
  ArrowDownLeft,
  ArrowUpRight,
  Award,
  Package,
  TrendingUp,
} from 'lucide-react'
import {
  computeFinancialSummary,
  computeMonthlyCashflow,
  computeTopPerfumes,
  filterTransactionsByPeriod,
  getAvailableMonthOptions,
  getPeriodLabel,
  type PeriodFilterValue,
} from '../lib/finance'
import {
  formatNumber,
  formatRupiah,
  formatRupiahCompact,
} from '../lib/format'
import type { Perfume, RealtimeStatus, Transaction } from '../types/database'
import { LiveSyncBadge } from './LiveSyncBadge'
import { PeriodFilterBar } from './PeriodFilterBar'

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
)

interface DashboardTabProps {
  perfumes: Perfume[]
  transactions: Transaction[]
  realtimeStatus: RealtimeStatus
}

const FONT_FAMILY =
  '"Plus Jakarta Sans", Inter, ui-sans-serif, system-ui, sans-serif'

export function DashboardTab({
  perfumes,
  transactions,
  realtimeStatus,
}: DashboardTabProps) {
  const [period, setPeriod] = useState<PeriodFilterValue>('all')

  const monthOptions = useMemo(
    () => getAvailableMonthOptions(transactions),
    [transactions],
  )

  const periodTransactions = useMemo(
    () => filterTransactionsByPeriod(transactions, period),
    [transactions, period],
  )

  const periodLabel = getPeriodLabel(period)

  const summary = useMemo(
    () => computeFinancialSummary(perfumes, periodTransactions),
    [perfumes, periodTransactions],
  )

  const topPerfumes = useMemo(
    () => computeTopPerfumes(perfumes, periodTransactions, 5),
    [perfumes, periodTransactions],
  )

  const monthlyCashflow = useMemo(
    () => computeMonthlyCashflow(transactions, 6),
    [transactions],
  )

  const hasFinancialData =
    summary.totalExpense > 0 || summary.totalIncome > 0 || summary.netProfit !== 0

  const positiveProfit = Math.max(0, summary.netProfit)
  const donutTotal = summary.totalExpense + positiveProfit
  const hasDonutData = donutTotal > 0

  const donutData = useMemo(
    () => ({
      labels: ['Total Modal / Pengeluaran', 'Laba Bersih'],
      datasets: [
        {
          data: [summary.totalExpense, positiveProfit],
          backgroundColor: ['#B91C1C', '#15803D'],
          hoverBackgroundColor: ['#991B1B', '#166534'],
          borderColor: '#FFFFFF',
          borderWidth: 2,
        },
      ],
    }),
    [summary.totalExpense, positiveProfit],
  )

  const donutOptions = useMemo<ChartOptions<'doughnut'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: '#18181B',
          titleFont: { family: FONT_FAMILY, size: 12, weight: 600 },
          bodyFont: { family: FONT_FAMILY, size: 12 },
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) =>
              ` ${ctx.label}: ${formatRupiah(Number(ctx.raw ?? 0))}`,
          },
        },
      },
    }),
    [],
  )

  const hasMonthlyData = monthlyCashflow.some(
    (point) => point.income > 0 || point.expense > 0,
  )

  const barData = useMemo(
    () => ({
      labels: monthlyCashflow.map((point) => point.label),
      datasets: [
        {
          label: 'Pemasukan',
          data: monthlyCashflow.map((point) => point.income),
          backgroundColor: '#15803D',
          borderRadius: 4,
          maxBarThickness: 28,
        },
        {
          label: 'Pengeluaran',
          data: monthlyCashflow.map((point) => point.expense),
          backgroundColor: '#B91C1C',
          borderRadius: 4,
          maxBarThickness: 28,
        },
      ],
    }),
    [monthlyCashflow],
  )

  const barOptions = useMemo<ChartOptions<'bar'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: '#18181B',
          titleFont: { family: FONT_FAMILY, size: 12, weight: 600 },
          bodyFont: { family: FONT_FAMILY, size: 12 },
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) =>
              ` ${ctx.dataset.label}: ${formatRupiah(Number(ctx.raw ?? 0))}`,
          },
        },
      },
      scales: {
        x: {
          grid: {
            display: false,
          },
          border: {
            color: '#E5E5E0',
          },
          ticks: {
            color: '#71717A',
            font: { family: FONT_FAMILY, size: 11 },
          },
        },
        y: {
          beginAtZero: true,
          border: {
            display: false,
          },
          grid: {
            color: '#E5E5E0',
          },
          ticks: {
            color: '#71717A',
            font: { family: FONT_FAMILY, size: 11 },
            maxTicksLimit: 5,
            callback: (value) => formatRupiahCompact(Number(value)),
          },
        },
      },
    }),
    [],
  )

  const profitShare =
    donutTotal > 0 ? Math.round((positiveProfit / donutTotal) * 100) : 0
  const expenseShare =
    donutTotal > 0 ? Math.round((summary.totalExpense / donutTotal) * 100) : 0

  const topMaxSold = topPerfumes[0]?.soldBottles ?? 1

  return (
    <div className="space-y-6">
      {/* Header & Filter Periode */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#18181B] md:text-2xl">
              Ringkasan
            </h1>
            <p className="mt-1 text-sm text-[#71717A]">
              Pantau laba, arus kas, dan pergerakan stok parfum ·{' '}
              <span className="font-medium text-[#18181B]">{periodLabel}</span>
            </p>
          </div>
          <div className="hidden md:block">
            <LiveSyncBadge status={realtimeStatus} />
          </div>
        </div>

        <PeriodFilterBar
          value={period}
          onChange={setPeriod}
          monthOptions={monthOptions}
        />
      </div>

      {/* KPI Grid (2 columns on tablet/desktop, 1 column on mobile) */}
      <section
        aria-label="Ringkasan angka keuangan"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {/* Highlight utama: Laba Bersih Setelah Operasional */}
        <article className="rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              Laba Bersih
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                summary.netProfit >= 0
                  ? 'bg-[#F0FDF4] text-[#15803D]'
                  : 'bg-[#FEF2F2] text-[#B91C1C]'
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Setelah Operasional</span>
            </span>
          </div>

          <p
            className={`mt-3 text-2xl font-bold tracking-tight tabular-nums md:text-3xl ${
              summary.netProfit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
            }`}
          >
            {formatRupiah(summary.netProfit)}
          </p>

          <div className="mt-3 space-y-1 border-t border-[#E5E5E0] pt-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#71717A]">
                Laba jual (sebelum ops)
              </span>
              <span className="font-medium text-[#18181B] tabular-nums">
                {formatRupiah(summary.grossProfit)}
                {summary.totalOperationalExpense > 0
                  ? ` − ${formatRupiah(summary.totalOperationalExpense)}`
                  : ''}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#71717A]">Selisih kas bersih</span>
              <span
                className={`font-semibold tabular-nums ${
                  summary.netCashflow >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                }`}
              >
                {summary.netCashflow > 0 ? '+' : ''}
                {formatRupiah(summary.netCashflow)}
              </span>
            </div>
          </div>
        </article>

        {/* Total Pemasukan */}
        <article className="rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              Total Pemasukan
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] px-2.5 py-0.5 text-xs font-medium text-[#15803D]">
              <ArrowDownLeft className="h-3.5 w-3.5" />
              <span>Penjualan</span>
            </span>
          </div>

          <p className="mt-3 text-2xl font-bold tracking-tight text-[#15803D] tabular-nums md:text-3xl">
            {formatRupiah(summary.totalIncome)}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5E0] pt-3 text-xs">
            <span className="text-[#71717A]">HPP botol terjual</span>
            <span className="font-medium text-[#18181B] tabular-nums">
              {formatRupiah(summary.totalCostBasis)}
            </span>
          </div>
        </article>

        {/* Total Pengeluaran / Modal */}
        <article className="rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              Total Pengeluaran / Modal
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF2F2] px-2.5 py-0.5 text-xs font-medium text-[#B91C1C]">
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </span>
          </div>

          <p className="mt-3 text-2xl font-bold tracking-tight text-[#B91C1C] tabular-nums md:text-3xl">
            {formatRupiah(summary.totalExpense)}
          </p>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E5E5E0] pt-3 text-xs text-[#71717A] tabular-nums">
            <span>Modal stok: {formatRupiah(summary.totalCapitalExpense)}</span>
            <span>Ops: {formatRupiah(summary.totalOperationalExpense)}</span>
          </div>
        </article>

        {/* Total Botol Terjual & Sisa Stok */}
        <article className="rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#71717A]">
              Stok &amp; Penjualan Botol
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E0] bg-[#FAF9F6] px-2.5 py-0.5 text-xs font-medium text-[#18181B]">
              <Package className="h-3.5 w-3.5" />
              <span className="tabular-nums">
                {formatNumber(perfumes.length)} varian
              </span>
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-4">
            <div>
              <span className="block text-xs text-[#71717A]">
                Botol Terjual
              </span>
              <p className="mt-0.5 text-2xl font-bold tracking-tight text-[#18181B] tabular-nums md:text-3xl">
                {formatNumber(summary.totalSoldBottles)}
              </p>
            </div>
            <div className="border-l border-[#E5E5E0] pl-4">
              <span className="block text-xs text-[#71717A]">Sisa Stok</span>
              <p className="mt-0.5 text-2xl font-bold tracking-tight text-[#18181B] tabular-nums md:text-3xl">
                {formatNumber(summary.totalRemainingStock)}
              </p>
            </div>
          </div>

          <div className="mt-3 border-t border-[#E5E5E0] pt-3 text-xs text-[#71717A]">
            {period === 'all'
              ? 'Total inventaris aktif di seluruh varian parfum'
              : `Terjual pada ${periodLabel} · Sisa stok saat ini`}
          </div>
        </article>
      </section>

      {/* Charts Section (2 Charts) */}
      <section
        aria-label="Visualisasi grafik keuangan"
        className="grid grid-cols-1 gap-4 lg:grid-cols-12"
      >
        {/* Donut Chart: Total Modal vs Laba */}
        <article className="flex flex-col rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] p-5 lg:col-span-5">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-[#18181B]">
              Proporsi Modal vs Laba
            </h2>
            <p className="mt-0.5 text-xs text-[#71717A]">
              Perbandingan pengeluaran terhadap laba bersih ({periodLabel})
            </p>
          </div>

          {hasFinancialData && hasDonutData ? (
            <div className="mt-5 flex flex-1 flex-col justify-between gap-5">
              <div className="relative mx-auto h-52 w-52">
                <Doughnut data={donutData} options={donutOptions} />
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[#71717A]">
                    Laba
                  </span>
                  <span
                    className={`mt-0.5 text-sm font-bold tabular-nums ${
                      summary.netProfit >= 0
                        ? 'text-[#15803D]'
                        : 'text-[#B91C1C]'
                    }`}
                  >
                    {formatRupiahCompact(summary.netProfit)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5 border-t border-[#E5E5E0] pt-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#18181B]">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#B91C1C]" />
                    <span>Total Modal / Pengeluaran</span>
                  </span>
                  <div className="text-right tabular-nums">
                    <span className="font-semibold text-[#18181B]">
                      {formatRupiah(summary.totalExpense)}
                    </span>
                    <span className="ml-1.5 text-xs text-[#71717A]">
                      ({expenseShare}%)
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[#18181B]">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#15803D]" />
                    <span>Laba Bersih</span>
                  </span>
                  <div className="text-right tabular-nums">
                    <span
                      className={`font-semibold ${
                        summary.netProfit >= 0
                          ? 'text-[#15803D]'
                          : 'text-[#B91C1C]'
                      }`}
                    >
                      {formatRupiah(summary.netProfit)}
                    </span>
                    <span className="ml-1.5 text-xs text-[#71717A]">
                      ({profitShare}%)
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-[#E5E5E0] bg-[#FAF9F6] px-4 py-12 text-center">
              <p className="text-sm font-medium text-[#18181B]">
                Belum ada data modal &amp; laba
              </p>
              <p className="mt-1 text-xs text-[#71717A]">
                Tambahkan parfum atau catat penjualan untuk menampilkan proporsi.
              </p>
            </div>
          )}
        </article>

        {/* Bar Chart: Arus Kas per Bulan (6 bulan terakhir) */}
        <article className="flex flex-col rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-[#18181B]">
                Arus Kas per Bulan
              </h2>
              <p className="mt-0.5 text-xs text-[#71717A]">
                Pemasukan dan pengeluaran selama 6 bulan terakhir
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs text-[#71717A]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#15803D]" />
                <span>Pemasukan</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#B91C1C]" />
                <span>Pengeluaran</span>
              </span>
            </div>
          </div>

          {hasMonthlyData ? (
            <div className="mt-5 h-64 w-full flex-1 md:h-72">
              <Bar data={barData} options={barOptions} />
            </div>
          ) : (
            <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-[#E5E5E0] bg-[#FAF9F6] px-4 py-12 text-center">
              <p className="text-sm font-medium text-[#18181B]">
                Belum ada arus kas bulanan
              </p>
              <p className="mt-1 text-xs text-[#71717A]">
                Grafik batang pemasukan dan pengeluaran akan muncul otomatis
                saat transaksi tercatat.
              </p>
            </div>
          )}
        </article>
      </section>

      {/* Parfum Terlaris */}
      <section aria-label="Parfum terlaris">
        <article className="rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[#18181B]" />
              <div>
                <h2 className="text-base font-semibold tracking-tight text-[#18181B]">
                  Parfum Terlaris
                </h2>
                <p className="text-xs text-[#71717A]">
                  Top 5 varian dengan penjualan terbanyak ({periodLabel})
                </p>
              </div>
            </div>
          </div>

          {topPerfumes.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-[#E5E5E0] bg-[#FAF9F6] px-4 py-10 text-center">
              <p className="text-sm font-medium text-[#18181B]">
                Belum ada data penjualan pada periode ini
              </p>
              <p className="mt-1 text-xs text-[#71717A]">
                Catat penjualan di tab Stok Parfum untuk melihat peringkat
                varian terlaris.
              </p>
            </div>
          ) : (
            <ol className="mt-4 divide-y divide-[#E5E5E0]">
              {topPerfumes.map((item, idx) => {
                const barPercent = Math.max(
                  8,
                  Math.round((item.soldBottles / topMaxSold) * 100),
                )
                return (
                  <li
                    key={item.key}
                    className="flex items-center gap-3 py-3.5 first:pt-1 last:pb-1"
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                        idx === 0
                          ? 'bg-[#18181B] text-white'
                          : 'border border-[#E5E5E0] bg-[#FAF9F6] text-[#71717A]'
                      }`}
                    >
                      {idx + 1}
                    </span>

                    {item.photoUrl ? (
                      <img
                        src={item.photoUrl}
                        alt={item.name}
                        className="h-10 w-10 shrink-0 rounded-lg border border-[#E5E5E0] object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] text-[#A1A1AA]">
                        <Package className="h-4 w-4" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[#18181B]">
                          {item.name}
                        </span>
                        {item.currentStock !== null ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums ${
                              item.currentStock <= 0
                                ? 'bg-[#FEF2F2] text-[#B91C1C]'
                                : item.currentStock <= 3
                                  ? 'bg-[#FEF2F2] text-[#B91C1C]'
                                  : 'bg-[#F0FDF4] text-[#15803D]'
                            }`}
                          >
                            {item.currentStock <= 0
                              ? 'Stok Habis'
                              : `Sisa ${formatNumber(item.currentStock)}`}
                          </span>
                        ) : (
                          <span className="rounded-full bg-[#FAF9F6] px-2 py-0.5 text-[10px] font-medium text-[#71717A]">
                            Diarsipkan
                          </span>
                        )}
                      </div>

                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#F0EFE9]">
                        <div
                          className="h-full rounded-full bg-[#18181B]"
                          style={{ width: `${barPercent}%` }}
                        />
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <p className="text-sm font-bold text-[#18181B]">
                        {formatNumber(item.soldBottles)} botol
                      </p>
                      <p className="text-xs text-[#15803D]">
                        {formatRupiah(item.revenue)}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </article>
      </section>
    </div>
  )
}
