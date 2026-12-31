/** Reads a pasted or opened table of claims, costs or remittances. Runs in the browser. Bad rows come back with the reason. */
import { readDay } from "../engine/days.ts";
import { cents, ndc } from "../engine/money.ts";
import { table } from "../engine/sheet.ts";
import { rxOk } from "./model.ts";

export type Kind = "claims" | "costs" | "remits";
export type Cells = Record<string, string>;
export type Row = { at: number; cells: Cells; problem: string };
const heads: Record<string, string[]> = {
  rx: ["rx", "rx number", "rx no", "rx num", "rx #", "rx#", "prescription", "prescription number", "script", "script number"],
  date: ["date", "fill date", "date filled", "filled", "date of service", "dos", "service date", "due", "due date", "as of", "as of date", "effective date", "price date"],
  ndc: ["ndc", "ndc11", "ndc 11", "ndc code", "drug code", "ndc number"], drug: ["drug", "drug name", "medication", "description", "item", "product", "ndc description"],
  qty: ["qty", "quantity", "qty dispensed", "quantity dispensed", "dispensed"], plan: ["plan", "plan name", "insurance", "payer", "third party", "bin", "pbm", "carrier"],
  copay: ["copay", "co-pay", "patient pay", "patient paid", "pt pay", "patient pay amount"], "plan pays": ["plan pays", "plan paid", "insurance paid", "ins paid", "third party paid", "tp paid", "plan pay", "amount paid", "total paid by plan"],
  cost: ["cost", "acquisition cost", "acq cost", "ingredient cost", "drug cost", "total cost"], usual: ["usual", "u&c", "uc", "usual and customary", "usual & customary", "u and c", "u&c price"], controlled: ["controlled", "schedule", "dea", "dea schedule", "control"],
  "unit cost": ["unit cost", "cost per unit", "unit price", "price per unit", "each"], pack: ["pack price", "package price", "package cost", "pack cost", "bottle price"], size: ["pack size", "package size", "size", "bottle size"],
  said: ["said", "claim amount", "adjudicated", "adjudicated amount", "expected", "plan answered", "billed amount"], paid: ["paid", "net paid", "net", "payment", "amount received", "received", "paid after fees"],
};
export const columns: Record<Kind, string[]> = { claims: ["rx", "date", "ndc", "drug", "qty", "plan", "copay", "plan pays", "cost", "usual", "controlled"], costs: ["ndc", "drug", "unit cost", "date"], remits: ["rx", "date", "plan", "said", "paid"] };
/** Columns that would bring in who the patient is. The whole table is turned away, so nothing of it is ever sent. */
const personal = /\b(patient ?(name|id|address|phone|dob)?|first ?name|last ?name|full ?name|name|dob|birth ?(day|date)?|date of birth|address|phone|ssn|member ?(id|name|number)?|cardholder( id)?|email|e-mail|zip)\b/;
const plain = (h: string) => h.toLowerCase().replace(/^\uFEFF/, "").replace(/[_.:*]/g, " ").replace(/\s+/g, " ").trim();
const known = (h: string) => Object.keys(heads).find((k) => heads[k]!.includes(plain(h)));

const number = (s: string) => { const t = s.replace(/[\s,$]/g, ""); return t && Number.isFinite(+t) ? +t : null; };
/** Schedules II to V count. A C-VI or an empty cell does not. */
export const controlledOf = (s: string): boolean | null => { const t = s.trim().toLowerCase().replace(/^(c|schedule)[\s-]*(?=[iv\d])/, ""); return /^(y|yes|true|2n?|3n?|4|5|ii|iii|iv|v|controlled)$/.test(t) ? true : /^(|n|no|false|0|6|vi|rx|none|legend)$/.test(t) ? false : null; };
const amount = (c: Cells, k: string, what: string, { empty = true, below = false } = {}): string => {
  const s = c[k] ?? ""; if (!s) return empty ? "" : `The ${what} is missing`;
  const n = cents(s); return n === null ? `"${s}" is not an amount in dollars` : n < 0 && !below ? `The ${what} is below zero` : Math.abs(n) > 100_000_00 ? `The ${what} is over $100,000. Check it` : "";
};

export function problem(kind: Kind, c: Cells): string {
  if (kind !== "costs") { if (!c.rx) return "The prescription number is missing"; if (!rxOk(c.rx)) return `"${c.rx}" is not a prescription number`; }
  if (kind !== "remits") { if (!c.ndc) return "The drug code is missing"; if (!ndc(c.ndc)) return /^\d{10}$/.test(c.ndc.trim()) ? `${c.ndc} has 10 digits and could be three different drugs. Write it with its hyphens, or as 11 digits` : `"${c.ndc}" is not an NDC`; }
  if (!c.date) return "The date is missing"; if (!readDay(c.date)) return `"${c.date}" is not a date. Write it like 2026-03-14`;
  if (kind === "costs") { const n = number(c["unit cost"] ?? ""); return c["unit cost"] ? (n === null || n < 0.00001 ? `"${c["unit cost"]}" is not a cost for one unit` : n > 100_000 ? "That cost for one unit is over $100,000. Check it" : (c.drug ?? "").length > 120 ? "The drug is longer than 120 letters" : "") : "The cost of one unit is missing"; }
  if (!c.plan) return "The plan is missing"; if (c.plan.length > 80) return "The plan's name is longer than 80 letters";
  if (kind === "remits") return amount(c, "said", "amount the plan answered", { empty: false }) || amount(c, "paid", "amount it paid", { empty: false, below: true });
  if (!c.drug) return "The drug is missing"; if (c.drug.length > 120) return "The drug is longer than 120 letters";
  const q = number(c.qty ?? ""); if (q === null || q <= 0 || q > 100_000) return c.qty ? `"${c.qty}" is not a quantity` : "The quantity is missing";
  if (controlledOf(c.controlled ?? "") === null) return `"${c.controlled}" is not yes or no. Is the drug controlled?`;
  return amount(c, "copay", "copay") || amount(c, "plan pays", "plan's payment", { below: true }) || amount(c, "cost", "cost") || amount(c, "usual", "usual and customary price");
}
export const check = (kind: Kind, rows: Row[]): Row[] => {
  const seen = new Map<string, number>();
  return rows.map((r) => {
    let p = problem(kind, r.cells);
    if (!p) { const d = readDay(r.cells.date!), key = kind === "costs" ? `${ndc(r.cells.ndc!)} ${d}` : `${r.cells.rx} ${d} ${kind === "remits" ? r.cells.plan!.toLowerCase() : ""}`, had = seen.get(key); if (had) p = `This is the same ${kind === "costs" ? "drug" : "prescription"} and day as row ${had}`; else seen.set(key, r.at); }
    return { ...r, problem: p };
  });
};

/** With a header row the columns may come in any order. `day` fills in for a cost list that has no dates. */
export function read(kind: Kind, text: string, day = ""): { rows: Row[]; refused: string } {
  const all = table(text), top = all.slice(0, 6).findIndex((r) => r.filter(known).length >= 2), headed = top >= 0, order = headed ? all[top]!.map(known) : columns[kind];
  const who = (headed ? all[top]! : (all[0] ?? [])).find((h) => !known(h) && !/\d/.test(h) && personal.test(plain(h)));
  if (who) return { rows: [], refused: `The column "${who}" looks like it says who the patient is. Take it out and paste again. Nothing was sent.` };
  const rows = all.slice(headed ? top + 1 : 0).map((r, k) => {
    const get = (c: string) => r[order.indexOf(c)] ?? "", cells = Object.fromEntries(columns[kind].map((c) => [c, get(c)]));
    if (kind === "costs") {
      cells.date ||= day;
      const pack = number(get("pack")), size = number(get("size"));
      if (!cells["unit cost"] && pack !== null && size) cells["unit cost"] = String(+(pack / size).toFixed(5));
      if (!cells["unit cost"] && get("cost")) cells["unit cost"] = get("cost");
    }
    return { at: k + (headed ? top + 2 : 1), cells, problem: "" };
  });
  return { rows: check(kind, rows), refused: "" };
}
/** What the server takes. Call these only with rows that have no problem. */
const pay = (s: string | undefined) => (s ? cents(s) : null);
export const toFills = (rows: Row[]) => rows.map(({ cells: c }) => ({ rx: c.rx!, filled: readDay(c.date!)!, ndc: ndc(c.ndc!)!, drug: c.drug!, qty: number(c.qty!)!, plan: c.plan!, copay: pay(c.copay), planPays: pay(c["plan pays"]), cost: pay(c.cost), usual: pay(c.usual), controlled: controlledOf(c.controlled ?? "")! }));
export const toCosts = (rows: Row[]) => rows.map(({ cells: c }) => ({ ndc: ndc(c.ndc!)!, drug: c.drug ?? "", unit: Math.round(number(c["unit cost"]!)! * 1e5), asOf: readDay(c.date!)! }));
export const toRemits = (rows: Row[]) => rows.map(({ cells: c }) => ({ rx: c.rx!, filled: readDay(c.date!)!, plan: c.plan!, said: cents(c.said!)!, paid: cents(c.paid!)! }));
