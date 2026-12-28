"use client";

import { RotateCcw, Search, X } from "lucide-react";
import type { BoardMemberWithProfile } from "@/lib/queries/board";
import {
  DEFAULT_CARD_FILTER,
  hasActiveCardFilter,
  type CardFilterState,
  type DueFilter,
} from "@/lib/utils/card-filters";
import type { Label } from "@/types/database";

interface BoardFilterBarProps {
  filter: CardFilterState;
  labels: Label[];
  members: BoardMemberWithProfile[];
  onChange: (next: CardFilterState) => void;
}

export function BoardFilterBar({
  filter,
  labels,
  members,
  onChange,
}: BoardFilterBarProps) {
  const isFiltered = hasActiveCardFilter(filter);

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-white/10 bg-black/15 px-4 py-2 text-white backdrop-blur-sm sm:px-6">
      <div className="relative min-w-[180px] flex-1 sm:max-w-xs">
        <Search className="pointer-events-none absolute top-2 left-2.5 h-3.5 w-3.5 text-white/60" />
        <input
          id="board-search-input"
          type="search"
          placeholder="Cari kartu... (tekan /)"
          value={filter.query}
          onChange={(e) => onChange({ ...filter, query: e.target.value })}
          className="w-full rounded-lg border border-white/15 bg-white/10 py-1.5 pr-7 pl-8 text-xs text-white transition outline-none placeholder:text-white/60 focus:border-white/40 focus:bg-white/15"
        />
        {filter.query && (
          <button
            type="button"
            onClick={() => onChange({ ...filter, query: "" })}
            className="absolute top-1.5 right-2 rounded p-0.5 text-white/70 hover:text-white"
            aria-label="Hapus pencarian"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <select
        value={filter.labelId}
        onChange={(e) => onChange({ ...filter, labelId: e.target.value })}
        aria-label="Filter label"
        className="rounded-lg border border-white/15 bg-zinc-900/70 px-2.5 py-1.5 text-xs text-white outline-none focus:border-white/40"
      >
        <option value="all">Semua Label</option>
        {labels.map((label) => (
          <option key={label.id} value={label.id}>
            {label.name}
          </option>
        ))}
      </select>

      <select
        value={filter.assigneeId}
        onChange={(e) => onChange({ ...filter, assigneeId: e.target.value })}
        aria-label="Filter anggota"
        className="rounded-lg border border-white/15 bg-zinc-900/70 px-2.5 py-1.5 text-xs text-white outline-none focus:border-white/40"
      >
        <option value="all">Semua Anggota</option>
        <option value="unassigned">Belum Ditugaskan</option>
        {members.map((m) => (
          <option key={m.user_id} value={m.user_id}>
            {m.profile.full_name || m.profile.email}
          </option>
        ))}
      </select>

      <select
        value={filter.dueFilter}
        onChange={(e) =>
          onChange({ ...filter, dueFilter: e.target.value as DueFilter })
        }
        aria-label="Filter jatuh tempo"
        className="rounded-lg border border-white/15 bg-zinc-900/70 px-2.5 py-1.5 text-xs text-white outline-none focus:border-white/40"
      >
        <option value="all">Semua Jatuh Tempo</option>
        <option value="overdue">Terlambat</option>
        <option value="today">Hari Ini</option>
        <option value="upcoming">Mendatang</option>
        <option value="no_due">Tanpa Tenggat</option>
      </select>

      {isFiltered && (
        <button
          type="button"
          onClick={() => onChange(DEFAULT_CARD_FILTER)}
          className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/25"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      )}
    </div>
  );
}
