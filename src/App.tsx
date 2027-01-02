import { useState } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { CashflowTab } from './components/CashflowTab'
import { DashboardTab } from './components/DashboardTab'
import { LayoutShell } from './components/LayoutShell'
import { SetupNotice } from './components/SetupNotice'
import { StockTab } from './components/StockTab'
import { useBukuWangiData } from './hooks/useBukuWangiData'
import { isSupabaseConfigured } from './lib/supabase'
import type { ActiveTab } from './types/database'

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard')
  const {
    perfumes,
    transactions,
    loading,
    error,
    realtimeStatus,
    refetch,
    addPerfume,
    recordSale,
    recordRestock,
    recordExpense,
    deletePerfume,
  } = useBukuWangiData()

  return (
    <LayoutShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      realtimeStatus={realtimeStatus}
    >
      <div className="space-y-5">
        {!isSupabaseConfigured && <SetupNotice />}

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FFFFFF] px-3 text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Coba Lagi</span>
            </button>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            <div className="h-8 w-44 animate-pulse rounded-lg bg-[#E5E5E0]/70" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="h-36 animate-pulse rounded-xl border border-[#E5E5E0] bg-[#FFFFFF]" />
              <div className="h-36 animate-pulse rounded-xl border border-[#E5E5E0] bg-[#FFFFFF]" />
              <div className="h-36 animate-pulse rounded-xl border border-[#E5E5E0] bg-[#FFFFFF]" />
              <div className="h-36 animate-pulse rounded-xl border border-[#E5E5E0] bg-[#FFFFFF]" />
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <DashboardTab
                perfumes={perfumes}
                transactions={transactions}
                realtimeStatus={realtimeStatus}
              />
            )}

            {activeTab === 'stock' && (
              <StockTab
                perfumes={perfumes}
                transactions={transactions}
                canWrite={isSupabaseConfigured}
                onAddPerfume={addPerfume}
                onRecordSale={recordSale}
                onRecordRestock={recordRestock}
                onDeletePerfume={deletePerfume}
              />
            )}

            {activeTab === 'cashflow' && (
              <CashflowTab
                transactions={transactions}
                canWrite={isSupabaseConfigured}
                onRecordExpense={recordExpense}
              />
            )}
          </>
        )}
      </div>
    </LayoutShell>
  )
}
