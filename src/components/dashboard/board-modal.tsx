"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Image as ImageIcon, Loader2, Palette, X } from "lucide-react";
import {
  BOARD_COLOR_PRESETS,
  BOARD_IMAGE_PRESETS,
} from "@/lib/constants/board-backgrounds";
import {
  createBoardSchema,
  type CreateBoardInput,
} from "@/lib/validations/workspace";
import type { BoardBackgroundType } from "@/types/database";

interface BoardModalProps {
  open: boolean;
  mode: "create" | "edit";
  workspaceId: string;
  initialValues?: {
    title: string;
    description: string;
    backgroundType: BoardBackgroundType;
    backgroundValue: string;
  };
  onClose: () => void;
  onSubmit: (
    values: CreateBoardInput
  ) => Promise<{ ok: boolean; message: string }>;
}

export function BoardModal({
  open,
  mode,
  workspaceId,
  initialValues,
  onClose,
  onSubmit,
}: BoardModalProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreateBoardInput>({
    resolver: zodResolver(createBoardSchema),
    defaultValues: {
      workspaceId,
      title: initialValues?.title ?? "",
      description: initialValues?.description ?? "",
      backgroundType: initialValues?.backgroundType ?? "color",
      backgroundValue:
        initialValues?.backgroundValue ?? BOARD_COLOR_PRESETS[0].value,
    },
  });

  if (!open) return null;

  const bgType = watch("backgroundType");
  const bgValue = watch("backgroundValue");
  const titlePreview = watch("title");

  function handleSelectType(type: BoardBackgroundType) {
    setValue("backgroundType", type, { shouldValidate: true });
    if (type === "color" && !/^#[0-9A-Fa-f]{6}$/.test(bgValue)) {
      setValue("backgroundValue", BOARD_COLOR_PRESETS[0].value, {
        shouldValidate: true,
      });
    }
    if (type === "image" && !/^https?:\/\/.+/.test(bgValue)) {
      setValue("backgroundValue", BOARD_IMAGE_PRESETS[0].value, {
        shouldValidate: true,
      });
    }
  }

  async function handleFormSubmit(values: CreateBoardInput) {
    setServerError(null);
    const result = await onSubmit(values);
    if (!result.ok) {
      setServerError(result.message);
      return;
    }
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="board-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-6 shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex items-center justify-between">
          <h2
            id="board-modal-title"
            className="text-lg font-semibold text-zinc-900 dark:text-zinc-50"
          >
            {mode === "create" ? "Buat Board Baru" : "Pengaturan Board"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-zinc-100 dark:hover:bg-zinc-800"
            aria-label="Tutup modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Background Preview */}
        <div
          className="relative mb-5 flex h-28 items-end overflow-hidden rounded-xl border border-zinc-200 p-4 dark:border-zinc-800"
          style={
            bgType === "color"
              ? { backgroundColor: bgValue }
              : {
                  backgroundImage: `url(${bgValue})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
          }
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          <span className="relative text-base font-semibold text-white drop-shadow">
            {titlePreview || "Pratinjau Board"}
          </span>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          >
            {serverError}
          </div>
        )}

        <form
          onSubmit={handleSubmit(handleFormSubmit)}
          className="space-y-4"
          noValidate
        >
          <div>
            <label
              htmlFor="board-title"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Judul Board
            </label>
            <input
              id="board-title"
              type="text"
              placeholder="Contoh: Roadmap Produk Q1"
              {...register("title")}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 transition outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-400"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.title.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="board-description"
              className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
            >
              Deskripsi (opsional)
            </label>
            <textarea
              id="board-description"
              rows={2}
              placeholder="Ringkasan tujuan atau cakupan board ini"
              {...register("description")}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 transition outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-400"
            />
            {errors.description && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.description.message}
              </p>
            )}
          </div>

          <div>
            <span className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Latar Belakang
            </span>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectType("color")}
                className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                  bgType === "color"
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                    : "border-zinc-300 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                }`}
              >
                <Palette className="h-4 w-4" />
                Warna Solid
              </button>
              <button
                type="button"
                onClick={() => handleSelectType("image")}
                className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${
                  bgType === "image"
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                    : "border-zinc-300 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                }`}
              >
                <ImageIcon className="h-4 w-4" />
                Gambar Latar
              </button>
            </div>

            {bgType === "color" ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {BOARD_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() =>
                      setValue("backgroundValue", preset.value, {
                        shouldValidate: true,
                      })
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-black/10 text-white transition hover:scale-105"
                    style={{ backgroundColor: preset.value }}
                    title={preset.label}
                    aria-label={`Pilih warna ${preset.label}`}
                  >
                    {bgValue.toLowerCase() === preset.value.toLowerCase() && (
                      <Check className="h-4 w-4" />
                    )}
                  </button>
                ))}
                <input
                  type="text"
                  placeholder="#0f172a"
                  {...register("backgroundValue")}
                  className="ml-auto w-28 rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                <div className="grid grid-cols-4 gap-2">
                  {BOARD_IMAGE_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() =>
                        setValue("backgroundValue", preset.value, {
                          shouldValidate: true,
                        })
                      }
                      className={`relative h-12 overflow-hidden rounded-lg border-2 transition ${
                        bgValue === preset.value
                          ? "border-zinc-900 dark:border-zinc-100"
                          : "border-transparent opacity-80 hover:opacity-100"
                      }`}
                      style={{
                        backgroundImage: `url(${preset.value})`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }}
                      title={preset.label}
                      aria-label={`Pilih gambar ${preset.label}`}
                    />
                  ))}
                </div>
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  {...register("backgroundValue")}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 transition outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
              </div>
            )}

            {errors.backgroundValue && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {errors.backgroundValue.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {mode === "create" ? "Buat Board" : "Simpan Perubahan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
