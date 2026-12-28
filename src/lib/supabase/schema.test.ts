import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  BOARD_BACKGROUND_TYPES,
  BOARD_ROLES,
  WORKSPACE_ROLES,
} from "@/types/database";

const rootDir = process.cwd();
const schemaSql = fs.readFileSync(
  path.join(rootDir, "supabase/migrations/20261228000001_initial_schema.sql"),
  "utf8"
);
const rlsSql = fs.readFileSync(
  path.join(rootDir, "supabase/migrations/20261228000002_rls_policies.sql"),
  "utf8"
);

describe("Database migrations and RLS coverage", () => {
  it("enables Row Level Security on every created public table", () => {
    const createdTables = Array.from(
      schemaSql.matchAll(/CREATE TABLE public\.([a-z_]+)/g)
    ).map((match) => match[1]);

    expect(createdTables.length).toBe(15);

    for (const table of createdTables) {
      expect(rlsSql).toContain(
        `ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY;`
      );
    }
  });

  it("matches TypeScript enum constants with SQL enum definitions", () => {
    expect(WORKSPACE_ROLES).toEqual(["owner", "member"]);
    expect(BOARD_ROLES).toEqual(["owner", "editor", "viewer"]);
    expect(BOARD_BACKGROUND_TYPES).toEqual(["color", "image"]);

    expect(schemaSql).toContain(
      "CREATE TYPE public.workspace_role AS ENUM ('owner', 'member')"
    );
    expect(schemaSql).toContain(
      "CREATE TYPE public.board_role AS ENUM ('owner', 'editor', 'viewer')"
    );
    expect(schemaSql).toContain(
      "CREATE TYPE public.board_background_type AS ENUM ('color', 'image')"
    );
  });

  it("includes seed.sql and ERD documentation", () => {
    expect(fs.existsSync(path.join(rootDir, "supabase/seed.sql"))).toBe(true);
    const erd = fs.readFileSync(path.join(rootDir, "docs/ERD.md"), "utf8");
    expect(erd).toContain("erDiagram");
  });
});
