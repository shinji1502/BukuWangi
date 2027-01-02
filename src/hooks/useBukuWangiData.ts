import { useCallback, useEffect, useState } from 'react'
import {
  loadDefaultPrices,
  removeDefaultPriceFromStorage,
  setDefaultPriceInStorage,
} from '../lib/defaultPrices'
import { getTransactionCategory } from '../lib/finance'
import { compressImageForUpload } from '../lib/imageCompression'
import {
  isSupabaseConfigured,
  normalizePerfume,
  normalizeTransaction,
  supabase,
  uploadPerfumePhoto,
} from '../lib/supabase'
import type { Perfume, RealtimeStatus, Transaction } from '../types/database'

export interface AddPerfumeInput {
  name: string
  costPerBottle: number
  initialStock: number
  defaultSellingPrice?: number | null
  photoFile: File | null
}

export interface UpdatePerfumeInput {
  perfume: Perfume
  name: string
  costPerBottle: number
  currentStock: number
  defaultSellingPrice: number | null
  photoFile: File | null
  removePhoto?: boolean
}

export interface RecordSaleInput {
  perfume: Perfume
  quantity: number
  totalAmount: number
  note?: string
}

export interface RecordRestockInput {
  perfume: Perfume
  quantity: number
  costPerBottle: number
  note?: string
}

export interface RecordExpenseInput {
  amount: number
  note: string
}

export interface UpdateTransactionInput {
  transaction: Transaction
  amount: number
  quantity: number
  note: string
  transactionDateIso: string
  adjustStock: boolean
}

export interface DeleteTransactionInput {
  transaction: Transaction
  adjustStock: boolean
}

function sortPerfumes(items: Perfume[]): Perfume[] {
  return [...items].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  )
}

function sortTransactions(items: Transaction[]): Transaction[] {
  return [...items].sort(
    (a, b) =>
      new Date(b.transaction_date).getTime() -
      new Date(a.transaction_date).getTime(),
  )
}

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  const index = list.findIndex((existing) => existing.id === item.id)
  if (index === -1) {
    return [item, ...list]
  }
  const next = [...list]
  next[index] = item
  return next
}

export function useBukuWangiData() {
  const [perfumes, setPerfumes] = useState<Perfume[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [defaultPrices, setDefaultPrices] = useState<Record<string, number>>(() =>
    loadDefaultPrices(),
  )
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)
  const [error, setError] = useState<string | null>(null)
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>(
    isSupabaseConfigured ? 'connecting' : 'unconfigured',
  )

  useEffect(() => {
    const handleStorage = () => {
      setDefaultPrices(loadDefaultPrices())
    }
    window.addEventListener('storage', handleStorage)
    return () => window.removeEventListener('storage', handleStorage)
  }, [])

  const fetchAll = useCallback(async (silent = false) => {
    if (!supabase) {
      setLoading(false)
      return
    }
    if (!silent) {
      setLoading(true)
    }
    setError(null)

    try {
      const [perfumesRes, transactionsRes] = await Promise.all([
        supabase
          .from('perfumes')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('transactions')
          .select('*')
          .order('transaction_date', { ascending: false }),
      ])

      if (perfumesRes.error) {
        throw new Error(`Gagal memuat data parfum: ${perfumesRes.error.message}`)
      }
      if (transactionsRes.error) {
        throw new Error(
          `Gagal memuat riwayat transaksi: ${transactionsRes.error.message}`,
        )
      }

      setPerfumes(
        sortPerfumes(
          (perfumesRes.data ?? []).map((row) =>
            normalizePerfume(row as Record<string, unknown>),
          ),
        ),
      )
      setTransactions(
        sortTransactions(
          (transactionsRes.data ?? []).map((row) =>
            normalizeTransaction(row as Record<string, unknown>),
          ),
        ),
      )
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat memuat data dari Supabase.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!supabase) {
      setRealtimeStatus('unconfigured')
      setLoading(false)
      return
    }

    void fetchAll(false)

    setRealtimeStatus('connecting')
    const channel = supabase
      .channel('realtime-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'perfumes' },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const incoming = normalizePerfume(
              payload.new as Record<string, unknown>,
            )
            setPerfumes((prev) => sortPerfumes(upsertById(prev, incoming)))
          } else if (payload.eventType === 'DELETE') {
            const deletedId = String(
              (payload.old as Record<string, unknown>)?.id ?? '',
            )
            if (deletedId) {
              setPerfumes((prev) => prev.filter((item) => item.id !== deletedId))
            }
          }
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'transactions' },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            const incoming = normalizeTransaction(
              payload.new as Record<string, unknown>,
            )
            setTransactions((prev) =>
              sortTransactions(upsertById(prev, incoming)),
            )
          } else if (payload.eventType === 'DELETE') {
            const deletedId = String(
              (payload.old as Record<string, unknown>)?.id ?? '',
            )
            if (deletedId) {
              setTransactions((prev) =>
                prev.filter((item) => item.id !== deletedId),
              )
            }
          }
        },
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('live')
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeStatus('reconnecting')
        } else if (status === 'CLOSED') {
          setRealtimeStatus('disconnected')
        }
      })

    const handleVisibilityOrOnline = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        void fetchAll(true)
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityOrOnline)
    window.addEventListener('online', handleVisibilityOrOnline)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrOnline)
      window.removeEventListener('online', handleVisibilityOrOnline)
      void supabase?.removeChannel(channel)
    }
  }, [fetchAll])

  const addPerfume = useCallback(async (input: AddPerfumeInput) => {
    if (!supabase) {
      throw new Error('Supabase belum dikonfigurasi.')
    }

    const cleanName = input.name.trim()
    if (!cleanName) {
      throw new Error('Nama parfum wajib diisi.')
    }
    if (input.costPerBottle < 0 || !Number.isFinite(input.costPerBottle)) {
      throw new Error('Modal per botol tidak valid.')
    }
    if (input.initialStock < 1 || !Number.isInteger(input.initialStock)) {
      throw new Error('Stok awal minimal 1 botol.')
    }

    let photoUrl: string | null = null
    if (input.photoFile) {
      const compressed = await compressImageForUpload(input.photoFile)
      photoUrl = await uploadPerfumePhoto(compressed.blob, compressed.extension)
    }

    const { data: createdPerfumeRow, error: perfumeError } = await supabase
      .from('perfumes')
      .insert({
        name: cleanName,
        cost_per_bottle: input.costPerBottle,
        initial_stock: input.initialStock,
        current_stock: input.initialStock,
        photo_url: photoUrl,
      })
      .select()
      .single()

    if (perfumeError || !createdPerfumeRow) {
      throw new Error(
        perfumeError?.message ?? 'Gagal menyimpan data parfum baru.',
      )
    }

    const createdPerfume = normalizePerfume(
      createdPerfumeRow as Record<string, unknown>,
    )
    setPerfumes((prev) => sortPerfumes(upsertById(prev, createdPerfume)))

    if (
      input.defaultSellingPrice !== undefined &&
      input.defaultSellingPrice !== null &&
      input.defaultSellingPrice > 0
    ) {
      setDefaultPrices(
        setDefaultPriceInStorage(createdPerfume.id, input.defaultSellingPrice),
      )
    }

    const totalModal = input.initialStock * input.costPerBottle
    const { data: createdTxRow, error: txError } = await supabase
      .from('transactions')
      .insert({
        type: 'expense',
        perfume_id: createdPerfume.id,
        quantity: input.initialStock,
        amount: totalModal,
        cost_basis: 0,
        note: `Modal awal — ${cleanName}`,
      })
      .select()
      .single()

    if (txError) {
      throw new Error(
        `Parfum tersimpan, tetapi gagal mencatat transaksi modal: ${txError.message}`,
      )
    }

    if (createdTxRow) {
      const createdTx = normalizeTransaction(
        createdTxRow as Record<string, unknown>,
      )
      setTransactions((prev) => sortTransactions(upsertById(prev, createdTx)))
    }
  }, [])

  const updatePerfume = useCallback(async (input: UpdatePerfumeInput) => {
    if (!supabase) {
      throw new Error('Supabase belum dikonfigurasi.')
    }

    const cleanName = input.name.trim()
    if (!cleanName) {
      throw new Error('Nama parfum wajib diisi.')
    }
    if (input.costPerBottle < 0 || !Number.isFinite(input.costPerBottle)) {
      throw new Error('Modal per botol tidak valid.')
    }
    if (input.currentStock < 0 || !Number.isInteger(input.currentStock)) {
      throw new Error('Jumlah stok tidak boleh negatif.')
    }

    let nextPhotoUrl = input.perfume.photo_url
    if (input.photoFile) {
      const compressed = await compressImageForUpload(input.photoFile)
      nextPhotoUrl = await uploadPerfumePhoto(
        compressed.blob,
        compressed.extension,
      )
    } else if (input.removePhoto) {
      nextPhotoUrl = null
    }

    const { data: updatedPerfumeRow, error: updateError } = await supabase
      .from('perfumes')
      .update({
        name: cleanName,
        cost_per_bottle: input.costPerBottle,
        current_stock: input.currentStock,
        photo_url: nextPhotoUrl,
      })
      .eq('id', input.perfume.id)
      .select()
      .single()

    if (updateError || !updatedPerfumeRow) {
      throw new Error(
        updateError?.message ?? 'Gagal memperbarui data parfum.',
      )
    }

    const updatedPerfume = normalizePerfume(
      updatedPerfumeRow as Record<string, unknown>,
    )
    setPerfumes((prev) => sortPerfumes(upsertById(prev, updatedPerfume)))
    setDefaultPrices(
      setDefaultPriceInStorage(updatedPerfume.id, input.defaultSellingPrice),
    )
  }, [])

  const recordSale = useCallback(async (input: RecordSaleInput) => {
    if (!supabase) {
      throw new Error('Supabase belum dikonfigurasi.')
    }

    const { perfume, quantity, totalAmount, note } = input
    if (quantity < 1 || !Number.isInteger(quantity)) {
      throw new Error('Jumlah botol terjual minimal 1.')
    }
    if (quantity > perfume.current_stock) {
      throw new Error(
        `Stok tidak mencukupi. Sisa stok ${perfume.name} saat ini ${perfume.current_stock} botol.`,
      )
    }
    if (totalAmount <= 0 || !Number.isFinite(totalAmount)) {
      throw new Error('Harga jual harus lebih dari Rp0.')
    }

    const nextStock = perfume.current_stock - quantity
    const costBasis = quantity * perfume.cost_per_bottle

    const { data: updatedPerfumeRow, error: updateError } = await supabase
      .from('perfumes')
      .update({ current_stock: nextStock })
      .eq('id', perfume.id)
      .select()
      .single()

    if (updateError || !updatedPerfumeRow) {
      throw new Error(
        updateError?.message ?? 'Gagal memperbarui stok parfum.',
      )
    }

    const updatedPerfume = normalizePerfume(
      updatedPerfumeRow as Record<string, unknown>,
    )
    setPerfumes((prev) => sortPerfumes(upsertById(prev, updatedPerfume)))

    const trimmedNote = note?.trim()
    const finalNote = trimmedNote
      ? `${perfume.name} — ${trimmedNote}`
      : `Penjualan ${perfume.name}`

    const { data: createdTxRow, error: txError } = await supabase
      .from('transactions')
      .insert({
        type: 'income',
        perfume_id: perfume.id,
        quantity,
        amount: totalAmount,
        cost_basis: costBasis,
        note: finalNote,
      })
      .select()
      .single()

    if (txError) {
      throw new Error(
        `Stok berhasil dikurangi, tetapi gagal mencatat pemasukan: ${txError.message}`,
      )
    }

    if (createdTxRow) {
      const createdTx = normalizeTransaction(
        createdTxRow as Record<string, unknown>,
      )
      setTransactions((prev) => sortTransactions(upsertById(prev, createdTx)))
    }
  }, [])

  const recordRestock = useCallback(async (input: RecordRestockInput) => {
    if (!supabase) {
      throw new Error('Supabase belum dikonfigurasi.')
    }

    const { perfume, quantity, costPerBottle, note } = input
    if (quantity < 1 || !Number.isInteger(quantity)) {
      throw new Error('Jumlah botol restock minimal 1.')
    }
    if (costPerBottle < 0 || !Number.isFinite(costPerBottle)) {
      throw new Error('Modal per botol tidak valid.')
    }

    const nextStock = perfume.current_stock + quantity
    const totalModal = quantity * costPerBottle

    // Perbarui HPP rata-rata tertimbang apabila modal per botol restock berbeda
    const nextCostPerBottle =
      costPerBottle === perfume.cost_per_bottle
        ? perfume.cost_per_bottle
        : nextStock > 0
          ? Math.round(
              (perfume.current_stock * perfume.cost_per_bottle + totalModal) /
                nextStock,
            )
          : costPerBottle

    const { data: updatedPerfumeRow, error: updateError } = await supabase
      .from('perfumes')
      .update({
        current_stock: nextStock,
        cost_per_bottle: nextCostPerBottle,
      })
      .eq('id', perfume.id)
      .select()
      .single()

    if (updateError || !updatedPerfumeRow) {
      throw new Error(
        updateError?.message ?? 'Gagal menambah stok parfum.',
      )
    }

    const updatedPerfume = normalizePerfume(
      updatedPerfumeRow as Record<string, unknown>,
    )
    setPerfumes((prev) => sortPerfumes(upsertById(prev, updatedPerfume)))

    const trimmedNote = note?.trim()
    const finalNote = trimmedNote
      ? `Restock ${perfume.name} — ${trimmedNote}`
      : `Restock ${perfume.name}`

    const { data: createdTxRow, error: txError } = await supabase
      .from('transactions')
      .insert({
        type: 'expense',
        perfume_id: perfume.id,
        quantity,
        amount: totalModal,
        cost_basis: 0,
        note: finalNote,
      })
      .select()
      .single()

    if (txError) {
      throw new Error(
        `Stok berhasil ditambah, tetapi gagal mencatat pengeluaran modal: ${txError.message}`,
      )
    }

    if (createdTxRow) {
      const createdTx = normalizeTransaction(
        createdTxRow as Record<string, unknown>,
      )
      setTransactions((prev) => sortTransactions(upsertById(prev, createdTx)))
    }
  }, [])

  const recordExpense = useCallback(async (input: RecordExpenseInput) => {
    if (!supabase) {
      throw new Error('Supabase belum dikonfigurasi.')
    }

    const cleanNote = input.note.trim()
    if (!cleanNote) {
      throw new Error('Catatan keperluan pengeluaran wajib diisi.')
    }
    if (input.amount <= 0 || !Number.isFinite(input.amount)) {
      throw new Error('Nominal pengeluaran harus lebih dari Rp0.')
    }

    const { data: createdTxRow, error: txError } = await supabase
      .from('transactions')
      .insert({
        type: 'expense',
        perfume_id: null,
        quantity: 0,
        amount: input.amount,
        cost_basis: 0,
        note: cleanNote,
      })
      .select()
      .single()

    if (txError || !createdTxRow) {
      throw new Error(
        txError?.message ?? 'Gagal menyimpan catatan pengeluaran.',
      )
    }

    const createdTx = normalizeTransaction(
      createdTxRow as Record<string, unknown>,
    )
    setTransactions((prev) => sortTransactions(upsertById(prev, createdTx)))
  }, [])

  const deletePerfume = useCallback(async (perfume: Perfume) => {
    if (!supabase) {
      throw new Error('Supabase belum dikonfigurasi.')
    }

    const { error: deleteError } = await supabase
      .from('perfumes')
      .delete()
      .eq('id', perfume.id)

    if (deleteError) {
      throw new Error(
        deleteError.message ?? 'Gagal menghapus parfum dari database.',
      )
    }

    setPerfumes((prev) => prev.filter((item) => item.id !== perfume.id))
    setDefaultPrices(removeDefaultPriceFromStorage(perfume.id))
  }, [])

  const updateTransaction = useCallback(
    async (input: UpdateTransactionInput) => {
      if (!supabase) {
        throw new Error('Supabase belum dikonfigurasi.')
      }

      const {
        transaction,
        amount,
        quantity,
        note,
        transactionDateIso,
        adjustStock,
      } = input

      if (amount <= 0 || !Number.isFinite(amount)) {
        throw new Error('Nominal transaksi harus lebih dari Rp0.')
      }
      const cleanNote = note.trim()
      if (!cleanNote) {
        throw new Error('Catatan transaksi wajib diisi.')
      }

      const category = getTransactionCategory(transaction)
      const isOperational = category === 'Pengeluaran'
      const nextQuantity = isOperational ? 0 : quantity

      if (!isOperational && (nextQuantity < 1 || !Number.isInteger(nextQuantity))) {
        throw new Error('Jumlah botol minimal 1.')
      }

      const parsedDate = new Date(transactionDateIso)
      if (Number.isNaN(parsedDate.getTime())) {
        throw new Error('Tanggal transaksi tidak valid.')
      }

      const linkedPerfume = transaction.perfume_id
        ? (perfumes.find((p) => p.id === transaction.perfume_id) ?? null)
        : null

      const quantityDelta = nextQuantity - transaction.quantity

      // Hitung ulang cost_basis proporsional untuk transaksi penjualan apabila jumlah botol berubah
      let nextCostBasis = transaction.cost_basis
      if (transaction.type === 'income') {
        const unitCost =
          transaction.quantity > 0 && transaction.cost_basis > 0
            ? transaction.cost_basis / transaction.quantity
            : linkedPerfume
              ? linkedPerfume.cost_per_bottle
              : 0
        nextCostBasis = Math.round(unitCost * nextQuantity)
      }

      // Sesuaikan stok parfum terkait bila diminta dan jumlah berubah
      if (adjustStock && linkedPerfume && quantityDelta !== 0) {
        let nextStock = linkedPerfume.current_stock
        if (category === 'Penjualan') {
          // Penjualan bertambah -> stok berkurang; penjualan berkurang -> stok bertambah
          nextStock = linkedPerfume.current_stock - quantityDelta
          if (nextStock < 0) {
            throw new Error(
              `Stok ${linkedPerfume.name} tidak mencukupi (tersisa ${linkedPerfume.current_stock} botol).`,
            )
          }
        } else if (category === 'Modal') {
          nextStock = Math.max(0, linkedPerfume.current_stock + quantityDelta)
        }

        const { data: updatedPerfumeRow, error: stockErr } = await supabase
          .from('perfumes')
          .update({ current_stock: nextStock })
          .eq('id', linkedPerfume.id)
          .select()
          .single()

        if (stockErr || !updatedPerfumeRow) {
          throw new Error(
            stockErr?.message ?? 'Gagal memperbarui stok parfum terkait.',
          )
        }

        const updatedPerfume = normalizePerfume(
          updatedPerfumeRow as Record<string, unknown>,
        )
        setPerfumes((prev) => sortPerfumes(upsertById(prev, updatedPerfume)))
      }

      const { data: updatedTxRow, error: txError } = await supabase
        .from('transactions')
        .update({
          amount,
          quantity: nextQuantity,
          cost_basis: nextCostBasis,
          note: cleanNote,
          transaction_date: parsedDate.toISOString(),
        })
        .eq('id', transaction.id)
        .select()
        .single()

      if (txError || !updatedTxRow) {
        throw new Error(
          txError?.message ?? 'Gagal memperbarui data transaksi.',
        )
      }

      const updatedTx = normalizeTransaction(
        updatedTxRow as Record<string, unknown>,
      )
      setTransactions((prev) => sortTransactions(upsertById(prev, updatedTx)))
    },
    [perfumes],
  )

  const deleteTransaction = useCallback(
    async (input: DeleteTransactionInput) => {
      if (!supabase) {
        throw new Error('Supabase belum dikonfigurasi.')
      }

      const { transaction, adjustStock } = input
      const category = getTransactionCategory(transaction)
      const linkedPerfume = transaction.perfume_id
        ? (perfumes.find((p) => p.id === transaction.perfume_id) ?? null)
        : null

      const { error: deleteError } = await supabase
        .from('transactions')
        .delete()
        .eq('id', transaction.id)

      if (deleteError) {
        throw new Error(
          deleteError.message ?? 'Gagal menghapus transaksi dari database.',
        )
      }

      setTransactions((prev) =>
        prev.filter((item) => item.id !== transaction.id),
      )

      if (adjustStock && linkedPerfume && transaction.quantity > 0) {
        let nextStock = linkedPerfume.current_stock
        if (category === 'Penjualan') {
          nextStock = linkedPerfume.current_stock + transaction.quantity
        } else if (category === 'Modal') {
          nextStock = Math.max(
            0,
            linkedPerfume.current_stock - transaction.quantity,
          )
        }

        if (nextStock !== linkedPerfume.current_stock) {
          const { data: updatedPerfumeRow, error: stockErr } = await supabase
            .from('perfumes')
            .update({ current_stock: nextStock })
            .eq('id', linkedPerfume.id)
            .select()
            .single()

          if (stockErr) {
            throw new Error(
              `Transaksi terhapus, tetapi gagal menyesuaikan stok parfum: ${stockErr.message}`,
            )
          }

          if (updatedPerfumeRow) {
            const updatedPerfume = normalizePerfume(
              updatedPerfumeRow as Record<string, unknown>,
            )
            setPerfumes((prev) =>
              sortPerfumes(upsertById(prev, updatedPerfume)),
            )
          }
        }
      }
    },
    [perfumes],
  )

  return {
    perfumes,
    transactions,
    defaultPrices,
    loading,
    error,
    realtimeStatus,
    refetch: () => fetchAll(false),
    addPerfume,
    updatePerfume,
    recordSale,
    recordRestock,
    recordExpense,
    deletePerfume,
    updateTransaction,
    deleteTransaction,
  }
}
