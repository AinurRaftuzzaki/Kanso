import { RegisterForm } from "@/components/auth/register-form";
import { getSupabaseEnv } from "@/lib/supabase/env";

export default function RegisterPage() {
  const { isConfigured } = getSupabaseEnv();

  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-12 dark:bg-zinc-950">
      <RegisterForm isSupabaseConfigured={isConfigured} />
    </main>
  );
}
