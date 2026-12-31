import { addDays, sayDay, today } from "../engine/days.ts";
import { cashPrice } from "../engine/price.ts";
import { db } from "../server/db.ts";
import type { Scoped } from "../server/scoped.ts";
import { cheaper, choose, getLines, ruleOf, saveSettings, type Shop } from "./book.ts";
import { type PlanRow, type Settings, start } from "./model.ts";

/** Real drug names, made-up codes and made-up prices. qty, cost of one unit in dollars, the copay tier, controlled. */
const drugs: [name: string, qty: number, unit: number, tier: 0 | 1 | 2, controlled?: 1][] = [
  ["Atorvastatin 20 mg tablet", 90, 0.031, 1], ["Lisinopril 10 mg tablet", 90, 0.017, 0], ["Metformin 500 mg tablet", 180, 0.016, 0], ["Amlodipine 5 mg tablet", 90, 0.012, 0],
  ["Levothyroxine 50 mcg tablet", 90, 0.071, 1], ["Omeprazole 20 mg capsule", 90, 0.034, 1], ["Losartan 50 mg tablet", 90, 0.038, 0], ["Sertraline 50 mg tablet", 90, 0.036, 1],
  ["Montelukast 10 mg tablet", 90, 0.045, 1], ["Rosuvastatin 10 mg tablet", 90, 0.044, 1], ["Escitalopram 10 mg tablet", 90, 0.039, 1], ["Gabapentin 300 mg capsule", 90, 0.041, 1],
  ["Amoxicillin 500 mg capsule", 21, 0.062, 0], ["Prednisone 10 mg tablet", 21, 0.055, 0], ["Azithromycin 250 mg tablet", 6, 0.42, 0], ["Duloxetine 30 mg capsule", 90, 0.092, 1],
  ["Fluticasone nasal spray", 16, 0.51, 1], ["Albuterol inhaler", 8.5, 2.35, 1], ["Zolpidem 10 mg tablet", 30, 0.031, 1, 1], ["Tramadol 50 mg tablet", 60, 0.028, 1, 1],
  ["Celecoxib 200 mg capsule", 90, 0.11, 1], ["Rizatriptan 10 mg tablet", 9, 0.55, 1], ["Ezetimibe 10 mg tablet", 90, 0.078, 2], ["Aripiprazole 5 mg tablet", 90, 0.094, 2], ["Estradiol patch", 8, 6.1, 2], ["Brand insulin pen", 15, 8.9, 2],
];
const plans: [name: string, kind: PlanRow["kind"], share: number, copays: [number, number, number], pays: number, fee: number, lines: number][] = [
  ["Tallgrass Commercial", "commercial", 0.26, [500, 1500, 4000], 1.12, 0.035, 90], ["Oxbow Employer Plan", "commercial", 0.2, [1000, 2000, 4500], 1.06, 0.085, 74], ["Juniper Part D", "medicare", 0.2, [0, 700, 4700], 1.03, 0.12, 110],
  ["Lantern Part D", "medicare", 0.08, [200, 1200, 4700], 1.0, 0.1, 9], ["State Medicaid", "medicaid", 0.17, [0, 100, 300], 1.02, 0, 40], ["Service Families Plan", "othergov", 0.05, [1400, 1600, 3800], 1.05, 0.02, 26], ["Cobalt Card 2210", null, 0.04, [900, 1800, 3500], 1.0, 0, 0],
];
const people = ["Dana Whitlock", "Luis Ferrer"];
/** A made-up drugstore with two months behind it and refills due. Used by "try it with sample data" and by `npm run seed`. */
export function seedSample({ id, data }: { id: string; data: Scoped }) {
  let s = 5210; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), ws: Shop = { id, data }, set: Settings = { ...(start as Settings), zone: "America/Chicago" }, now = today(set.zone);
  const log: [day: string, clock: string, who: string, action: string, subject: string][] = [], code = (k: number) => `99999${String(4100 + k)}01`;
  saveSettings(ws, set); log.push([addDays(now, -61), "14:05", people[0]!, "price.saved", "three steps, lowest price $9.00"]);
  const ids = plans.map(([name, kind]) => data.insert<PlanRow>("plan", { name, kind }).id);
  for (const back of [60, 30, 5]) { drugs.forEach(([drug, , unit], k) => { if (!(k === 15 && back < 60)) data.insert("cost", { ndc: code(k), drug, unit: Math.round(unit * (1 + (back / 60) * ((k % 5) - 2) * 0.03) * 1e5), as_of: addDays(now, -back), source: "own" }); }); log.push([addDays(now, -back), "15:20", people[0]!, "costs.added", `${drugs.length} drugs`]); }
  // Made-up averages for most drugs, so that this column has something in it too.
  drugs.forEach(([drug, , unit], k) => { if (k !== 15 && k % 6 !== 4) data.insert("cost", { ndc: code(k), drug, unit: Math.round(unit * (1.02 + ((k * 7) % 5) * 0.015) * 1e5), as_of: addDays(now, -8), source: "nadac" }); }); log.push([addDays(now, -7), "09:10", people[1]!, "nadac.added", "made-up averages"]);
  plans.forEach(([name, , , , , fee, lines], p) => { for (let k = 0; k < lines; k++) { const said = 300 + Math.round(rnd() * 6000); data.insert("remit", { plan_id: ids[p]!, rx: String(4300000 + p * 1000 + k), filled: addDays(now, -70 - Math.floor(rnd() * 180)), said, paid: said - Math.round(said * Math.max(0, fee + (rnd() - 0.5) * fee * 0.9)) }); } if (lines) log.push([addDays(now, -59), `15:${String(20 + p)}`, people[0]!, "remits.added", `${lines} lines, ${name}`]); });

  const pick = () => { let x = rnd(); const p = plans.findIndex((q) => (x -= q[2]) < 0); return p < 0 ? 0 : p; }, rule = ruleOf(set);
  let rx = 4410200;
  for (let back = 58; back >= -9; back--) {
    const day = addDays(now, -back), sunday = new Date(`${day}T00:00Z`).getUTCDay() === 0; if (sunday) continue;
    const many = back < 0 ? 6 : 16 + Math.floor(rnd() * 8);
    for (let n = 0; n < many; n++) {
      const k = Math.floor(rnd() * drugs.length), p = pick(), [drug, qty, unit, tier, controlled] = drugs[k]!, [, , , copays, pays] = plans[p]!, cost = Math.round(qty * unit * 100), dear = cost > 6000, owed = Math.round(cost * (dear ? pays - 0.06 : pays + 0.25)) + (dear ? 60 : 250);
      const usual = cashPrice(cost, rule) + (k % 4 ? 400 + (k % 5) * 250 : 0), copay = copays[tier];
      // Some plans keep the copay even when it is more than they owe the store.
      data.insert("fill", { plan_id: ids[p]!, rx: String(rx += 1 + Math.floor(rnd() * 4)), filled: day, ndc: code(k), drug, qty, copay, plan_pays: owed - copay < 0 ? (p === 1 ? Math.max(-copay, owed - copay) : 0) : owed - copay, usual, controlled: controlled ?? 0 });
    }
    if (back >= 0) log.push([day, "18:40", people[back % 2]!, "fills.added", `${many} fills, ${sayDay(day)}`]); else if (back === -1) log.push([addDays(now, -1), "18:52", people[0]!, "fills.added", "refills due in the next days"]);
  }
  // Most of the older ones were decided. The last days are still open.
  const told = ["Told both prices at the counter.", "Called before the pickup.", "Asked about the deductible. Nowhere near it this year.", "Will reach the deductible, so stays on the plan.", "Wants everything on the plan."];
  for (const l of getLines(ws, addDays(now, -58), addDays(now, -3)).toReversed().filter(cheaper)) {
    if (rnd() < 0.22) continue;
    const cash = rnd() < 0.68, by = people[Math.floor(rnd() * 2)]!, c = choose(ws, l.fill.id, { picked: cash ? "cash" : "insurance", by, told: told[cash ? Math.floor(rnd() * 3) : 3 + Math.floor(rnd() * 2)]! });
    data.update("choice", c.id, { decided_on: l.fill.filled }); log.push([l.fill.filled, `1${Math.floor(rnd() * 8)}:${10 + Math.floor(rnd() * 49)}`, by, "choice.made", `${l.fill.rx}, ${cash ? "cash" : "insurance"}`]);
  }
  const write = db().prepare("insert into audit (workspace_id, user_name, action, subject, at) values (?, ?, ?, ?, ?)"), last = new Date(Date.now() - 60_000).toISOString();
  const lines = log.map(([d, c, who, action, subject]) => ({ at: `${d}T${c}:00.000Z`, who, action, subject })).map((l) => ({ ...l, at: l.at > last ? last : l.at })).sort((a, b) => a.at.localeCompare(b.at));
  db().prepare("update audit set at = ? where workspace_id = ? and action = 'workspace.created'").run(`${addDays(now, -61)}T14:00:00.000Z`, id);
  for (const l of lines) write.run(id, l.who, l.action, l.subject, l.at);
}
