/** What plans take back after the sale, learned from the store's own remittances. */
export type Remit = { plan: string; /** What the plan said it would pay, in cents */ said: number; /** What it had paid after all fees, in cents */ paid: number };
export type Fee = {
  /** Share of the plan's payment that goes back */ rate: number;
  /** Eight in ten past lines fell between these */ low: number; high: number;
  /** Lines from this plan */ lines: number;
  /** plan: from this plan's lines. store: too few, so all plans together. none: nothing to go on */ from: "plan" | "store" | "none";
};
/** Fewer lines than this from one plan say too little about it. */
export const ENOUGH = 20;

const at = (sorted: number[], q: number) => sorted[Math.round(q * (sorted.length - 1))]!;
function sum(rows: Remit[]) {
  const said = rows.reduce((t, r) => t + r.said, 0), back = rows.reduce((t, r) => t + r.said - r.paid, 0);
  const each = rows.map((r) => (r.said - r.paid) / r.said).sort((a, b) => a - b);
  return { rate: back / said, low: at(each, 0.1), high: at(each, 0.9) };
}

export function learnFees(rows: Remit[]): (plan: string) => Fee {
  const usable = rows.filter((r) => r.said > 0), by = Map.groupBy(usable, (r) => r.plan);
  const all = usable.length >= ENOUGH ? sum(usable) : null, known = new Map<string, Fee>();
  return (plan) => {
    const had = known.get(plan);
    if (had) return had;
    const own = by.get(plan) ?? [], lines = own.length;
    const fee: Fee = lines >= ENOUGH ? { ...sum(own), lines, from: "plan" } : all ? { ...all, lines, from: "store" } : { rate: 0, low: 0, high: 0, lines, from: "none" };
    known.set(plan, fee);
    return fee;
  };
}
