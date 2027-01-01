import { addDays, between, today } from "../engine/days.ts";
import { type Fee, learnFees } from "../engine/fees.ts";
import type { Rule, Step } from "../engine/price.ts";
import { type Fill, type PlanKind, shortBy, type Tills, tills } from "../engine/tills.ts";
import { db } from "../server/db.ts";
import { Oops } from "../server/errors.ts";
import type { Scoped } from "../server/scoped.ts";
import { zoneOf } from "../server/zone.ts";
import { type ChoiceRow, type CostRow, type FillRow, type PlanRow, type Settings, start, type StoreRow, type Till } from "./model.ts";

/** The part of a workspace these functions need, so that a patient's link can use them too. */
export type Shop = { id: string; data: Scoped };

export function getSettings(ws: Shop): Settings {
  const s = ws.data.list<StoreRow>("store", { limit: 1 })[0];
  return s ? { steps: JSON.parse(s.steps) as Step[], least: s.least, round: s.round as Settings["round"], maxAge: s.max_age, same: s.same, zone: s.zone } : { ...(start as Settings), zone: zoneOf(ws) };
}
/** False until somebody has looked at the price rule and saved it. */
export const ruleSet = (ws: Shop) => ws.data.count("store") > 0;
export function saveSettings(ws: Shop, g: Settings) {
  const old = ws.data.list<StoreRow>("store", { limit: 1 })[0], row = { steps: JSON.stringify(g.steps), least: g.least, round: g.round, max_age: g.maxAge, same: g.same, zone: g.zone };
  return old ? ws.data.update<StoreRow>("store", old.id, row) : ws.data.insert<StoreRow>("store", row);
}
export const ruleOf = (s: Settings): Rule => ({ steps: s.steps, least: s.least, round: s.round });

export const getPlans = (ws: Shop) => ws.data.list<PlanRow>("plan", { order: "name", limit: 5000 });
/** The plan with this name, or a new one. A name that says Medicaid is marked so at once, because that is the safe way to be wrong. */
export function planNamed(ws: Shop, name: string): string {
  const had = db().prepare("select id from plan where workspace_id = ? and name = ?").get(ws.id, name) as { id: string } | undefined;
  return had?.id ?? ws.data.insert<PlanRow>("plan", { name, kind: /medicaid|\bmcaid\b/i.test(name) ? "medicaid" : null }).id;
}

/** What each plan took back in the year before this day. */
export function getFees(ws: Shop, day = today(getSettings(ws).zone)): (plan: string) => Fee {
  return learnFees(db().prepare("select plan_id plan, said, paid from remit where workspace_id = ? and filled > ? and filled <= ?").all(ws.id, addDays(day, -365), day) as { plan: string; said: number; paid: number }[]);
}

export type Priced = { cost: number | null; from: "fill" | "own" | "nadac" | null; asOf: string | null; age: number | null };
type Prices = Pick<CostRow, "unit" | "as_of">;
/** The cost that was true closest to the fill: first the one on the fill, then the store's list, then the public average. */
function priced(ws: Shop, f: Pick<FillRow, "ndc" | "qty" | "cost" | "filled">, now: string, maxAge: number): Priced {
  if (f.cost !== null) return { cost: f.cost, from: "fill", asOf: null, age: null };
  const day = f.filled < now ? f.filled : now, found: Priced[] = [];
  for (const from of ["own", "nadac"] as const) {
    const q = (side: string) => db().prepare(`select unit, as_of from cost where workspace_id = ? and ndc = ? and source = ? and as_of ${side} limit 1`).get(ws.id, f.ndc, from, day) as Prices | undefined;
    const before = q("<= ? order by as_of desc"), after = q("> ? order by as_of"), age = (p?: Prices) => (p ? Math.abs(between(p.as_of, day)) : Infinity), c = age(before) <= age(after) ? before : after;
    if (c) found.push({ cost: Math.round((c.unit * f.qty) / 1000), from, asOf: c.as_of, age: age(c) });
  }
  return found.find((p) => p.age! <= maxAge) ?? found[0] ?? { cost: null, from: null, asOf: null, age: null };
}

export type Line = { fill: FillRow; plan: PlanRow; priced: Priced; fee: Fee; tills: Tills; short: number | null; choice: ChoiceRow | null; due: boolean };
/** Everything a page, a sheet, a link or an export says about a fill comes from here. */
export function reader(ws: Shop) {
  const set = getSettings(ws), now = today(set.zone), fees = getFees(ws, now), plans = new Map(getPlans(ws).map((p) => [p.id, p])), rule = ruleOf(set);
  return (fill: FillRow): Line => {
    const plan = plans.get(fill.plan_id)!, cost = priced(ws, fill, now, set.maxAge), fee = fees(plan.id);
    const f: Fill = { copay: fill.copay, planPays: fill.plan_pays, cost: cost.cost, costAge: cost.age, usual: fill.usual, kind: plan.kind, controlled: !!fill.controlled };
    return { fill, plan, priced: cost, fee, tills: tills(f, rule, fee, { maxAge: set.maxAge, same: set.same }), short: cost.age !== null && cost.age > set.maxAge ? null : shortBy(f), choice: null, due: fill.filled > now };
  };
}
export function getLine(ws: Shop, id: string): Line {
  const fill = ws.data.get<FillRow>("fill", id, "That fill");
  return { ...reader(ws)(fill), choice: ws.data.list<ChoiceRow>("choice", { where: { fill_id: id }, limit: 1 })[0] ?? null };
}
export function getLines(ws: Shop, from: string, to: string): Line[] {
  const look = reader(ws), chosen = new Map((db().prepare("select c.* from choice c join fill f on f.id = c.fill_id where c.workspace_id = ? and f.filled between ? and ?").all(ws.id, from, to) as ChoiceRow[]).map((c) => [c.fill_id, c]));
  return (db().prepare("select * from fill where workspace_id = ? and filled between ? and ? order by filled desc, rx").all(ws.id, from, to) as FillRow[]).map((f) => ({ ...look(f), choice: chosen.get(f.id) ?? null }));
}
export const cheaper = (l: Line) => l.tills.no === null && l.tills.less === "cash";
export const saving = (l: Line) => (l.tills.no === null ? l.tills.saves : 0);

type NewFill = { rx: string; filled: string; ndc: string; drug: string; qty: number; plan: string; copay: number | null; planPays: number | null; cost: number | null; usual: number | null; controlled: boolean };
/** Which days hold fills, so that an empty list can say where to look. */
export const span = (ws: Shop) => db().prepare("select count(*) n, min(filled) first, max(filled) last from fill where workspace_id = ?").get(ws.id) as { n: number; first: string | null; last: string | null };
const asRow = ({ plan, planPays, ...g }: NewFill, ws: Shop) => ({ ...g, plan_pays: planPays, plan_id: planNamed(ws, plan) });
const inReach = (ws: Shop, filled: string) => { const now = today(getSettings(ws).zone); if (filled > addDays(now, 120)) throw new Oops(400, "That fill date is more than four months ahead. Check it."); if (filled < addDays(now, -1100)) throw new Oops(400, "That fill date is more than three years ago. Check it."); };
const had = (ws: Shop, rx: string, filled: string) => db().prepare("select * from fill where workspace_id = ? and rx = ? and filled = ?").get(ws.id, rx, filled) as FillRow | undefined;

/** Adds a fill. The same prescription and day again takes the old one's place, unless a decision was already written on it. */
export function putFill(ws: Shop, g: NewFill): "added" | "replaced" | "kept" {
  inReach(ws, g.filled);
  const old = had(ws, g.rx, g.filled);
  if (!old) { ws.data.insert("fill", asRow(g, ws)); return "added"; }
  if (db().prepare("select 1 from choice where workspace_id = ? and fill_id = ?").get(ws.id, old.id)) return "kept";
  ws.data.update("fill", old.id, { ...asRow(g, ws), asked: "", asked_at: "" });
  return "replaced";
}
export function addFill(ws: Shop, g: NewFill): FillRow {
  inReach(ws, g.filled);
  if (had(ws, g.rx, g.filled)) throw new Oops(409, `Prescription ${g.rx} is already here for that day. Open it to change it.`);
  return ws.data.insert<FillRow>("fill", asRow(g, ws));
}
export function changeFill(ws: Shop, id: string, g: Partial<NewFill>): FillRow {
  const old = ws.data.get<FillRow>("fill", id, "That fill"), { plan, planPays, ...rest } = g;
  if (ws.data.list("choice", { where: { fill_id: id }, limit: 1 }).length) throw new Oops(409, "A decision is written on this fill. Take the decision back first, then change the numbers.");
  if (g.filled) inReach(ws, g.filled);
  const same = had(ws, g.rx ?? old.rx, g.filled ?? old.filled);
  if (same && same.id !== id) throw new Oops(409, `Prescription ${same.rx} is already here for that day.`);
  return ws.data.update<FillRow>("fill", id, { ...rest, ...(planPays !== undefined ? { plan_pays: planPays } : {}), ...(plan ? { plan_id: planNamed(ws, plan) } : {}), asked: "", asked_at: "" });
}
/** Why this person can't delete a fill, or the question to ask first. Once a decision was written on it, only an owner can, also after it was taken back. */
export function fillRemoval(ws: Shop & { role: string }, fill: FillRow, choice: ChoiceRow | null): { blocked: string | null; ask: string } {
  const owners = (db().prepare("select u.name from member m join user u on u.id = m.userId where m.organizationId = ? and m.role = 'owner' order by m.createdAt").all(ws.id) as { name: string }[]).map((o) => o.name);
  return {
    blocked: fill.decided_at && ws.role !== "owner" ? `A decision was written on this fill, so it is kept. Only an owner can delete it.${owners.length ? ` Ask ${owners.length > 3 ? `${owners.slice(0, 3).join(", ")} or another owner` : owners.join(" or ")}.` : ""}` : null,
    ask: `Delete prescription ${fill.rx} of this day?${choice ? " The decision on it goes too. The history keeps what was decided." : ""}`,
  };
}
export function removeFill(ws: Shop & { role: string }, id: string): { fill: FillRow; choice: ChoiceRow | null } {
  const fill = ws.data.get<FillRow>("fill", id, "That fill"), choice = ws.data.list<ChoiceRow>("choice", { where: { fill_id: id }, limit: 1 })[0] ?? null, { blocked } = fillRemoval(ws, fill, choice);
  if (blocked) throw new Oops(403, blocked, "owner_only");
  ws.data.remove("fill", id);
  return { fill, choice };
}
/** Writes down what a person decided, with the amounts as they stand now. */
export function choose(ws: Shop, id: string, g: { picked: Till; by: string; told: string }): ChoiceRow {
  const l = getLine(ws, id), t = l.tills;
  if (t.no) throw new Oops(409, t.no === "medicaid" ? "This is a Medicaid fill, so there is no cash price to decide on." : "There are no two amounts to decide between yet. Add what is missing first.");
  const row = { fill_id: id, picked: g.picked, decided_by: g.by, decided_on: today(getSettings(ws).zone), told: g.told, copay: t.insurance.patient, plan_pays: l.fill.plan_pays, cost: l.priced.cost, later: t.insurance.later, claim_keeps: t.insurance.keeps, cash_price: t.cash.patient, cash_keeps: t.cash.keeps };
  // The same till again only corrects the words. Another till is a new decision, on the amounts of today.
  return l.choice ? ws.data.update<ChoiceRow>("choice", l.choice.id, l.choice.picked === g.picked ? { decided_by: g.by, told: g.told } : row) : ws.data.insert<ChoiceRow>("choice", row);
}

export type Month = {
  fills: number; compared: number; medicaid: number; noAnswer: number; cheaper: number; couldSave: number;
  cash: number; insurance: number; open: number; saved: number; /** What the store kept on cash fills beside what it would have kept on insurance */ kept: number; wouldHave: number;
  plans: { id: string; name: string; kind: PlanKind | null; fills: number; short: number; shortBy: number; fee: Fee }[];
};
export function month(ws: Shop, m: string): Month {
  const lines = getLines(ws, `${m}-01`, `${m}-31`), cash = lines.filter((l) => l.choice?.picked === "cash"), sum = (a: number[]) => a.reduce((x, y) => x + y, 0), less = lines.filter(cheaper);
  return {
    fills: lines.length, compared: lines.filter((l) => l.tills.no === null).length, medicaid: lines.filter((l) => l.tills.no === "medicaid").length, noAnswer: lines.filter((l) => l.tills.no !== null && l.tills.no !== "medicaid").length, cheaper: less.length, couldSave: sum(less.map(saving)),
    cash: cash.length, insurance: lines.filter((l) => l.choice?.picked === "insurance").length, open: less.filter((l) => !l.choice).length, saved: sum(cash.map((l) => l.choice!.copay - l.choice!.cash_price)), kept: sum(cash.map((l) => l.choice!.cash_keeps)), wouldHave: sum(cash.map((l) => l.choice!.claim_keeps)),
    plans: [...Map.groupBy(lines, (l) => l.plan.id).values()].map((ls) => ({ id: ls[0]!.plan.id, name: ls[0]!.plan.name, kind: ls[0]!.plan.kind, fills: ls.length, short: ls.filter((l) => l.short).length, shortBy: sum(ls.map((l) => l.short ?? 0)), fee: ls[0]!.fee })).sort((a, b) => b.shortBy - a.shortBy || b.fills - a.fills),
  };
}
/** Claims that paid less than the drug cost, laid out for a plan's appeal form. */
export function appealRows(lines: Line[], average: (ndc: string, day: string) => { unit: number; as_of: string } | undefined) {
  const $ = (c: number | null) => (c === null ? "" : (c / 100).toFixed(2));
  return lines.filter((l) => l.short).map((l) => { const a = average(l.fill.ndc, l.fill.filled); return {
    plan: l.plan.name, rx: l.fill.rx, fill_date: l.fill.filled, ndc: l.fill.ndc, drug: l.fill.drug, quantity: l.fill.qty, patient_paid: $(l.fill.copay), plan_paid: $(l.fill.plan_pays), paid_in_all: $(l.fill.copay! + l.fill.plan_pays!), store_cost: $(l.priced.cost), cost_from: { fill: "written on the claim", own: `our cost list of ${l.priced.asOf}`, nadac: `NADAC of ${l.priced.asOf}` }[l.priced.from!], short_by: $(l.short), nadac_for_this_quantity: a ? $(Math.round((a.unit * l.fill.qty) / 1000)) : "", nadac_as_of: a?.as_of ?? "",
  }; });
}
export const averageOf = (ws: Shop) => (ndc: string, day: string) => db().prepare("select unit, as_of from cost where workspace_id = ? and ndc = ? and source = 'nadac' and as_of <= ? order by as_of desc limit 1").get(ws.id, ndc, day) as { unit: number; as_of: string } | undefined;
