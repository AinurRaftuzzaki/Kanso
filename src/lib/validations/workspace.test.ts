import { describe, expect, it } from "vitest";
import { slugifyWorkspaceName } from "@/lib/utils/slug";
import {
  createBoardSchema,
  createWorkspaceSchema,
  updateBoardSchema,
} from "./workspace";

describe("workspace and board validation schemas", () => {
  it("slugifies workspace names safely", () => {
    expect(slugifyWorkspaceName("Kanso Product Team!")).toBe(
      "kanso-product-team"
    );
    expect(slugifyWorkspaceName("   ---   ")).toBe("workspace");
  });

  it("validates workspace creation", () => {
    expect(
      createWorkspaceSchema.safeParse({ name: "Tim Engineering" }).success
    ).toBe(true);
    expect(createWorkspaceSchema.safeParse({ name: "A" }).success).toBe(false);
  });

  it("validates board color hex and image URL backgrounds", () => {
    const validColor = createBoardSchema.safeParse({
      workspaceId: "33333333-3333-4333-8333-333333333333",
      title: "Roadmap Q1",
      description: "Target rilis",
      backgroundType: "color",
      backgroundValue: "#0f172a",
    });
    expect(validColor.success).toBe(true);

    const invalidColor = createBoardSchema.safeParse({
      workspaceId: "33333333-3333-4333-8333-333333333333",
      title: "Roadmap Q1",
      backgroundType: "color",
      backgroundValue: "blue",
    });
    expect(invalidColor.success).toBe(false);

    const validImage = updateBoardSchema.safeParse({
      id: "44444444-4444-4444-8444-444444444444",
      title: "Design Sprint",
      description: "",
      backgroundType: "image",
      backgroundValue:
        "https://images.unsplash.com/photo-1506744038136-46273834b3fb",
    });
    expect(validImage.success).toBe(true);

    const invalidImage = updateBoardSchema.safeParse({
      id: "44444444-4444-4444-8444-444444444444",
      title: "Design Sprint",
      description: "",
      backgroundType: "image",
      backgroundValue: "not-a-url",
    });
    expect(invalidImage.success).toBe(false);
  });
});
