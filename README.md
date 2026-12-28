# Kanso

Aplikasi manajemen proyek berbasis kanban dengan kolaborasi **real-time**, dibangun dengan **Next.js (App Router)**, **TypeScript (strict)**, **Tailwind CSS**, **Supabase**, **dnd-kit**, dan **TanStack Query**.

## Fitur Utama

1. **Autentikasi & Profil**: Login/registrasi via email & OAuth (Google/GitHub) dengan Supabase Auth dan halaman profil pengguna.
2. **Workspace & Board**: Buat, ubah, dan arsipkan board dengan pilihan latar belakang warna solid atau gambar.
3. **List & Kartu + Drag and Drop**: CRUD list dan kartu dengan **dnd-kit** (mendukung pointer, layar sentuh, dan keyboard) serta urutan permanen berbasis **fractional indexing**.
4. **Detail Kartu Lengkap**: Modal detail kartu berisi editor & pratinjau **Markdown** (`react-markdown` + `remark-gfm`), label warna, tanggal jatuh tempo, checklist dengan progress bar, penugasan anggota, dan komentar.
5. **Anggota, Peran & Undangan**: Manajemen peran (`owner`, `editor`, `viewer`) dan undangan via email maupun link token (`/invite/[token]`).
6. **Kolaborasi Real-time**: Sinkronisasi perubahan board seketika lewat **Supabase Realtime Postgres Changes** serta indikator anggota yang sedang online melalui **Supabase Presence**.
7. **Pencarian, Filter & Log Aktivitas**: Filter kartu berdasarkan kata kunci, label, anggota, dan jatuh tempo, serta riwayat aktivitas per board dan per kartu.
8. **Pintasan Keyboard & Undo**: Pintasan (`N` kartu baru, `/` cari, `Ctrl+Z` undo, `?` bantuan) dan undo stack untuk tindakan terakhir.
9. **Dark Mode & Aksesibilitas**: Toggle tema (`System` / `Light` / `Dark`), skip-link, pengumuman screen reader pada drag and drop, dan tata letak responsif.

---

## Tech Stack

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript (`strict`, `noUncheckedIndexedAccess`)
- **Styling**: Tailwind CSS v4
- **Backend & Database**: Supabase (PostgreSQL, Auth, Realtime, Row Level Security)
- **State & Forms**: TanStack Query, React Hook Form + Zod (validasi client & server)
- **Drag and Drop**: `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities`
- **Testing**: Vitest + Testing Library (unit), Playwright (E2E)

---

## Skema Database & ERD

Seluruh migrasi SQL berada di `supabase/migrations/`:

- `20261228000001_initial_schema.sql`: 15 tabel ternormalisasi, indeks `COLLATE "C"`, dan trigger otomatis.
- `20261228000002_rls_policies.sql`: `ENABLE ROW LEVEL SECURITY` di semua tabel, fungsi helper `SECURITY DEFINER` anti-rekursi, kebijakan peran, dan publikasi `supabase_realtime`.
- `20261228000003_accept_invitation_rpc.sql`: RPC `accept_board_invitation` untuk menerima undangan email/link secara aman.

```mermaid
erDiagram
    profiles ||--o{ workspaces : "owns"
    profiles ||--o{ workspace_members : "joins"
    workspaces ||--o{ workspace_members : "has"
    workspaces ||--o{ boards : "contains"
    boards ||--o{ board_members : "has"
    profiles ||--o{ board_members : "joins"
    boards ||--o{ board_invitations : "has"
    boards ||--o{ lists : "contains"
    lists ||--o{ cards : "contains"
    boards ||--o{ cards : "scopes"
    boards ||--o{ labels : "defines"
    cards ||--o{ card_labels : "tagged_with"
    labels ||--o{ card_labels : "applied_to"
    cards ||--o{ card_assignees : "assigned_to"
    profiles ||--o{ card_assignees : "works_on"
    cards ||--o{ checklists : "has"
    checklists ||--o{ checklist_items : "contains"
    cards ||--o{ comments : "has"
    boards ||--o{ activity_logs : "records"
    cards ||--o{ activity_logs : "tracks"
```

Lihat detail kolom lengkap di [docs/ERD.md](./docs/ERD.md).

### Matriks Row Level Security (RLS)

| Peran Board | Baca Board, List, Kartu | Tambah / Ubah / Pindah Kartu & List | Kelola Anggota & Undangan | Hapus Board |
| ----------- | :---------------------: | :---------------------------------: | :-----------------------: | :---------: |
| `owner`     |           Ya            |                 Ya                  |            Ya             |     Ya      |
| `editor`    |           Ya            |                 Ya                  |           Tidak           |    Tidak    |
| `viewer`    |           Ya            |                Tidak                |           Tidak           |    Tidak    |

---

## Arsitektur Teknis Utama

### 1. Fractional Indexing (`src/lib/utils/fractional-index.ts`)

Daripada menyimpan urutan sebagai bilangan bulat (`1, 2, 3, ...`) yang memaksa pembaruan banyak baris setiap kali kartu dipindahkan, Kanso menggunakan **fractional indexing** berbasis string base-62 (`0-9A-Za-z`) pada kolom `position TEXT` dengan indeks PostgreSQL `COLLATE "C"`.

- Saat kartu dipindahkan di antara posisi `a` dan `b`, fungsi `generateKeyBetween(a, b)` menghasilkan string baru tepat di tengah secara leksikografis (`a < key < b`).
- Hanya **1 baris** di database yang diperbarui (`O(1)` write), mengurangi beban tulis serta meminimalkan konflik saat kolaborasi real-time.
- Di sisi client, `comparePositions(a, b)` menggunakan perbandingan code-point ASCII deterministik (bukan `localeCompare`) agar urutan selalu identik dengan `COLLATE "C"` PostgreSQL.

### 2. Optimistic Updates, Rollback & Penanganan Konflik (`version`)

- **Optimistic Update**: Mutasi CRUD dan drag and drop memperbarui cache TanStack Query seketika (`onMutate`) dengan menyimpan snapshot state sebelumnya. Jika server menolak atau terjadi error jaringan, `onError` mengembalikan cache ke snapshot semula.
- **Optimistic Concurrency Control (`version`)**: Tabel `lists` dan `cards` memiliki kolom `version INTEGER`. Saat dua pengguna memindahkan kartu yang sama secara bersamaan:
  1. Keduanya mengirim `expectedVersion` yang sama ke `moveCardAction`.
  2. Server menjalankan `UPDATE ... WHERE id = $1 AND version = $2` dan menaikkan `version` menjadi `expectedVersion + 1`.
  3. Pengguna pertama berhasil; pengguna kedua mendapat hasil kosong karena `version` di database sudah berubah.
  4. Server mengembalikan `{ ok: false, conflict: true }`, sehingga client pengguna kedua otomatis melakukan rollback dan `invalidateQueries` untuk menyinkronkan posisi terbaru dari server.

---

## Setup Lokal

### 1. Prasyarat

- Node.js 22+ & npm
- Proyek Supabase (Cloud atau lokal via Supabase CLI)

### 2. Konfigurasi Environment

Salin `.env.example` menjadi `.env.local` dan isi kredensial Supabase Anda:

```bash
cp .env.example .env.local
```

Isi variabel berikut di `.env.local`:

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

### 3. Jalankan Migrasi & Seed Data

Jalankan file migrasi SQL secara berurutan di **Supabase SQL Editor** (atau melalui `supabase db reset` jika memakai Supabase CLI):

1. `supabase/migrations/20261228000001_initial_schema.sql`
2. `supabase/migrations/20261228000002_rls_policies.sql`
3. `supabase/migrations/20261228000003_accept_invitation_rpc.sql`
4. _(Opsional untuk demo)_ `supabase/seed.sql`

### 4. Instalasi & Menjalankan Aplikasi

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000).

### 5. Perintah Pengujian & Kualitas Kode

```bash
npm run lint          # ESLint
npm run typecheck     # TypeScript strict check
npm run format:check  # Prettier check
npm test              # Unit test (Vitest)
npm run test:e2e      # E2E test (Playwright)
npm run build         # Production build
```

---

## Panduan Deploy ke Vercel

1. Push repositori ke GitHub.
2. Impor proyek di [Vercel](https://vercel.com/new).
3. Tambahkan Environment Variables (`NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) di pengaturan proyek Vercel.
4. Pada dashboard Supabase (`Authentication -> URL Configuration`), tambahkan domain produksi Vercel ke **Site URL** dan **Redirect URLs** (`https://domain-anda.vercel.app/auth/callback`).
5. Deploy.
