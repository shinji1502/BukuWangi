import { Calendar } from 'lucide-react'
import type { MonthOption, PeriodFilterValue } from '../lib/finance'

interface PeriodFilterBarProps {
  value: PeriodFilterValue
  onChange: (next: PeriodFilterValue) => void
  monthOptions: MonthOption[]
}

const PRESET_OPTIONS: { id: PeriodFilterValue; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'this_month', label: 'Bulan Ini' },
  { id: 'last_month', label: 'Bulan Lalu' },
]

export function PeriodFilterBar({
  value,
  onChange,
  monthOptions,
}: PeriodFilterBarProps) {
  const isCustomMonth =
    value !== 'all' && value !== 'this_month' && value !== 'last_month'

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="group"
        aria-label="Filter periode waktu"
        className="inline-flex items-center rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] p-1"
      >
        {PRESET_OPTIONS.map((option) => {
          const isActive = value === option.id
          return (
            <button
              key={option.id}
              type="button"
              onClick={() => onChange(option.id)}
              className={`min-h-[34px] rounded-md px-3 text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-[#18181B] text-white'
                  : 'text-[#71717A] hover:text-[#18181B]'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      {monthOptions.length > 0 && (
        <div className="relative inline-flex items-center">
          <Calendar className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#71717A]" />
          <select
            aria-label="Pilih bulan tertentu"
            value={isCustomMonth ? value : ''}
            onChange={(e) => {
              const selected = e.target.value
              if (selected) {
                onChange(selected)
              }
            }}
            className={`min-h-[42px] appearance-none rounded-lg border bg-[#FFFFFF] pl-8 pr-8 text-xs font-medium transition-colors focus:border-[#18181B] focus:outline-none ${
              isCustomMonth
                ? 'border-[#18181B] text-[#18181B]'
                : 'border-[#E5E5E0] text-[#71717A] hover:text-[#18181B]'
            }`}
          >
            <option value="" disabled>
              Pilih Bulan...
            </option>
            {monthOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-2.5 text-[10px] text-[#71717A]">
            ▾
          </span>
        </div>
      )}
    </div>
  )
}
