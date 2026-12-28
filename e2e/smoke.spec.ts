import { expect, test } from "@playwright/test";

test.describe("Kanso core flows", () => {
  test("landing page renders Kanso and navigates to login and register", async ({
    page,
  }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { name: "Kanso" })).toBeVisible();

    await page.getByRole("link", { name: "Masuk" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: "Masuk ke akun Anda" })
    ).toBeVisible();

    await page.getByRole("link", { name: "Daftar sekarang" }).click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(
      page.getByRole("heading", { name: "Buat akun baru" })
    ).toBeVisible();
  });

  test("login form validates email and password with Zod", async ({ page }) => {
    await page.goto("/login");

    await page.getByLabel("Email").fill("bukan-email");
    await page.getByLabel("Kata Sandi").fill("123");
    await page.getByRole("button", { name: "Masuk" }).click();

    await expect(page.getByText("Format email tidak valid")).toBeVisible();
    await expect(page.getByText("Kata sandi minimal 6 karakter")).toBeVisible();
  });

  test("register form validates password confirmation mismatch", async ({
    page,
  }) => {
    await page.goto("/register");

    await page.getByLabel("Nama Lengkap").fill("Raka Pratama");
    await page.getByLabel("Email").fill("raka@kanso.app");
    await page.getByLabel("Kata Sandi", { exact: true }).fill("Password123");
    await page.getByLabel("Konfirmasi Kata Sandi").fill("Berbeda123");
    await page.getByRole("button", { name: "Daftar" }).click();

    await expect(
      page.getByText("Konfirmasi kata sandi tidak cocok")
    ).toBeVisible();
  });

  test("unauthenticated access to protected routes redirects to /login", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);

    await page.goto("/boards/44444444-4444-4444-8444-444444444444");
    await expect(page).toHaveURL(/\/login/);
  });

  test("includes accessible skip-to-content link", async ({ page }) => {
    await page.goto("/");
    const skipLink = page.getByRole("link", {
      name: "Lewati ke konten utama",
    });
    await expect(skipLink).toHaveAttribute("href", "#main-content");
  });
});
