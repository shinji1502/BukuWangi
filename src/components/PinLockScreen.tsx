import { useState, type FormEvent } from 'react'
import { Delete, Lock } from 'lucide-react'
import { markSessionUnlocked, verifyPin } from '../lib/pinLock'

interface PinLockScreenProps {
  onUnlock: () => void
}

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back']

export function PinLockScreen({ onUnlock }: PinLockScreenProps) {
  const [pin, setPin] = useState('')
  const [checking, setChecking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDigit = (digit: string) => {
    if (checking || pin.length >= 6) return
    setError(null)
    setPin((prev) => prev + digit)
  }

  const handleBackspace = () => {
    if (checking) return
    setError(null)
    setPin((prev) => prev.slice(0, -1))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (pin.length < 4) {
      setError('Masukkan minimal 4 angka PIN.')
      return
    }
    setChecking(true)
    setError(null)
    try {
      const ok = await verifyPin(pin)
      if (ok) {
        markSessionUnlocked()
        onUnlock()
      } else {
        setError('PIN salah. Silakan coba lagi.')
        setPin('')
      }
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#FAF9F6] px-4 py-8">
      <div className="w-full max-w-sm rounded-2xl border border-[#E5E5E0] bg-[#FFFFFF] p-6 shadow-xs">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#18181B] text-white">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="mt-4 text-lg font-bold tracking-tight text-[#18181B]">
            BukuWangi Terkunci
          </h1>
          <p className="mt-1 text-xs text-[#71717A]">
            Masukkan PIN untuk membuka data stok dan keuangan parfum.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="pin-lock-input" className="sr-only">
              Masukkan PIN
            </label>
            <input
              id="pin-lock-input"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              maxLength={6}
              placeholder="••••"
              value={pin}
              onChange={(e) => {
                setError(null)
                setPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))
              }}
              disabled={checking}
              className="min-h-[48px] w-full rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] px-4 text-center text-xl font-bold tracking-[0.45em] text-[#18181B] placeholder:tracking-[0.3em] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:bg-[#FFFFFF] focus:outline-none"
            />
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-center text-xs font-medium text-[#B91C1C]"
            >
              {error}
            </p>
          )}

          {/* Tombol Angka Cepat untuk HP */}
          <div className="grid grid-cols-3 gap-2">
            {KEYPAD.map((key, idx) => {
              if (key === '') {
                return <div key={`empty-${idx}`} />
              }
              if (key === 'back') {
                return (
                  <button
                    key="back"
                    type="button"
                    onClick={handleBackspace}
                    disabled={checking || pin.length === 0}
                    aria-label="Hapus angka terakhir"
                    className="flex min-h-[48px] items-center justify-center rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] text-[#18181B] transition-colors hover:bg-[#F0EFE9] disabled:opacity-40"
                  >
                    <Delete className="h-4 w-4" />
                  </button>
                )
              }
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleDigit(key)}
                  disabled={checking}
                  className="min-h-[48px] rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] text-base font-semibold text-[#18181B] tabular-nums transition-colors hover:bg-[#FAF9F6] active:bg-[#F0EFE9]"
                >
                  {key}
                </button>
              )
            })}
          </div>

          <button
            type="submit"
            disabled={checking || pin.length < 4}
            className="min-h-[46px] w-full rounded-xl bg-[#18181B] text-sm font-semibold text-white transition-colors hover:bg-[#27272A] disabled:opacity-40"
          >
            {checking ? 'Memeriksa...' : 'Buka BukuWangi'}
          </button>
        </form>
      </div>
    </div>
  )
}
