# Kanso Database Schema & ERD

Skema database Kanso dirancang ternormalisasi di atas PostgreSQL (Supabase) dengan Row Level Security (RLS) ketat, fractional indexing untuk urutan list/kartu, serta optimistic versioning untuk deteksi konflik.

## Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    profiles ||--o{ workspaces : "owns"
    profiles ||--o{ workspace_members : "joins"
    workspaces ||--o{ workspace_members : "has"
    workspaces ||--o{ boards : "contains"
    profiles ||--o{ boards : "creates"
    boards ||--o{ board_members : "has"
    profiles ||--o{ board_members : "joins"
    boards ||--o{ board_invitations : "has"
    profiles ||--o{ board_invitations : "invites"
    boards ||--o{ lists : "contains"
    lists ||--o{ cards : "contains"
    boards ||--o{ cards : "scopes"
    profiles ||--o{ cards : "creates"
    boards ||--o{ labels : "defines"
    cards ||--o{ card_labels : "tagged_with"
    labels ||--o{ card_labels : "applied_to"
    cards ||--o{ card_assignees : "assigned_to"
    profiles ||--o{ card_assignees : "works_on"
    cards ||--o{ checklists : "has"
    checklists ||--o{ checklist_items : "contains"
    cards ||--o{ comments : "has"
    profiles ||--o{ comments : "writes"
    boards ||--o{ activity_logs : "records"
    cards ||--o{ activity_logs : "tracks"
    profiles ||--o{ activity_logs : "performs"

    profiles {
        uuid id PK "FK -> auth.users.id"
        text email UK
        text full_name
        text avatar_url
        timestamptz created_at
        timestamptz updated_at
    }

    workspaces {
        uuid id PK
        text name
        text slug UK
        uuid owner_id FK
        timestamptz created_at
        timestamptz updated_at
    }

    workspace_members {
        uuid workspace_id PK,FK
        uuid user_id PK,FK
        workspace_role role "owner | member"
        timestamptz created_at
    }

    boards {
        uuid id PK
        uuid workspace_id FK
        text title
        text description
        board_background_type background_type "color | image"
        text background_value
        boolean is_archived
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    board_members {
        uuid board_id PK,FK
        uuid user_id PK,FK
        board_role role "owner | editor | viewer"
        timestamptz created_at
    }

    board_invitations {
        uuid id PK
        uuid board_id FK
        uuid invited_by FK
        text email "nullable for link invite"
        text token UK
        board_role role "editor | viewer"
        timestamptz expires_at
        timestamptz accepted_at
        timestamptz created_at
    }

    lists {
        uuid id PK
        uuid board_id FK
        text title
        text position "Fractional index (COLLATE C)"
        boolean is_archived
        integer version "Optimistic locking"
        timestamptz created_at
        timestamptz updated_at
    }

    cards {
        uuid id PK
        uuid list_id FK
        uuid board_id FK "Synced via trigger"
        text title
        text description "Markdown"
        text position "Fractional index (COLLATE C)"
        timestamptz due_date
        boolean is_completed
        boolean is_archived
        integer version "Optimistic locking"
        uuid created_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    labels {
        uuid id PK
        uuid board_id FK
        text name
        text color "Hex #RRGGBB"
        timestamptz created_at
    }

    card_labels {
        uuid card_id PK,FK
        uuid label_id PK,FK
    }

    card_assignees {
        uuid card_id PK,FK
        uuid user_id PK,FK
        timestamptz assigned_at
    }

    checklists {
        uuid id PK
        uuid card_id FK
        text title
        text position "Fractional index"
        timestamptz created_at
    }

    checklist_items {
        uuid id PK
        uuid checklist_id FK
        text title
        boolean is_completed
        text position "Fractional index"
        timestamptz created_at
        timestamptz updated_at
    }

    comments {
        uuid id PK
        uuid card_id FK
        uuid user_id FK
        text content
        timestamptz created_at
        timestamptz updated_at
    }

    activity_logs {
        uuid id PK
        uuid board_id FK
        uuid card_id FK "Nullable"
        uuid actor_id FK
        text action
        jsonb metadata
        timestamptz created_at
    }
```

## Catatan Desain Teknis

1. **Row Level Security (RLS) & Anti-Recursion**:
   - Semua tabel mengaktifkan RLS (`ENABLE ROW LEVEL SECURITY`).
   - Pengecekan keanggotaan dan peran (`is_board_member`, `has_board_role`, `is_workspace_member`, `is_workspace_owner`) dibungkus dalam fungsi `SECURITY DEFINER` dengan `SET search_path = public` agar tidak memicu rekursi tak terbatas saat mengevaluasi policy pada tabel `board_members` atau `workspace_members`.
   - Matriks peran board:
     - `owner`: akses penuh termasuk kelola anggota, undangan, dan hapus board.
     - `editor`: membaca dan mengubah list, kartu, label, checklist, serta komentar.
     - `viewer`: hanya membaca (`SELECT`) semua entitas di board tempat ia menjadi anggota.

2. **Fractional Indexing (`position TEXT`)**:
   - Kolom `position` pada `lists`, `cards`, `checklists`, dan `checklist_items` menggunakan string leksikografis dengan indeks `COLLATE "C"`.
   - Memindahkan kartu atau list hanya memperbarui 1 baris target tanpa menyentuh baris lain.

3. **Deteksi Konflik (`version INTEGER`)**:
   - `lists` dan `cards` memiliki kolom `version` untuk _optimistic concurrency control_. Ketika dua pengguna memindahkan kartu yang sama secara bersamaan, mutasi yang membawa `version` lama dapat dideteksi dan ditolak dengan aman sehingga UI melakukan rollback dan sinkronisasi ulang.
