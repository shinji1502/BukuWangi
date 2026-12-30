import type { RealtimeStatus } from '../types/database'

interface LiveSyncBadgeProps {
  status: RealtimeStatus
}

export function LiveSyncBadge({ status }: LiveSyncBadgeProps) {
  const config: Record<
    RealtimeStatus,
    { label: string; dotClass: string; pillClass: string }
  > = {
    live: {
      label: 'Live',
      dotClass: 'bg-[#15803D]',
      pillClass: 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]',
    },
    connecting: {
      label: 'Menyambung',
      dotClass: 'bg-[#71717A] animate-pulse',
      pillClass: 'bg-[#FFFFFF] text-[#71717A] border-[#E5E5E0]',
    },
    reconnecting: {
      label: 'Sinkron ulang',
      dotClass: 'bg-[#B45309] animate-pulse',
      pillClass: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    },
    disconnected: {
      label: 'Terputus',
      dotClass: 'bg-[#B91C1C]',
      pillClass: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    },
    unconfigured: {
      label: 'Belum setup',
      dotClass: 'bg-[#71717A]',
      pillClass: 'bg-[#FFFFFF] text-[#71717A] border-[#E5E5E0]',
    },
  }

  const current = config[status]

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium tracking-tight ${current.pillClass}`}
      title={
        status === 'live'
          ? 'Terhubung ke Supabase Realtime — perubahan otomatis tersinkron lintas perangkat'
          : undefined
      }
    >
      <span className="relative flex h-2 w-2">
        {status === 'live' && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#15803D] opacity-60" />
        )}
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${current.dotClass}`}
        />
      </span>
      <span>{current.label}</span>
    </span>
  )
}
