import { useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'

interface ModalSheetProps {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
}

export function ModalSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
}: ModalSheetProps) {
  useEffect(() => {
    if (!open) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#18181B]/45 md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-sheet-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div className="flex max-h-[92dvh] w-full flex-col rounded-t-2xl border border-[#E5E5E0] bg-[#FFFFFF] md:max-w-lg md:rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E5E0] px-5 py-4">
          <div>
            <h2
              id="modal-sheet-title"
              className="text-base font-semibold tracking-tight text-[#18181B]"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#71717A]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] text-[#18181B] transition-colors hover:bg-[#F0EFE9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 pt-5 pb-modal-safe">{children}</div>
      </div>
    </div>
  )
}
