import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react'
import { Camera, ImagePlus, Trash2 } from 'lucide-react'
import type { UpdatePerfumeInput } from '../hooks/useBukuWangiData'
import {
  formatFileSize,
  formatNumericInput,
  parseRupiahInput,
} from '../lib/format'
import type { Perfume } from '../types/database'
import { ModalSheet } from './ModalSheet'

interface EditPerfumeModalProps {
  perfume: Perfume | null
  defaultSellingPrice: number | null
  onClose: () => void
  onSubmit: (input: UpdatePerfumeInput) => Promise<void>
}

export function EditPerfumeModal({
  perfume,
  defaultSellingPrice,
  onClose,
  onSubmit,
}: EditPerfumeModalProps) {
  const [name, setName] = useState('')
  const [costText, setCostText] = useState('')
  const [stockText, setStockText] = useState('')
  const [sellingPriceText, setSellingPriceText] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [removePhoto, setRemovePhoto] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cameraInputRef = useRef<HTMLInputElement | null>(null)
  const galleryInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (perfume) {
      setName(perfume.name)
      setCostText(formatNumericInput(String(Math.round(perfume.cost_per_bottle))))
      setStockText(String(perfume.current_stock))
      setSellingPriceText(
        defaultSellingPrice && defaultSellingPrice > 0
          ? formatNumericInput(String(Math.round(defaultSellingPrice)))
          : '',
      )
      setPhotoFile(null)
      setRemovePhoto(false)
      setError(null)
    }
  }, [perfume, defaultSellingPrice])

  useEffect(() => {
    if (!photoFile) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(photoFile)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [photoFile])

  if (!perfume) return null

  const displayedPhotoUrl =
    previewUrl ?? (removePhoto ? null : perfume.photo_url)

  const handleClose = () => {
    if (submitting) return
    onClose()
  }

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null
    event.target.value = ''
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('File yang dipilih harus berupa gambar.')
      return
    }
    setError(null)
    setPhotoFile(file)
    setRemovePhoto(false)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    const cleanName = name.trim()
    const costPerBottle = parseRupiahInput(costText)
    const currentStock =
      stockText.trim() === '' ? 0 : parseRupiahInput(stockText)
    const parsedSellingPrice = parseRupiahInput(sellingPriceText)

    if (!cleanName) {
      setError('Nama varian parfum wajib diisi.')
      return
    }
    if (costPerBottle < 0) {
      setError('Modal per botol tidak valid.')
      return
    }
    if (currentStock < 0) {
      setError('Stok tidak boleh negatif.')
      return
    }

    setSubmitting(true)
    try {
      await onSubmit({
        perfume,
        name: cleanName,
        costPerBottle,
        currentStock,
        defaultSellingPrice: parsedSellingPrice > 0 ? parsedSellingPrice : null,
        photoFile,
        removePhoto,
      })
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memperbarui parfum.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalSheet
      open={Boolean(perfume)}
      onClose={handleClose}
      title="Edit Parfum"
      subtitle="Ubah nama, foto, modal, stok, atau harga jual default."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Foto Parfum */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Foto Parfum
          </label>

          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {displayedPhotoUrl ? (
            <div className="mt-2 flex items-center gap-4 rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] p-3">
              <img
                src={displayedPhotoUrl}
                alt={perfume.name}
                className="h-20 w-20 shrink-0 rounded-lg border border-[#E5E5E0] object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#18181B]">
                  {photoFile ? photoFile.name : 'Foto saat ini'}
                </p>
                <p className="mt-0.5 text-xs text-[#71717A] tabular-nums">
                  {photoFile
                    ? `${formatFileSize(photoFile.size)} · Dikompres saat disimpan`
                    : 'Klik ganti foto untuk memperbarui'}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    disabled={submitting}
                    className="inline-flex min-h-[36px] items-center rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3 text-xs font-medium text-[#18181B] hover:bg-[#F0EFE9]"
                  >
                    Ganti Foto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoFile(null)
                      setRemovePhoto(true)
                    }}
                    disabled={submitting}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus Foto</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="mt-2 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                disabled={submitting}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-dashed border-[#D6D5CE] bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-[#18181B] transition-colors hover:bg-[#F0EFE9]"
              >
                <Camera className="h-4 w-4 text-[#71717A]" />
                <span>Kamera HP</span>
              </button>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={submitting}
                className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-dashed border-[#D6D5CE] bg-[#FAF9F6] px-3 py-2.5 text-sm font-medium text-[#18181B] transition-colors hover:bg-[#F0EFE9]"
              >
                <ImagePlus className="h-4 w-4 text-[#71717A]" />
                <span>Pilih Galeri</span>
              </button>
            </div>
          )}
        </div>

        {/* Nama Parfum */}
        <div>
          <label
            htmlFor="edit-perfume-name"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Nama Parfum
          </label>
          <input
            id="edit-perfume-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={submitting}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm text-[#18181B] focus:border-[#18181B] focus:outline-none"
          />
        </div>

        {/* Modal & Stok */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="edit-perfume-cost"
              className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
            >
              Modal per Botol (Rp)
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-[#71717A]">
                Rp
              </span>
              <input
                id="edit-perfume-cost"
                type="text"
                inputMode="numeric"
                required
                value={costText}
                onChange={(e) => setCostText(formatNumericInput(e.target.value))}
                disabled={submitting}
                className="min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] pl-10 pr-3.5 text-sm text-[#18181B] tabular-nums focus:border-[#18181B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="edit-perfume-stock"
              className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
            >
              Sisa Stok Saat Ini (Botol)
            </label>
            <input
              id="edit-perfume-stock"
              type="text"
              inputMode="numeric"
              value={stockText}
              onChange={(e) => {
                const digits = e.target.value.replace(/[^0-9]/g, '')
                setStockText(digits)
              }}
              disabled={submitting}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm text-[#18181B] tabular-nums focus:border-[#18181B] focus:outline-none"
            />
          </div>
        </div>

        {/* Harga Jual Default */}
        <div>
          <label
            htmlFor="edit-perfume-selling-price"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Harga Jual Default / Botol (Opsional)
          </label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-[#71717A]">
              Rp
            </span>
            <input
              id="edit-perfume-selling-price"
              type="text"
              inputMode="numeric"
              placeholder="Contoh: 300.000"
              value={sellingPriceText}
              onChange={(e) =>
                setSellingPriceText(formatNumericInput(e.target.value))
              }
              disabled={submitting}
              className="min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] pl-10 pr-3.5 text-sm text-[#18181B] tabular-nums placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
            />
          </div>
          <p className="mt-1 text-[11px] text-[#71717A]">
            Akan otomatis terisi saat klik Catat Terjual dan tetap bisa diubah
            bila ada diskon.
          </p>
        </div>

        {error && (
          <p
            role="alert"
            className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]"
          >
            {error}
          </p>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={submitting}
            className="min-h-[44px] rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-4 text-sm font-medium text-[#18181B] transition-colors hover:bg-[#FAF9F6]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] rounded-lg bg-[#18181B] px-5 text-sm font-medium text-white transition-colors hover:bg-[#27272A] disabled:opacity-50"
          >
            {submitting ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>
    </ModalSheet>
  )
}
