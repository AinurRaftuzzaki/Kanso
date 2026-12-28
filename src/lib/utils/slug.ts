/**
 * Converts a workspace name into a URL-safe slug matching `^[a-z0-9]+(?:-[a-z0-9]+)*$`.
 */
export function slugifyWorkspaceName(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return base || "workspace";
}

export function createUniqueWorkspaceSlug(name: string): string {
  const base = slugifyWorkspaceName(name).slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base}-${suffix}`;
}
