/**
 * Deterministic code-point string comparison matching PostgreSQL COLLATE "C".
 * Avoids localeCompare() which can sort case-insensitively or differ across OS locales.
 */
export function comparePositions(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
