export interface CompressedImageResult {
  blob: Blob
  extension: 'webp' | 'jpg'
  width: number
  height: number
  originalSize: number
  compressedSize: number
}

const MAX_IMAGE_WIDTH = 800
const COMPRESSION_QUALITY = 0.82

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(objectUrl)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl)
      reject(new Error('File gambar tidak dapat dibaca. Pilih file JPG, PNG, atau WebP.'))
    }
    img.src = objectUrl
  })
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality)
  })
}

/**
 * Mengompres gambar di sisi klien: lebar maksimal 800px,
 * format WebP (atau fallback JPEG) agar cepat diunggah pada jaringan seluler.
 */
export async function compressImageForUpload(
  file: File,
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File yang dipilih harus berupa gambar.')
  }

  const img = await loadImageElement(file)
  const scale = img.naturalWidth > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / img.naturalWidth : 1
  const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale))
  const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = targetWidth
  canvas.height = targetHeight

  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Browser tidak mendukung kompresi gambar Canvas.')
  }

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight)

  // Utamakan WebP untuk ukuran lebih ringan; fallback ke JPEG bila browser tidak mendukung encoding WebP
  const webpBlob = await canvasToBlob(canvas, 'image/webp', COMPRESSION_QUALITY)
  if (webpBlob && webpBlob.type === 'image/webp') {
    return {
      blob: webpBlob,
      extension: 'webp',
      width: targetWidth,
      height: targetHeight,
      originalSize: file.size,
      compressedSize: webpBlob.size,
    }
  }

  const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', COMPRESSION_QUALITY)
  if (!jpegBlob) {
    throw new Error('Gagal mengompres gambar. Coba pilih foto lain.')
  }

  return {
    blob: jpegBlob,
    extension: 'jpg',
    width: targetWidth,
    height: targetHeight,
    originalSize: file.size,
    compressedSize: jpegBlob.size,
  }
}
