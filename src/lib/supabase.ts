import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Perfume, Transaction } from '../types/database'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

export const PERFUME_PHOTOS_BUCKET = 'perfume-photos'

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-id') &&
    !supabaseAnonKey.includes('your-supabase-anon-key'),
)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null

export function normalizePerfume(row: Record<string, unknown>): Perfume {
  return {
    id: String(row.id),
    name: String(row.name ?? ''),
    cost_per_bottle: Number(row.cost_per_bottle ?? 0),
    initial_stock: Number(row.initial_stock ?? 0),
    current_stock: Number(row.current_stock ?? 0),
    photo_url: row.photo_url ? String(row.photo_url) : null,
    created_at: String(row.created_at ?? new Date().toISOString()),
  }
}

export function normalizeTransaction(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    type: row.type === 'income' ? 'income' : 'expense',
    perfume_id: row.perfume_id ? String(row.perfume_id) : null,
    quantity: Number(row.quantity ?? 0),
    amount: Number(row.amount ?? 0),
    cost_basis: Number(row.cost_basis ?? 0),
    note: row.note !== null && row.note !== undefined ? String(row.note) : null,
    transaction_date: String(row.transaction_date ?? new Date().toISOString()),
  }
}

export async function uploadPerfumePhoto(
  blob: Blob,
  extension: 'webp' | 'jpg',
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase belum dikonfigurasi. Periksa file .env Anda.')
  }

  const uniqueId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  const filePath = `perfumes/${Date.now()}-${uniqueId}.${extension}`
  const contentType = extension === 'webp' ? 'image/webp' : 'image/jpeg'

  const { error: uploadError } = await supabase.storage
    .from(PERFUME_PHOTOS_BUCKET)
    .upload(filePath, blob, {
      contentType,
      cacheControl: '3600',
      upsert: false,
    })

  if (uploadError) {
    throw new Error(`Gagal mengunggah foto: ${uploadError.message}`)
  }

  const { data } = supabase.storage
    .from(PERFUME_PHOTOS_BUCKET)
    .getPublicUrl(filePath)

  if (!data?.publicUrl) {
    throw new Error('Gagal mendapatkan URL publik foto dari Supabase Storage.')
  }

  return data.publicUrl
}
