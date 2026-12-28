import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { getSupabaseEnv } from "@/lib/supabase/env";

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const { isConfigured } = getSupabaseEnv();
  const params = await searchParams;

  const initialError =
    params.error === "auth_callback_failed"
      ? "Autentikasi OAuth gagal atau kedaluwarsa. Silakan coba lagi."
      : undefined;

  return (
    <LoginForm
      isSupabaseConfigured={isConfigured}
      nextPath={params.next}
      initialError={initialError}
    />
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
      <Suspense
        fallback={
          <div className="h-96 w-full max-w-md animate-pulse rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900" />
        }
      >
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
