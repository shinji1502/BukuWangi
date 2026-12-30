export interface Perfume {
  id: string
  name: string
  cost_per_bottle: number
  initial_stock: number
  current_stock: number
  photo_url: string | null
  created_at: string
}

export type TransactionType = 'income' | 'expense'

export interface Transaction {
  id: string
  type: TransactionType
  perfume_id: string | null
  quantity: number
  amount: number
  cost_basis: number
  note: string | null
  transaction_date: string
}

export type RealtimeStatus = 'connecting' | 'live' | 'reconnecting' | 'disconnected' | 'unconfigured'

export type ActiveTab = 'dashboard' | 'stock' | 'cashflow'
