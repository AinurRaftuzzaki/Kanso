import { comparePositions } from "./position";

const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const BASE = DIGITS.length;
const SMALLEST_CHAR = DIGITS[0]!;
const LARGEST_CHAR = DIGITS[BASE - 1]!;
const MID_CHAR = DIGITS[Math.floor(BASE / 2)]!;

function midpoint(a: string, b: string | null): string {
  if (b !== null && comparePositions(a, b) >= 0) {
    throw new Error(`Invalid bounds: "${a}" must be strictly less than "${b}"`);
  }

  let i = 0;
  let result = "";

  while (true) {
    const charA = i < a.length ? a[i]! : SMALLEST_CHAR;
    const charB = b !== null && i < b.length ? b[i]! : LARGEST_CHAR;

    const indexA = DIGITS.indexOf(charA);
    const indexB = DIGITS.indexOf(charB);

    if (indexA === -1 || indexB === -1) {
      throw new Error("Position contains characters outside base-62 alphabet");
    }

    if (indexA === indexB) {
      result += charA;
      i += 1;
      continue;
    }

    if (indexB - indexA > 1) {
      const midIndex = Math.floor((indexA + indexB) / 2);
      return result + DIGITS[midIndex]!;
    }

    // Adjacent characters: keep charA and find midpoint against null on suffix
    result += charA;
    i += 1;
    // If b has more characters after index i, we can still append MID_CHAR
    // only if result + MID_CHAR < b; otherwise continue loop with b = null
    if (b === null || comparePositions(result + MID_CHAR, b) < 0) {
      const suffix = a.slice(i);
      if (suffix.length === 0) {
        return result + MID_CHAR;
      }
      const next = midpoint(suffix, null);
      const candidate = result + next;
      if (b === null || comparePositions(candidate, b) < 0) {
        return candidate;
      }
    }
    // Fallback: continue advancing along a with b effectively unbounded
    b = null;
  }
}

/**
 * Generates a fractional index key strictly between `a` and `b` in ASCII order.
 * - `(null, null)` -> `"a0"`
 * - `(null, b)` -> key < b
 * - `(a, null)` -> key > a
 * - `(a, b)` -> a < key < b
 */
export function generateKeyBetween(a: string | null, b: string | null): string {
  if (a !== null && b !== null && comparePositions(a, b) >= 0) {
    throw new Error(`Invalid order: "${a}" must be less than "${b}"`);
  }

  if (a === null && b === null) {
    return "a0";
  }

  if (a === null && b !== null) {
    // Generate a key strictly less than b
    if (b > SMALLEST_CHAR) {
      const firstIndex = DIGITS.indexOf(b[0]!);
      if (firstIndex > 1) {
        return DIGITS[Math.floor(firstIndex / 2)]! + "0";
      }
      return SMALLEST_CHAR + midpoint(SMALLEST_CHAR, null);
    }
    return SMALLEST_CHAR + MID_CHAR;
  }

  if (a !== null && b === null) {
    // Fast path for appending at the end
    const lastChar = a[a.length - 1]!;
    const lastIdx = DIGITS.indexOf(lastChar);
    if (lastIdx !== -1 && lastIdx < BASE - 2) {
      return a.slice(0, -1) + DIGITS[lastIdx + 1]!;
    }
    return a + MID_CHAR;
  }

  return midpoint(a!, b);
}

/**
 * Generates `n` strictly increasing fractional index keys between `a` and `b`.
 */
export function generateNKeysBetween(
  a: string | null,
  b: string | null,
  n: number
): string[] {
  if (n <= 0) return [];
  if (n === 1) return [generateKeyBetween(a, b)];

  if (b === null) {
    const keys: string[] = [];
    let prev = a;
    for (let i = 0; i < n; i += 1) {
      const next = generateKeyBetween(prev, null);
      keys.push(next);
      prev = next;
    }
    return keys;
  }

  const mid = Math.floor(n / 2);
  const pivot = generateKeyBetween(a, b);
  const left = generateNKeysBetween(a, pivot, mid);
  const right = generateNKeysBetween(pivot, b, n - mid - 1);
  return [...left, pivot, ...right];
}
