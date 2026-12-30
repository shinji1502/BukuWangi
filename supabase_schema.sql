-- =============================================================================
-- BukuWangi — Skema Database, Storage, RLS, & Realtime untuk Supabase
-- Jalankan seluruh skrip ini di Supabase Dashboard -> SQL Editor
-- =============================================================================

-- 1. Tabel perfumes (Varian & Stok Parfum)
CREATE TABLE IF NOT EXISTS public.perfumes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  cost_per_bottle numeric NOT NULL CHECK (cost_per_bottle >= 0),
  initial_stock integer NOT NULL CHECK (initial_stock >= 0),
  current_stock integer NOT NULL CHECK (current_stock >= 0),
  photo_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Tabel transactions (Pemasukan Penjualan, Modal Stok, & Pengeluaran Operasional)
CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  perfume_id uuid REFERENCES public.perfumes(id) ON DELETE SET NULL,
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  amount numeric NOT NULL CHECK (amount >= 0),
  cost_basis numeric NOT NULL DEFAULT 0 CHECK (cost_basis >= 0),
  note text,
  transaction_date timestamptz NOT NULL DEFAULT now()
);

-- Indeks untuk performa query & pengurutan
CREATE INDEX IF NOT EXISTS idx_perfumes_created_at
  ON public.perfumes (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_date
  ON public.transactions (transaction_date DESC);

CREATE INDEX IF NOT EXISTS idx_transactions_perfume_id
  ON public.transactions (perfume_id);

-- 3. Row Level Security (RLS) — Terbuka untuk anon (penggunaan internal multi-HP)
ALTER TABLE public.perfumes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon select perfumes" ON public.perfumes;
DROP POLICY IF EXISTS "Allow anon insert perfumes" ON public.perfumes;
DROP POLICY IF EXISTS "Allow anon update perfumes" ON public.perfumes;
DROP POLICY IF EXISTS "Allow anon delete perfumes" ON public.perfumes;

CREATE POLICY "Allow anon select perfumes"
  ON public.perfumes FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow anon insert perfumes"
  ON public.perfumes FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow anon update perfumes"
  ON public.perfumes FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow anon delete perfumes"
  ON public.perfumes FOR DELETE
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow anon select transactions" ON public.transactions;
DROP POLICY IF EXISTS "Allow anon insert transactions" ON public.transactions;
DROP POLICY IF EXISTS "Allow anon update transactions" ON public.transactions;
DROP POLICY IF EXISTS "Allow anon delete transactions" ON public.transactions;

CREATE POLICY "Allow anon select transactions"
  ON public.transactions FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Allow anon insert transactions"
  ON public.transactions FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow anon update transactions"
  ON public.transactions FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow anon delete transactions"
  ON public.transactions FOR DELETE
  TO anon, authenticated
  USING (true);

-- 4. Supabase Storage Bucket untuk foto parfum (publik)
INSERT INTO storage.buckets (id, name, public)
VALUES ('perfume-photos', 'perfume-photos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DROP POLICY IF EXISTS "Allow anon select perfume-photos" ON storage.objects;
DROP POLICY IF EXISTS "Allow anon insert perfume-photos" ON storage.objects;

CREATE POLICY "Allow anon select perfume-photos"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'perfume-photos');

CREATE POLICY "Allow anon insert perfume-photos"
  ON storage.objects FOR INSERT
  TO anon, authenticated
  WITH CHECK (bucket_id = 'perfume-photos');

-- 5. Supabase Realtime — Sinkronisasi otomatis lintas perangkat
ALTER TABLE public.perfumes REPLICA IDENTITY FULL;
ALTER TABLE public.transactions REPLICA IDENTITY FULL;

ALTER PUBLICATION supabase_realtime ADD TABLE perfumes, transactions;
