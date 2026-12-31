/**
 * Reads the public NADAC file one line at a time: the average that pharmacies in a federal survey paid for each drug.
 * A year's file is far too large to paste, so only the store's own drugs are kept.
 */
import { readDay } from "./days.ts";
import { ndc } from "./money.ts";
import { cellsOf } from "./sheet.ts";

export type Average = { ndc: string; drug: string; /** Hundred-thousandths of a dollar for one unit */ unit: number; asOf: string };
const need = { ndc: "ndc", drug: "ndc description", unit: "nadac per unit", asOf: "as of date" } as const;
const plain = (s: string) => s.toLowerCase().replace(/^\uFEFF/, "").replace(/[_\s]+/g, " ").trim();

/** Gives a reader for the lines under this header, or the name of the column that is missing. */
export function nadacReader(header: string): { missing: string } | ((line: string) => Average | null) {
  const names = cellsOf(header, ",").map(plain), at = Object.fromEntries(Object.entries(need).map(([k, n]) => [k, names.indexOf(n)])) as Record<keyof typeof need, number>;
  for (const k of ["ndc", "unit", "asOf"] as const) if (at[k] < 0) return { missing: need[k] };
  return (line) => {
    if (!line.trim()) return null;
    const c = cellsOf(line, ","), code = ndc((c[at.ndc] ?? "").padStart(11, "0")), n = Number(c[at.unit] || NaN), day = readDay(c[at.asOf] ?? "");
    return code && n > 0 && day ? { ndc: code, drug: c[at.drug] ?? "", unit: Math.round(n * 1e5), asOf: day } : null;
  };
}
