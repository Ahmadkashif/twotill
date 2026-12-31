import { expect, test } from "vitest";
import { addDays } from "@/engine/days";
import { getLine, getLines, month, reader } from "@/product/book";
import { type FillRow, kinds, says, whys } from "@/product/model";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { Browser, type Person, signUp } from "./helpers";
import { fill, now, plan, ready } from "./isolation-cases";

const shop = (p: Person) => ({ id: p.ws, data: scoped(p.ws) });
const line = (p: Person, id: string) => getLine(shop(p), id);
async function pdfText(bytes: ArrayBuffer) {
  const { inflateSync } = await import("node:zlib"), raw = Buffer.from(bytes).toString("latin1"); let out = "";
  for (const m of raw.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) { try { const s = inflateSync(Buffer.from(m[1]!, "latin1")).toString("latin1"); out += [...s.matchAll(/<([0-9A-Fa-f]+)> Tj/g)].map((x) => Buffer.from(x[1]!, "hex").toString("latin1")).join(" "); } catch { /* not text */ } }
  return out;
}

test("the whole way: a plan, a claim, both tills, a named decision and the patient's sheet", async () => {
  const p = await signUp(), f = await ready(p, "4410275", { usual: 1900 }), l = line(p, f.id);
  expect(l.tills).toMatchObject({ no: null, insurance: { patient: 1500, later: 0, keeps: 1200 }, cash: { patient: 1050, keeps: 750 }, saves: 450, less: "cash", cautions: ["usual", "deductible", "check"] });
  expect((await p.call("PUT", `/api/fills/${f.id}/choice`, { picked: "cash", by: " ", told: "" })).status).toBe(400);
  const { choice } = await p.ok("PUT", `/api/fills/${f.id}/choice`, { picked: "cash", by: "Dana Whitlock", told: "Told both prices." });
  expect(choice).toMatchObject({ picked: "cash", decided_by: "Dana Whitlock", copay: 1500, cash_price: 1050, claim_keeps: 1200, cash_keeps: 750, decided_on: now });
  const words = await pdfText(await (await p.get(`/api/fills/${f.id}/sheet`)).arrayBuffer());
  for (const w of ["$15.00", "$10.50", "costs you $4.50 less today", "deductible", "4410275"]) expect(words).toContain(w);
  for (const w of ["$3.00", "$12.00", "$7.50", "$19.00", "keeps", "SAMPLE"]) expect(words).not.toContain(w);
});

test("every kind of plan, with what goes with it", async () => {
  const p = await signUp();
  for (const [k, kind] of Object.keys(kinds).entries()) {
    const f = await ready(p, `44103${k}0`, { plan: `Plan ${kind}` }, kind), l = line(p, f.id);
    if (kind === "medicaid") {
      expect(l.tills).toEqual({ no: "medicaid" });
      expect((await p.call("PUT", `/api/fills/${f.id}/choice`, { picked: "cash", by: "Dana", told: "" })).status).toBe(409);
      expect((await p.get(`/api/fills/${f.id}/sheet`)).status).toBe(409);
      const { link } = await p.ok("POST", "/api/shares", { kind: "fill", id: f.id, do: "make" });
      expect((await new Browser().post(`/api/shared/${link.url.split("/s/")[1]}`, { asked: "cash" })).status).toBe(409);
    } else expect(l.tills).toMatchObject({ less: "cash", cautions: kind === "commercial" ? ["deductible", "check"] : ["deductible", "check", kind] });
  }
  expect(month(shop(p), addDays(now, -1).slice(0, 7))).toMatchObject({ fills: 4, compared: 3, medicaid: 1, cheaper: 3 });
});

test("a name that says Medicaid is marked at once, and any other new plan waits for a person", async () => {
  const p = await signUp();
  await p.ok("POST", "/api/fills/import", { rows: [fill("4410001", { plan: "State MEDICAID 0042" }), fill("4410002", { plan: "Cobalt Card" })] });
  expect((await p.ok("GET", "/api/plans")).plans.map((x: { name: string; kind: string }) => [x.name, x.kind])).toEqual([["Cobalt Card", null], ["State MEDICAID 0042", "medicaid"]]);
  expect(getLines(shop(p), addDays(now, -2), now).map((l) => l.tills.no).sort()).toEqual(["medicaid", "noKind"]);
});

test("every missing number has its own reason, and each reason has words", async () => {
  const p = await signUp();
  for (const [rx, more, why] of [["1001", { copay: null }, "noCopay"], ["1002", { planPays: null }, "noPlanPays"], ["1003", { cost: null }, "noCost"]] as const) expect(line(p, (await ready(p, rx, more)).id).tills).toEqual({ no: why });
  await p.ok("POST", "/api/costs/import", { source: "own", rows: [{ ndc: "99999410001", drug: "A", unit: 3300, asOf: addDays(now, -90) }] });
  const f = db().prepare("select * from fill where rx = '1003'").get() as FillRow;
  expect(line(p, f.id).tills).toEqual({ no: "oldCost" });
  expect(line(p, f.id).short).toBeNull();
  for (const w of [...Object.values(whys).flat(), ...Object.values(says)]) expect(w.length).toBeGreaterThan(12);
});

test("the cost comes from the fill, then the own list nearest the day, then the public average", async () => {
  const p = await signUp(), f = await ready(p, "2001", { cost: null }), at = () => { const { priced } = line(p, f.id); return [priced.from, priced.cost]; };
  const put = (source: string, unit: number, ago: number) => p.ok("POST", "/api/costs/import", { source, rows: [{ ndc: "99999410001", drug: "A", unit, asOf: addDays(now, -ago) }] });
  await put("nadac", 5000, 3); expect(at()).toEqual(["nadac", 450]);
  await put("own", 9000, 80); expect(at()).toEqual(["nadac", 450]);
  await put("own", 3000, 20); expect(at()).toEqual(["own", 270]);
  await put("own", 4000, 2); expect(at()).toEqual(["own", 360]);
  await put("own", 4100, 2); expect(at()).toEqual(["own", 369]);
  await p.ok("PATCH", `/api/fills/${f.id}`, { cost: 333 }); expect(at()).toEqual(["fill", 333]);
});

test("a later fee is learned from the plan's own remittances", async () => {
  const p = await signUp(), f = await ready(p, "3001", { copay: 1000, planPays: 5000, cost: 4000 });
  expect(line(p, f.id)).toMatchObject({ fee: { from: "none" }, tills: { insurance: { later: 0, keeps: 2000 } } });
  const rows = Array.from({ length: 25 }, (_, k) => ({ rx: `88${k}00`, filled: addDays(now, -40), plan: "secret-a", said: 1000, paid: 900 }));
  await p.ok("POST", "/api/remits/import", { rows }); await p.ok("POST", "/api/remits/import", { rows });
  expect(line(p, f.id)).toMatchObject({ fee: { from: "plan", lines: 25, rate: 0.1 }, tills: { insurance: { later: 500, keeps: 1500 } } });
  expect(await p.ok("DELETE", `/api/plans/${f.plan_id}/remits`)).toEqual({ deleted: 25 });
});

test("a decision keeps its amounts when the cost changes, and must be taken back before the numbers change", async () => {
  const p = await signUp(), f = await ready(p, "3101", { cost: null }), at = `/api/fills/${f.id}/choice`;
  const cost = (unit: number) => p.ok("POST", "/api/costs/import", { source: "own", rows: [{ ndc: "99999410001", drug: "A", unit, asOf: addDays(now, -1) }] });
  await cost(3000); await p.ok("PUT", at, { picked: "cash", by: "Dana", told: "" }); await cost(6000);
  expect(line(p, f.id)).toMatchObject({ priced: { cost: 540 }, choice: { cost: 270, cash_price: 1025 } });
  await p.ok("PUT", at, { picked: "cash", by: "Dana", told: "Called." }); expect(line(p, f.id).choice).toMatchObject({ cost: 270, told: "Called." });
  expect((await p.call("PATCH", `/api/fills/${f.id}`, { copay: 1 })).status).toBe(409);
  expect(await p.ok("POST", "/api/fills/import", { rows: [fill("3101", { copay: 1 })] })).toEqual({ added: 0, replaced: 0, kept: 1 });
  await p.ok("PUT", at, { picked: "insurance", by: "Luis", told: "" }); expect(line(p, f.id).choice).toMatchObject({ picked: "insurance", cost: 540, decided_by: "Luis" });
  await p.ok("DELETE", at); await p.ok("PATCH", `/api/fills/${f.id}`, { copay: 1600 }); expect(line(p, f.id)).toMatchObject({ choice: null, fill: { copay: 1600 } });
});

test("the month adds up by hand", async () => {
  const p = await signUp(), day = `${addDays(now, -31).slice(0, 7)}-10`;
  const a = await ready(p, "3201", { filled: day }), b = await ready(p, "3202", { filled: day }); await ready(p, "3203", { filled: day }); await ready(p, "3204", { filled: day, copay: 200, planPays: 50 });
  await p.ok("PUT", `/api/fills/${a.id}/choice`, { picked: "cash", by: "Dana", told: "" }); await p.ok("PUT", `/api/fills/${b.id}/choice`, { picked: "insurance", by: "Dana", told: "" });
  expect(month(shop(p), day.slice(0, 7))).toMatchObject({ fills: 4, compared: 4, cheaper: 3, couldSave: 1350, cash: 1, insurance: 1, open: 1, saved: 450, kept: 750, wouldHave: 1200, plans: [{ fills: 4, short: 1, shortBy: 50 }] });
});

test("claims below cost come out as a sheet for an appeal, Medicaid too", async () => {
  const p = await signUp();
  await ready(p, "3301", { copay: 100, planPays: 150 }); await ready(p, "3302"); await ready(p, "3303", { plan: "State Medicaid", copay: 0, planPays: 200 }, "medicaid");
  await p.ok("POST", "/api/costs/import", { source: "nadac", rows: [{ ndc: "99999410001", drug: "A", unit: 3500, asOf: addDays(now, -5) }] });
  const text = await (await p.get("/api/appeals")).text(), rows = text.trim().split(/\r?\n/);
  expect(rows).toHaveLength(3);
  expect(text).toContain("SECRET-A,3301"); expect(text).toContain("1.00,1.50,2.50,3.00,written on the claim,0.50,3.15,"); expect(text).toContain("State Medicaid,3303"); expect(text).not.toContain("3302");
  const id = (await p.ok("GET", "/api/plans")).plans.find((x: { name: string }) => x.name === "State Medicaid").id;
  expect((await (await p.get(`/api/appeals?plan=${id}`)).text()).trim().split(/\r?\n/)).toHaveLength(2);
  expect((await p.get("/api/appeals?from=soon")).status).toBe(400);
});

test("price rules are checked, and a new rule changes the open fills", async () => {
  const p = await signUp(), f = await ready(p), good = { steps: [{ upTo: 1000, markup: 0, fee: 500 }, { upTo: null, markup: 10, fee: 500 }], least: 400, round: 100, maxAge: 30, same: 0, zone: "America/Denver" };
  await p.ok("PUT", "/api/rule", good); expect(line(p, f.id).tills).toMatchObject({ cash: { patient: 800, keeps: 500 } });
  for (const bad of [{ steps: [] }, { steps: [{ upTo: 1000, markup: 1, fee: 1 }] }, { steps: [{ upTo: 1000, markup: 1, fee: 1 }, { upTo: 900, markup: 1, fee: 1 }, { upTo: null, markup: 1, fee: 1 }] }, { least: -1 }, { round: 7 }, { maxAge: 0 }, { zone: "Mars" }]) expect((await p.call("PUT", "/api/rule", { ...good, ...bad })).status).toBe(400);
});

test("doubles, far days, names and plans in use are refused with a reason", async () => {
  const p = await signUp(), f = await ready(p);
  expect((await p.post("/api/fills", fill("4410275"))).status).toBe(409);
  for (const bad of [{ filled: addDays(now, 200) }, { filled: "2019-01-01" }, { filled: "soon" }, { rx: "Jane Example" }, { ndc: "123" }, { qty: 0 }, { copay: -5 }]) expect((await p.post("/api/fills", fill("4419999", bad))).status).toBe(400);
  expect((await p.call("DELETE", `/api/plans/${f.plan_id}`)).status).toBe(409); expect((await p.post("/api/plans", plan("secret-a"))).status).toBe(409);
});

test("the sample fills every page, marks nothing Medicaid as cash, and its history runs in order", async () => {
  const s = new Browser(); await s.ok("POST", "/api/sample");
  const { id } = db().prepare("select id from workspace where sample = 1 order by created_at desc limit 1").get() as { id: string }, ws = { id, data: scoped(id) }, lines = getLines(ws, "2000-01-01", "2100-01-01"), look = reader(ws);
  expect(lines.length).toBeGreaterThan(800); expect(lines.some((l) => l.due)).toBe(true);
  for (const why of ["medicaid", "noKind", "oldCost"]) expect([why, lines.some((l) => l.tills.no === why)]).toEqual([why, true]);
  const cautions = new Set(lines.flatMap((l) => (l.tills.no === null ? l.tills.cautions : []))); for (const c of ["usual", "deductible", "check", "medicare", "othergov", "controlled", "claimLoss", "storeFees"]) expect([c, cautions.has(c as never)]).toEqual([c, true]);
  expect(lines.filter((l) => l.choice && l.plan.kind === "medicaid")).toEqual([]); expect(look(lines[0]!.fill).plan.id).toBe(lines[0]!.plan.id);
  const less = lines.filter((l) => l.tills.no === null && l.tills.less === "cash").length / lines.length; expect(less).toBeGreaterThan(0.08); expect(less).toBeLessThan(0.45);
  const at = (db().prepare("select at from audit where workspace_id = ? order by id desc limit 200").all(id) as { at: string }[]).map((r) => r.at); expect(at).toEqual(at.toSorted().toReversed());
});
