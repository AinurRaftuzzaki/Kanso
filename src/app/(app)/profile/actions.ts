"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { profileSchema, type ProfileInput } from "@/lib/validations/auth";

export interface ProfileActionResult {
  ok: boolean;
  message: string;
}

export async function updateProfileAction(
  input: ProfileInput
): Promise<ProfileActionResult> {
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      message: firstIssue?.message ?? "Data profil tidak valid",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, message: "Sesi berakhir. Silakan masuk kembali." };
  }

  const avatarUrl =
    parsed.data.avatarUrl.length > 0 ? parsed.data.avatarUrl : null;

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      avatar_url: avatarUrl,
    })
    .eq("id", user.id);

  if (profileError) {
    return { ok: false, message: profileError.message };
  }

  await supabase.auth.updateUser({
    data: {
      full_name: parsed.data.fullName,
      avatar_url: avatarUrl,
    },
  });

  revalidatePath("/profile");
  revalidatePath("/dashboard");

  return { ok: true, message: "Profil berhasil diperbarui." };
}
