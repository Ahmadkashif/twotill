/** All money is whole cents. */
export const dollars = (c: number) => `${c < 0 ? "-" : ""}$${(Math.abs(c) / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Reads "$1,234.50", "1234.5", "(4.10)", "-4.10" and "4.10-". Null when it is not an amount. */
export function cents(text: string): number | null {
  const m = /^(\()?(-)?\$?(-)?((?:\d{1,3}(?:,\d{3})+|\d+)?(?:\.\d+)?)(\))?(-)?$/.exec(text.trim());
  if (!m || !m[4] || !!m[1] !== !!m[5] || [m[1], m[2], m[3], m[6]].filter(Boolean).length > 1) return null;
  const n = Math.round(Number(m[4].replace(/,/g, "")) * 100 + 1e-7);
  if (!Number.isSafeInteger(n)) return null;
  return n && (m[1] || m[2] || m[3] || m[6]) ? -n : n;
}

/**
 * A drug code as 11 digits, or null. With hyphens the short part shows where the zero goes.
 * Ten digits without hyphens can stand for three different codes, so they are refused.
 */
export function ndc(text: string): string | null {
  const t = text.trim().replace(/^ndc[:\s]*/i, "");
  if (/^\d{11}$/.test(t)) return t;
  const p = /^(\d{4,5})-(\d{3,4})-(\d{1,2})$/.exec(t), n = t.replace(/-/g, "").length;
  return p && (n === 10 || n === 11) ? p[1]!.padStart(5, "0") + p[2]!.padStart(4, "0") + p[3]!.padStart(2, "0") : null;
}
