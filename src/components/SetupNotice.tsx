import { Database } from 'lucide-react'

export function SetupNotice() {
  return (
    <div className="rounded-xl border border-[#E5E5E0] bg-[#FFFFFF] p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#E5E5E0] bg-[#FAF9F6] text-[#18181B]">
          <Database className="h-5 w-5" />
        </div>
        <div className="space-y-2">
          <h2 className="text-base font-semibold tracking-tight text-[#18181B]">
            Hubungkan Supabase untuk Mulai Menggunakan BukuWangi
          </h2>
          <p className="text-sm leading-relaxed text-[#71717A]">
            BukuWangi tidak menggunakan data dummy. Semua stok parfum, foto, dan
            riwayat kas tersimpan langsung di Supabase agar tersinkronisasi
            otomatis lintas perangkat.
          </p>
          <ol className="list-decimal space-y-1.5 pl-4 pt-1 text-sm text-[#18181B]">
            <li>
              Salin file <code className="rounded bg-[#FAF9F6] px-1.5 py-0.5 text-xs border border-[#E5E5E0]">.env.example</code> menjadi{' '}
              <code className="rounded bg-[#FAF9F6] px-1.5 py-0.5 text-xs border border-[#E5E5E0]">.env</code> dan isi{' '}
              <code className="rounded bg-[#FAF9F6] px-1.5 py-0.5 text-xs border border-[#E5E5E0]">VITE_SUPABASE_URL</code> serta{' '}
              <code className="rounded bg-[#FAF9F6] px-1.5 py-0.5 text-xs border border-[#E5E5E0]">VITE_SUPABASE_ANON_KEY</code>.
            </li>
            <li>
              Jalankan seluruh isi file{' '}
              <code className="rounded bg-[#FAF9F6] px-1.5 py-0.5 text-xs border border-[#E5E5E0]">supabase_schema.sql</code> di Supabase SQL Editor.
            </li>
            <li>
              Muat ulang halaman atau jalankan ulang dev server Vite.
            </li>
          </ol>
        </div>
      </div>
    </div>
  )
}
