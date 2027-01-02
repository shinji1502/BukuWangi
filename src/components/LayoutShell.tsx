import type { ReactNode } from 'react'
import { BarChart3, Lock, Package, ShieldCheck, Wallet } from 'lucide-react'
import type { ActiveTab, RealtimeStatus } from '../types/database'
import { LiveSyncBadge } from './LiveSyncBadge'

interface LayoutShellProps {
  activeTab: ActiveTab
  onSelectTab: (tab: ActiveTab) => void
  realtimeStatus: RealtimeStatus
  pinEnabled: boolean
  onOpenPinSettings: () => void
  onLockNow: () => void
  children: ReactNode
}

const NAV_ITEMS: {
  id: ActiveTab
  label: string
  mobileLabel: string
  icon: typeof BarChart3
}[] = [
  {
    id: 'dashboard',
    label: 'Ringkasan',
    mobileLabel: 'Ringkasan',
    icon: BarChart3,
  },
  {
    id: 'stock',
    label: 'Stok Parfum',
    mobileLabel: 'Stok',
    icon: Package,
  },
  {
    id: 'cashflow',
    label: 'Riwayat Kas',
    mobileLabel: 'Kas',
    icon: Wallet,
  },
]

export function LayoutShell({
  activeTab,
  onSelectTab,
  realtimeStatus,
  pinEnabled,
  onOpenPinSettings,
  onLockNow,
  children,
}: LayoutShellProps) {
  return (
    <div className="min-h-dvh bg-[#FAF9F6] text-[#18181B] md:flex">
      {/* Desktop Sidebar (>= 768px) */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:border-r md:border-[#E5E5E0] md:bg-[#FFFFFF]">
        <div className="flex items-center justify-between border-b border-[#E5E5E0] px-5 py-5">
          <div>
            <span className="block text-lg font-bold tracking-tight text-[#18181B]">
              BukuWangi
            </span>
            <span className="block text-[11px] font-medium text-[#71717A]">
              Stok &amp; Keuangan Parfum
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-[#18181B] text-white'
                    : 'text-[#71717A] hover:bg-[#FAF9F6] hover:text-[#18181B]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="space-y-3 border-t border-[#E5E5E0] px-4 py-4">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onOpenPinSettings}
              className="flex min-h-[38px] flex-1 items-center gap-2 rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] px-3 text-xs font-medium text-[#18181B] transition-colors hover:bg-[#F0EFE9]"
            >
              {pinEnabled ? (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#15803D]" />
              ) : (
                <Lock className="h-3.5 w-3.5 shrink-0 text-[#71717A]" />
              )}
              <span>{pinEnabled ? 'PIN Aktif' : 'Atur Kunci PIN'}</span>
            </button>
            {pinEnabled && (
              <button
                type="button"
                onClick={onLockNow}
                title="Kunci layar sekarang"
                aria-label="Kunci layar sekarang"
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] text-[#18181B] transition-colors hover:bg-[#FAF9F6]"
              >
                <Lock className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center justify-between px-1">
            <span className="text-xs text-[#71717A]">Sinkronisasi</span>
            <LiveSyncBadge status={realtimeStatus} />
          </div>
        </div>
      </aside>

      {/* Mobile Header (< 768px) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E5E5E0] bg-[#FAF9F6] px-4 py-3 md:hidden">
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold tracking-tight text-[#18181B]">
            BukuWangi
          </span>
          <span className="text-[11px] text-[#71717A]">Parfum</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPinSettings}
            aria-label={pinEnabled ? 'Pengaturan Kunci PIN (Aktif)' : 'Atur Kunci PIN'}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] text-[#18181B]"
          >
            {pinEnabled ? (
              <ShieldCheck className="h-4 w-4 text-[#15803D]" />
            ) : (
              <Lock className="h-4 w-4 text-[#71717A]" />
            )}
          </button>
          <LiveSyncBadge status={realtimeStatus} />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 md:px-8 md:py-8">
        {children}
      </main>

      {/* Mobile Bottom Navigation Bar (< 768px) */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E5E0] bg-[#FFFFFF] pb-safe md:hidden"
      >
        <div className="grid grid-cols-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex min-h-[56px] flex-col items-center justify-center gap-1 px-2 py-2 text-xs font-medium transition-colors ${
                  isActive
                    ? 'text-[#18181B]'
                    : 'text-[#71717A] hover:text-[#18181B]'
                }`}
              >
                <span
                  className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                    isActive ? 'bg-[#18181B] text-white' : 'bg-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className={isActive ? 'font-semibold' : 'font-medium'}>
                  {item.mobileLabel}
                </span>
              </button>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
