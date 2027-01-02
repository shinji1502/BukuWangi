import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Camera, ImagePlus, Trash2 } from 'lucide-react'
import type { AddPerfumeInput } from '../hooks/useBukuWangiData'
import {
  formatFileSize,
  formatNumericInput,
  formatRupiah,
  parseRupiahInput,
} from '../lib/format'
import { ModalSheet } from './ModalSheet'

interface AddPerfumeModalProps {
  open: boolean
  onClose: () => void
  onSubmit: (input: AddPerfumeInput) => Promise<void>
}

export function AddPerfumeModal({
  open,
  onClose,
  onSubmit,
}: AddPerfumeModalProps) {
  const [name, setName] = useState('')
  const [costText, setCostText] = useState('')
  const [stockText, setStockText] = useState('')
  const [sellingPriceText, setSellingPriceText] = useState('')
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const cameraInputRef = useRef<HTMLInputElement | null>(null)
  const galleryInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!photoFile) {
      setPreviewUrl(null)
      return
    }
    const url = URL.createObjectURL(photoFile)
    setPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [photoFile])

  const resetForm = () => {
    setName('')
    setCostText('')
    setStockText('')
    setSellingPriceText('')
    setPhotoFile(null)
    setError(null)
  }

  const handleClose = () => {
    if (submitting) return
    resetForm()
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
  }

  const costPerBottle = parseRupiahInput(costText)
  const initialStock = parseRupiahInput(stockText)
  const totalInitialModal = costPerBottle * initialStock

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    if (!name.trim()) {
      setError('Nama varian parfum wajib diisi.')
      return
    }
    if (costPerBottle <= 0) {
      setError('Modal per botol harus lebih dari Rp0.')
      return
    }
    if (initialStock < 1) {
      setError('Stok awal minimal 1 botol.')
      return
    }

    const parsedSellingPrice = parseRupiahInput(sellingPriceText)

    setSubmitting(true)
    try {
      await onSubmit({
        name: name.trim(),
        costPerBottle,
        initialStock,
        defaultSellingPrice: parsedSellingPrice > 0 ? parsedSellingPrice : null,
        photoFile,
      })
      resetForm()
      onClose()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan parfum baru.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <ModalSheet
      open={open}
      onClose={handleClose}
      title="Tambah Parfum Baru"
      subtitle="Stok awal akan otomatis tercatat sebagai pengeluaran modal."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Upload Foto */}
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]">
            Foto Parfum (Opsional)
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

          {previewUrl ? (
            <div className="mt-2 flex items-center gap-4 rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] p-3">
              <img
                src={previewUrl}
                alt="Pratinjau foto parfum"
                className="h-20 w-20 shrink-0 rounded-lg border border-[#E5E5E0] object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-[#18181B]">
                  {photoFile?.name}
                </p>
                <p className="mt-0.5 text-xs text-[#71717A] tabular-nums">
                  {photoFile ? formatFileSize(photoFile.size) : ''} · Dikompres maks. 800px saat disimpan
                </p>
                <div className="mt-2 flex gap-2">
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
                    onClick={() => setPhotoFile(null)}
                    disabled={submitting}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 text-xs font-medium text-[#B91C1C] hover:bg-[#FEE2E2]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Hapus</span>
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
            htmlFor="perfume-name"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Nama Parfum
          </label>
          <input
            id="perfume-name"
            type="text"
            required
            placeholder="Contoh: Baccarat Extrait 35ml"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={submitting}
            className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm text-[#18181B] placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
          />
        </div>

        {/* Modal & Stok Awal */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="perfume-cost"
              className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
            >
              Modal per Botol (Rp)
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-[#71717A]">
                Rp
              </span>
              <input
                id="perfume-cost"
                type="text"
                inputMode="numeric"
                required
                placeholder="45.000"
                value={costText}
                onChange={(e) => setCostText(formatNumericInput(e.target.value))}
                disabled={submitting}
                className="min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] pl-10 pr-3.5 text-sm text-[#18181B] tabular-nums placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="perfume-stock"
              className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
            >
              Stok Awal (Botol)
            </label>
            <input
              id="perfume-stock"
              type="text"
              inputMode="numeric"
              required
              placeholder="12"
              value={stockText}
              onChange={(e) => setStockText(formatNumericInput(e.target.value))}
              disabled={submitting}
              className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E5E5E0] bg-[#FFFFFF] px-3.5 text-sm text-[#18181B] tabular-nums placeholder:text-[#A1A1AA] focus:border-[#18181B] focus:outline-none"
            />
          </div>
        </div>

        {/* Harga Jual Default */}
        <div>
          <label
            htmlFor="perfume-selling-price"
            className="block text-xs font-semibold uppercase tracking-wider text-[#71717A]"
          >
            Harga Jual Default / Botol (Opsional)
          </label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm text-[#71717A]">
              Rp
            </span>
            <input
              id="perfume-selling-price"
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
            Otomatis terisi saat mencatat penjualan, tetap bisa diubah bila ada
            diskon.
          </p>
        </div>

        {/* Ringkasan Modal Otomatis */}
        <div className="rounded-xl border border-[#E5E5E0] bg-[#FAF9F6] px-4 py-3">
          <div className="flex items-center justify-between text-xs text-[#71717A]">
            <span>Pengeluaran modal awal tercatat</span>
            <span className="font-semibold text-[#B91C1C] tabular-nums">
              {formatRupiah(totalInitialModal)}
            </span>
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
            {submitting
              ? photoFile
                ? 'Mengunggah & Menyimpan...'
                : 'Menyimpan...'
              : 'Simpan Parfum'}
          </button>
        </div>
      </form>
    </ModalSheet>
  )
}
