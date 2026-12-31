import { describe, expect, it } from "vitest";
import { ENOUGH, learnFees, type Remit } from "@/engine/fees";
import { cents, dollars, ndc } from "@/engine/money";
import { cashPrice, type Rule } from "@/engine/price";
import { tills, type Answer, type Fill, type PlanKind } from "@/engine/tills";

const rule: Rule = { steps: [{ upTo: 2000, markup: 20, fee: 800 }, { upTo: null, markup: 8, fee: 1000 }], least: 900, round: 25 };
const lim = { maxAge: 45, same: 50 }, noFee = { rate: 0, low: 0, high: 0, lines: 30, from: "plan" as const };
const fill = (f: Partial<Fill> = {}): Fill => ({ copay: 3800, planPays: 0, cost: 500, costAge: 3, usual: null, kind: "commercial", ...f });
const got = (f: Partial<Fill> = {}, fee = noFee as Parameters<typeof tills>[2]) => tills(fill(f), rule, fee, lim) as Answer;

describe("money and codes", () => {
  it("reads the ways an amount is written", () => {
    for (const [t, c] of [["$1,234.50", 123450], ["1234.5", 123450], ["(4.10)", -410], ["-4.10", -410], ["-$4.10", -410], ["$-4.10", -410], ["4.10-", -410], ["0", 0], ["-0.00", 0], [".5", 50], ["1.005", 101], ["38", 3800]] as const) expect(cents(t), t).toBe(c);
    for (const t of ["", "-", ".", "abc", "1,23.4", "(4.10", "1.2.3", "12 34", "(-4)", "N/A"]) expect(cents(t), t).toBeNull();
    expect([dollars(123450), dollars(-410), dollars(0)]).toEqual(["$1,234.50", "-$4.10", "$0.00"]);
  });
  it("puts the missing zero of a drug code where the hyphens say, and refuses to guess", () => {
    for (const t of ["00093-0058-01", "0093-0058-01", "00093005801", "NDC 0093-0058-01"]) expect(ndc(t), t).toBe("00093005801");
    expect([ndc("12345-678-90"), ndc("12345-6789-0")]).toEqual(["12345067890", "12345678900"]);
    for (const t of ["0093005801", "123", "1234-567-8", "amoxicillin", ""]) expect(ndc(t), t).toBeNull();
  });
});

describe("the cash price", () => {
  it("adds the markup and the fee, then rounds up", () => {
    expect(cashPrice(500, rule)).toBe(1400); // 5.00 x 1.2 + 8.00
    expect(cashPrice(513, rule)).toBe(1425); // 14.156 up to the next quarter
    expect(cashPrice(10000, rule)).toBe(11800); // 100 x 1.08 + 10
  });
  it("keeps to the lowest price", () => expect(cashPrice(10, { ...rule, least: 1200 })).toBe(1200));
  it("never asks less for a fill that costs the store more", () => {
    const odd: Rule = { steps: [{ upTo: 1000, markup: 100, fee: 500 }, { upTo: 5000, markup: 10, fee: 200 }, { upTo: null, markup: 0, fee: 0 }], least: 0, round: 1 };
    let last = 0; for (let c = 0; c < 12000; c += 7) { const p = cashPrice(c, odd); expect(p).toBeGreaterThanOrEqual(last); last = p; }
  });
  it("needs a last step without an end", () => expect(() => cashPrice(1, { steps: [{ upTo: 100, markup: 1, fee: 1 }], least: 0, round: 1 })).toThrow());
});

describe("fees taken back later", () => {
  const lines = (plan: string, n: number, back: number): Remit[] => Array.from({ length: n }, () => ({ plan, said: 1000, paid: 1000 - back }));
  it("uses the plan's own lines when there are enough", () => expect(learnFees([...lines("A", ENOUGH, 80), ...lines("B", 40, 20)])("A")).toEqual({ rate: 0.08, low: 0.08, high: 0.08, lines: ENOUGH, from: "plan" }));
  it("falls back to all plans, and says so", () => { const f = learnFees([...lines("A", ENOUGH - 1, 100), ...lines("B", 81, 0)])("A"); expect([f.from, f.lines, f.rate]).toEqual(["store", 19, 0.019]); });
  it("claims nothing without enough lines", () => expect(learnFees(lines("A", 5, 100))("A")).toEqual({ rate: 0, low: 0, high: 0, lines: 5, from: "none" }));
  it("weighs by dollars and gives the middle range of the lines", () => {
    const rows: Remit[] = Array.from({ length: 21 }, (_, i) => ({ plan: "A", said: 1000, paid: 1000 - i * 10 })), f = learnFees(rows)("A");
    expect([f.rate, f.low, f.high].map((x) => +x.toFixed(4))).toEqual([0.1, 0.02, 0.18]);
  });
  it("leaves out lines the plan never said it would pay", () => expect(learnFees([...lines("A", 20, 50), { plan: "A", said: 0, paid: -500 }])("A").lines).toBe(20));
});

describe("two tills", () => {
  it("the counter case, by hand", () => {
    // Copay 38, the plan takes 6 back out of it at once. Cost 5. Cash: 5 x 1.2 + 8 = 14.
    const a = got({ planPays: -600 });
    expect(a.insurance).toMatchObject({ patient: 3800, later: 0, keeps: 2700 }); expect(a.cash).toEqual({ patient: 1400, keeps: 900 });
    expect([a.saves, a.less]).toEqual([2400, "cash"]);
  });
  it("takes the later fee off the plan's payment only, with its range", () => {
    const a = got({ copay: 1000, planPays: 5000, cost: 4500 }, { rate: 0.1, low: 0.05, high: 0.2, lines: 40, from: "plan" });
    expect(a.insurance).toEqual({ patient: 1000, later: 500, keeps: 1000, worst: 500, best: 1250 });
  });
  it("says so when insurance is less, and when it makes no difference", () => { expect(got({ copay: 500 }).less).toBe("insurance"); expect(got({ copay: 1450 }).less).toBe("same"); expect(got({ copay: 1451 }).less).toBe("cash"); });
  it("still shows the patient's saving when the store would keep less in cash", () => { const a = got({ planPays: 5000 }); expect(a.cash.keeps).toBeLessThan(a.insurance.keeps); expect(a.less).toBe("cash"); });
  it("never compares Medicaid, whatever else is given or missing", () => { for (const f of [{}, { copay: null }, { cost: null }, { copay: 99999 }]) expect(got({ ...f, kind: "medicaid" })).toEqual({ no: "medicaid" }); });
  it("gives no answer when something is missing or old", () => {
    for (const [f, no] of [[{ kind: null }, "noKind"], [{ copay: null }, "noCopay"], [{ planPays: null }, "noPlanPays"], [{ cost: null }, "noCost"], [{ costAge: 46 }, "oldCost"]] as const) expect(got(f)).toEqual({ no });
    expect(got({ costAge: 45 }).no).toBeNull(); expect(got({ costAge: null }).no).toBeNull();
  });
  it("each kind of plan carries its own cautions", () => {
    const by: Record<Exclude<PlanKind, "medicaid">, string[]> = { commercial: ["deductible", "check"], medicare: ["deductible", "check", "medicare"], othergov: ["deductible", "check", "othergov"] };
    for (const [kind, c] of Object.entries(by)) { expect(got({ kind: kind as PlanKind }).cautions).toEqual(c); expect(got({ kind: kind as PlanKind, copay: 100 }).cautions).toEqual(["claimLoss"]); }
    expect(got({ controlled: true }).cautions).toContain("controlled");
  });
  it("warns when cash is below the usual and customary price on the claim", () => { expect(got({ usual: 1401 }).cautions).toContain("usual"); expect(got({ usual: 1400 }).cautions).not.toContain("usual"); expect(got({ usual: 1401, copay: 100 }).cautions).toContain("usual"); });
  it("marks a loss on either side", () => { expect(got({ copay: 100, planPays: 200 }).cautions).toContain("claimLoss"); expect((tills(fill(), { steps: [{ upTo: null, markup: -50, fee: 0 }], least: 0, round: 1 }, noFee, lim) as Answer).cautions).toContain("cashLoss"); });
  it("says when the later fee is not known", () => { const f = learnFees([])("A"); expect(got({ planPays: 100 }, f).cautions).toContain("noFees"); expect(got({ planPays: 0 }, f).cautions).not.toContain("noFees"); });
});
