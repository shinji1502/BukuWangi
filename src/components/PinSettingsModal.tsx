import { useEffect, useState, type FormEvent } from 'react'
import { Lock, ShieldCheck, ShieldOff } from 'lucide-react'
import {
  clearLocalPin,
  hasLocalPinConfigured,
  isEnvPinConfigured,
  isValidPinFormat,
  setLocalPin,
  verifyPin,
} from '../lib/pinLock'
import { ModalSheet } from './ModalSheet'

interface PinSettingsModalProps {
  open: boolean
  onClose: () => void
  onPinStateChange: () => void
  onLockNow: () => void
}

export function PinSettingsModal({
  open,
  onClose,
  onPinStateChange,
  onLockNow,
}: PinSettingsModalProps) {
  const envPinActive = isEnvPinConfigured()
  const [localPinActive, setLocalPinActive] = useState(hasLocalPinConfigured())

  const [currentPin, setCurrentPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setLocalPinActive(hasLocalPinConfigured())
      setCurrentPin('')
      setNewPin('')
      setConfirmPin('')
      setError(null)
      setSuccess(null)
    }
  }, [open])

  const handleSavePin = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSuccess(null)

    if (localPinActive) {
      const validCurrent = await verifyPin(currentPin)
      if (!validCurrent) {
        setError('PIN saat ini salah.')
        return
      }
    }

    if (!isValidPinFormat(newPin)) {
      setError('PIN baru harus terdiri dari 4 sampai 6 angka.')
      return
    }
    if (newPin !== confirmPin) {
      setError('Konfirmasi PIN tidak cocok.')
      return
    }

    setSubmitting(true)
    try {
      await setLocalPin(newPin)
      setLocalPinActive(true)
      setCurrentPin('')
      setNewPin('')
      setConfirmPin('')
      setSuccess('PIN berhasil disimpan dan diaktifkan.')
      onPinStateChange()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan PIN.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDisablePin = async () => {
    setError(null)
    setSuccess(null)

    if (!currentPin) {
      setError('Masukkan PIN saat ini terlebih dahulu untuk menonaktifkan kunci.')
      return
    }
    const valid = await verifyPin(currentPin)
    if (!valid) {
      setError('PIN saat ini salah.')
      return
    }

    clearLocalPin()
    setLocalPinActive(false)
    setCurrentPin('')
    setNewPin('')
    setConfirmPin('')
    setSuccess('Kunci PIN perangkat ini telah dinonaktifkan.')
    onPinStateChange()
  }

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Keamanan Kunci PIN"
      subtitle="Lindungi data stok & omzet agar tidak mudah dibuka orang lain."
    >
      <div className="space-y-4">
        {envPinActive ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-[#BBF7D0] bg-[#F0FDF4] p-3.5 text-xs text-[#15803D]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-1">
                <p className="font-semibold">PIN Global Aktif (VITE_APP_PIN)</p>
                <p className="leading-relaxed">
                  Kunci PIN dikonfigurasi melalui pengaturan server/environment
                  dan berlaku di semua perangkat yang membuka web ini.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-4 text-sm font-medium text-[#18181B] hover:bg-[#FAF9F6]"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onLockNow()
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#18181B] px-5 text-sm font-medium text-white hover:bg-[#27272A]"
              >
                <Lock className="h-4 w-4" />
                <span>Kunci Sekarang</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSavePin} className="space-y-4">
            <div
              className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs ${
                localPinActive
                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D]'
                  : 'border-[#E5E5E0] bg-[#FAF9F6] text-[#71717A]'
              }`}
            >
              {localPinActive ? (
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <ShieldOff className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <div className="space-y-1">
                <p className="font-semibold text-[#18181B]">
                  {localPinActive
                    ? 'Kunci PIN aktif di perangkat ini'
                    : 'Kunci PIN belum diaktifkan'}
                </p>
                <p className="leading-relaxed">
                  {localPinActive
                    ? 'Web akan meminta PIN setiap kali tab baru dibuka atau saat tombol Kunci Sekarang ditekan.'
                    : 'Buat PIN 4–6 angka untuk mengunci akses di browser ini. Untuk PIN yang sama di semua HP, tambahkan variabel VITE_APP_PIN di pengaturan hosting (Vercel).'}
                </p>
              </div>
            </div>

            {localPinActive && (
              <div>
                <label
                  htmlFor="pin-current"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
                >
                  PIN Saat Ini
                </label>
                <input
                  id="pin-current"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Masukkan PIN lama"
                  value={currentPin}
                  onChange={(e) =>
                    setCurrentPin(
                      e.target.value.replace(/[^0-9]/g, '').slice(0, 6),
                    )
                  }
                  disabled={submitting}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm tracking-widest text-[#18181B] focus:border-[#18181B] focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="pin-new"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
                >
                  {localPinActive ? 'PIN Baru (4–6 Angka)' : 'Buat PIN (4–6 Angka)'}
                </label>
                <input
                  id="pin-new"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Contoh: 1234"
                  value={newPin}
                  onChange={(e) =>
                    setNewPin(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))
                  }
                  disabled={submitting}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm tracking-widest text-[#18181B] focus:border-[#18181B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pin-confirm"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
                >
                  Ulangi PIN
                </label>
                <input
                  id="pin-confirm"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Ketik ulang PIN"
                  value={confirmPin}
                  onChange={(e) =>
                    setConfirmPin(
                      e.target.value.replace(/[^0-9]/g, '').slice(0, 6),
                    )
                  }
                  disabled={submitting}
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm tracking-widest text-[#18181B] focus:border-[#18181B] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
              >
                {error}
              </p>
            )}

            {success && (
              <p
                role="status"
                className="rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-xs font-medium text-[#15803D]"
              >
                {success}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                {localPinActive && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleDisablePin()}
                      disabled={submitting}
                      className="min-h-[44px] rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2]"
                    >
                      Nonaktifkan PIN
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        onLockNow()
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] px-3.5 text-xs font-medium text-[#18181B] hover:bg-[#F0EFE9]"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>Kunci Layar</span>
                    </button>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="min-h-[44px] rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-4 text-sm font-medium text-[#18181B] hover:bg-[#FAF9F6]"
                >
                  Tutup
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[44px] rounded-lg bg-[#18181B] px-5 text-sm font-medium text-white hover:bg-[#27272A] disabled:opacity-50"
                >
                  {submitting
                    ? 'Menyimpan...'
                    : localPinActive
                      ? 'Ubah PIN'
                      : 'Aktifkan PIN'}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </ModalSheet>
  )
}
