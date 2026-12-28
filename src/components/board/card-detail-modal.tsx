"use client";

import { useEffect, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlignLeft,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Loader2,
  Plus,
  Tag,
  X,
} from "lucide-react";
import type { CardWithRelations } from "@/lib/queries/board";
import type { Label } from "@/types/database";

const LABEL_COLOR_PRESETS = [
  "#3b82f6",
  "#ef4444",
  "#10b981",
  "#f59e0b",
  "#a855f7",
  "#ec4899",
  "#06b6d4",
  "#64748b",
] as const;

interface CardDetailModalProps {
  card: CardWithRelations;
  listTitle: string;
  boardLabels: Label[];
  canEdit: boolean;
  onClose: () => void;
  onSaveDetails: (values: {
    id: string;
    title: string;
    description: string | null;
    dueDate: string | null;
    isCompleted: boolean;
  }) => Promise<{ ok: boolean; message: string }>;
  onToggleLabel: (cardId: string, labelId: string, attached: boolean) => void;
  onCreateLabel: (
    name: string,
    color: string
  ) => Promise<{ ok: boolean; message: string }>;
}

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export function CardDetailModal({
  card,
  listTitle,
  boardLabels,
  canEdit,
  onClose,
  onSaveDetails,
  onToggleLabel,
  onCreateLabel,
}: CardDetailModalProps) {
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description ?? "");
  const [dueDateInput, setDueDateInput] = useState(
    toDatetimeLocalValue(card.due_date)
  );
  const [isCompleted, setIsCompleted] = useState(card.is_completed);
  const [editingDescription, setEditingDescription] = useState(
    !card.description
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [creatingLabel, setCreatingLabel] = useState(false);
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState<string>(
    LABEL_COLOR_PRESETS[0]
  );

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const attachedLabelIds = new Set(card.labels.map((l) => l.id));

  async function persistDetails(overrides?: {
    title?: string;
    description?: string;
    dueDateInput?: string;
    isCompleted?: boolean;
  }) {
    const nextTitle = (overrides?.title ?? title).trim();
    if (!nextTitle) {
      setError("Judul kartu tidak boleh kosong.");
      return;
    }

    const nextDesc = overrides?.description ?? description;
    const nextDueStr = overrides?.dueDateInput ?? dueDateInput;
    const nextCompleted = overrides?.isCompleted ?? isCompleted;

    setSaving(true);
    setError(null);
    const result = await onSaveDetails({
      id: card.id,
      title: nextTitle,
      description: nextDesc.trim() ? nextDesc : null,
      dueDate: nextDueStr ? new Date(nextDueStr).toISOString() : null,
      isCompleted: nextCompleted,
    });
    setSaving(false);

    if (!result.ok) {
      setError(result.message);
    }
  }

  async function handleCreateLabelSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newLabelName.trim();
    if (!trimmed) return;
    const res = await onCreateLabel(trimmed, newLabelColor);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setNewLabelName("");
    setCreatingLabel(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-4 pt-10 backdrop-blur-xs sm:pt-16"
      role="dialog"
      aria-modal="true"
      aria-labelledby="card-detail-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            <button
              type="button"
              disabled={!canEdit || saving}
              onClick={() => {
                const next = !isCompleted;
                setIsCompleted(next);
                void persistDetails({ isCompleted: next });
              }}
              className="mt-1 shrink-0 text-zinc-400 transition hover:text-emerald-600 disabled:cursor-default dark:hover:text-emerald-400"
              aria-label={
                isCompleted ? "Tandai belum selesai" : "Tandai selesai"
              }
            >
              {isCompleted ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Circle className="h-5 w-5" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              {canEdit ? (
                <input
                  id="card-detail-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onBlur={() => {
                    if (title.trim() !== card.title) {
                      void persistDetails();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.currentTarget.blur();
                    }
                  }}
                  className="w-full rounded-lg border border-transparent bg-transparent px-1.5 py-0.5 text-lg font-semibold text-zinc-900 transition outline-none focus:border-zinc-300 focus:bg-zinc-50 dark:text-zinc-50 dark:focus:border-zinc-700 dark:focus:bg-zinc-950"
                />
              ) : (
                <h2
                  id="card-detail-title"
                  className="text-lg font-semibold text-zinc-900 dark:text-zinc-50"
                >
                  {card.title}
                </h2>
              )}
              <p className="mt-0.5 px-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                di list{" "}
                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                  {listTitle}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {saving && (
              <Loader2 className="h-4 w-4 animate-spin text-zinc-400" />
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Tutup detail kartu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          >
            {error}
          </div>
        )}

        <div className="mt-6 space-y-6">
          {/* Labels & Due Date */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                  <Tag className="h-3.5 w-3.5" />
                  Label
                </span>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => setCreatingLabel((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Label Baru
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {boardLabels.length === 0 ? (
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    Belum ada label di board ini.
                  </span>
                ) : (
                  boardLabels.map((label) => {
                    const isAttached = attachedLabelIds.has(label.id);
                    return (
                      <button
                        key={label.id}
                        type="button"
                        disabled={!canEdit}
                        onClick={() =>
                          onToggleLabel(card.id, label.id, !isAttached)
                        }
                        className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-white transition ${
                          isAttached
                            ? "ring-2 ring-zinc-900 ring-offset-1 dark:ring-zinc-100 dark:ring-offset-zinc-900"
                            : "opacity-55 hover:opacity-90"
                        } disabled:cursor-default`}
                        style={{ backgroundColor: label.color }}
                      >
                        {isAttached && <Check className="h-3 w-3" />}
                        {label.name}
                      </button>
                    );
                  })
                )}
              </div>

              {creatingLabel && canEdit && (
                <form
                  onSubmit={handleCreateLabelSubmit}
                  className="mt-3 space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950"
                >
                  <input
                    type="text"
                    placeholder="Nama label..."
                    value={newLabelName}
                    onChange={(e) => setNewLabelName(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {LABEL_COLOR_PRESETS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setNewLabelColor(color)}
                        className={`h-5 w-5 rounded-full transition ${
                          newLabelColor === color
                            ? "ring-2 ring-zinc-900 ring-offset-1 dark:ring-zinc-100"
                            : ""
                        }`}
                        style={{ backgroundColor: color }}
                        aria-label={`Pilih warna ${color}`}
                      />
                    ))}
                  </div>
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCreatingLabel(false)}
                      className="rounded-md px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-zinc-800"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="rounded-md bg-zinc-900 px-2.5 py-1 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                    >
                      Simpan Label
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div>
              <span className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                <Calendar className="h-3.5 w-3.5" />
                Tanggal Jatuh Tempo
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="datetime-local"
                  disabled={!canEdit}
                  value={dueDateInput}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setDueDateInput(nextVal);
                    void persistDetails({ dueDateInput: nextVal });
                  }}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs text-zinc-900 outline-none focus:border-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                {canEdit && dueDateInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setDueDateInput("");
                      void persistDetails({ dueDateInput: "" });
                    }}
                    className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    Hapus
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Markdown Description */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                <AlignLeft className="h-3.5 w-3.5" />
                Deskripsi (Markdown)
              </span>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => setEditingDescription((v) => !v)}
                  className="text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                >
                  {editingDescription ? "Pratinjau" : "Edit"}
                </button>
              )}
            </div>

            {editingDescription && canEdit ? (
              <div className="space-y-2.5">
                <textarea
                  rows={6}
                  placeholder="Tulis deskripsi dengan format Markdown (contoh: **tebal**, - daftar, `kode`)..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white p-3 font-mono text-xs leading-relaxed text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDescription(card.description ?? "");
                      setEditingDescription(false);
                    }}
                    className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={async () => {
                      await persistDetails();
                      setEditingDescription(false);
                    }}
                    className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900"
                  >
                    Simpan Deskripsi
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => {
                  if (canEdit) setEditingDescription(true);
                }}
                className={`min-h-[84px] rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 text-sm text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200 ${
                  canEdit ? "cursor-pointer hover:border-zinc-300" : ""
                }`}
              >
                {description.trim() ? (
                  <div className="space-y-2 [&_a]:text-blue-600 [&_a]:underline [&_code]:rounded [&_code]:bg-zinc-200/70 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-xs dark:[&_code]:bg-zinc-800 [&_h1]:text-base [&_h1]:font-semibold [&_h2]:text-sm [&_h2]:font-semibold [&_li]:ml-4 [&_li]:list-disc [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-zinc-900 [&_pre]:p-3 [&_pre]:text-xs [&_pre]:text-zinc-100">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {description}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400">
                    Belum ada deskripsi.{" "}
                    {canEdit ? "Klik untuk menambahkan..." : ""}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
