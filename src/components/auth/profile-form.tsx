"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Save, User } from "lucide-react";
import { updateProfileAction } from "@/app/(app)/profile/actions";
import { profileSchema, type ProfileInput } from "@/lib/validations/auth";

interface ProfileFormProps {
  email: string;
  initialFullName: string;
  initialAvatarUrl: string;
}

export function ProfileForm({
  email,
  initialFullName,
  initialAvatarUrl,
}: ProfileFormProps) {
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: initialFullName,
      avatarUrl: initialAvatarUrl,
    },
  });

  const watchedAvatar = watch("avatarUrl");
  const watchedName = watch("fullName");

  async function onSubmit(values: ProfileInput) {
    setFeedback(null);
    const result = await updateProfileAction(values);
    setFeedback(result);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 dark:border-zinc-800 dark:bg-zinc-900"
      noValidate
    >
      <div className="flex items-center gap-4">
        {watchedAvatar && /^https?:\/\/.+/.test(watchedAvatar) ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={watchedAvatar}
            alt={watchedName || email}
            className="h-16 w-16 rounded-full border border-zinc-200 object-cover dark:border-zinc-700"
          />
        ) : (
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
            <User className="h-7 w-7" />
          </div>
        )}
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
            {watchedName || "Pengguna Kanso"}
          </h2>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{email}</p>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.ok ? "status" : "alert"}
          className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
          }`}
        >
          {feedback.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="email"
          className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
        >
          Email
        </label>
        <input
          id="email"
          type="email"
          value={email}
          disabled
          className="mt-1.5 w-full cursor-not-allowed rounded-lg border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400"
        />
      </div>

      <div>
        <label
          htmlFor="fullName"
          className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
        >
          Nama Lengkap
        </label>
        <input
          id="fullName"
          type="text"
          {...register("fullName")}
          className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 transition outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-400"
        />
        {errors.fullName && (
          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
            {errors.fullName.message}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="avatarUrl"
          className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
        >
          URL Avatar (opsional)
        </label>
        <input
          id="avatarUrl"
          type="url"
          placeholder="https://example.com/avatar.png"
          {...register("avatarUrl")}
          className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 transition outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:border-zinc-400"
        />
        {errors.avatarUrl && (
          <p className="mt-1 text-xs text-red-600 dark:text-red-400">
            {errors.avatarUrl.message}
          </p>
        )}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting || !isDirty}
          className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Simpan Perubahan
        </button>
      </div>
    </form>
  );
}
