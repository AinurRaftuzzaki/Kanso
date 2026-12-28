import { describe, expect, it } from "vitest";
import { loginSchema, profileSchema, registerSchema } from "./auth";

describe("auth validation schemas", () => {
  it("validates login credentials", () => {
    expect(
      loginSchema.safeParse({
        email: "demo@kanso.app",
        password: "secret123",
      }).success
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: "invalid-email",
        password: "123",
      }).success
    ).toBe(false);
  });

  it("enforces matching passwords on registration", () => {
    const mismatch = registerSchema.safeParse({
      fullName: "Raka Pratama",
      email: "raka@kanso.app",
      password: "Password123",
      confirmPassword: "Password456",
    });
    expect(mismatch.success).toBe(false);

    const valid = registerSchema.safeParse({
      fullName: "Raka Pratama",
      email: "raka@kanso.app",
      password: "Password123",
      confirmPassword: "Password123",
    });
    expect(valid.success).toBe(true);
  });

  it("allows empty avatarUrl or valid http(s) URL in profileSchema", () => {
    expect(
      profileSchema.safeParse({
        fullName: "Nadia Kusuma",
        avatarUrl: "",
      }).success
    ).toBe(true);

    expect(
      profileSchema.safeParse({
        fullName: "Nadia Kusuma",
        avatarUrl: "https://example.com/avatar.png",
      }).success
    ).toBe(true);

    expect(
      profileSchema.safeParse({
        fullName: "Nadia Kusuma",
        avatarUrl: "not-a-url",
      }).success
    ).toBe(false);
  });
});
