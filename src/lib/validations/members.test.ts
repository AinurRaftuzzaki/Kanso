import { describe, expect, it } from "vitest";
import { createInvitationSchema, updateMemberRoleSchema } from "./members";

const VALID_UUID = "44444444-4444-4444-8444-444444444444";

describe("board member and invitation schemas", () => {
  it("allows empty email for shareable link or valid email", () => {
    expect(
      createInvitationSchema.safeParse({
        boardId: VALID_UUID,
        email: "",
        role: "editor",
      }).success
    ).toBe(true);

    expect(
      createInvitationSchema.safeParse({
        boardId: VALID_UUID,
        email: "rekan@kanso.app",
        role: "viewer",
      }).success
    ).toBe(true);

    expect(
      createInvitationSchema.safeParse({
        boardId: VALID_UUID,
        email: "invalid-email",
        role: "editor",
      }).success
    ).toBe(false);
  });

  it("validates board role updates", () => {
    expect(
      updateMemberRoleSchema.safeParse({
        boardId: VALID_UUID,
        userId: VALID_UUID,
        role: "owner",
      }).success
    ).toBe(true);
  });
});
