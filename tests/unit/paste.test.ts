import { expect, test } from "vitest";
import { addDays, between, readDay } from "@/engine/days";
import { nadacReader } from "@/engine/nadac";
import { check, controlledOf, read, toCosts, toFills, toRemits } from "@/product/paste";

test("claims come in with their columns in any order and with the names other systems use", () => {
  const { rows } = read("claims", 'Plan Name,Rx Number,Fill Date,NDC,Drug Name,Qty Dispensed,Patient Pay,Plan Paid,Acquisition Cost,U&C,Schedule\n"Tallgrass, West",4410275,3/14/2026,99999-4100-01,Atorvastatin 20 mg tablet,90,$15.00,(2.40),2.79,"$1,010.50",\n');
  expect(rows.map((r) => r.problem)).toEqual([""]);
  expect(toFills(rows)).toEqual([{ rx: "4410275", filled: "2026-03-14", ndc: "99999410001", drug: "Atorvastatin 20 mg tablet", qty: 90, plan: "Tallgrass, West", copay: 1500, planPays: -240, cost: 279, usual: 101050, controlled: false }]);
});
test("without a header the columns stand in the order the page names", () => {
  const { rows } = read("claims", "4410275\t2026-03-14\t99999410001\tLisinopril\t90\tOxbow\t10\t0\t\t\tC-IV");
  expect(toFills(rows)[0]).toMatchObject({ rx: "4410275", copay: 1000, planPays: 0, cost: null, usual: null, controlled: true });
});
test("a table that says who the patient is gets turned away whole", () => {
  for (const h of ["Patient Name", "patient", "First Name", "DOB", "Date of Birth", "Member ID", "Phone", "Address", "Cardholder ID", "E-mail"]) {
    const got = read("claims", `rx,date,ndc,${h},drug,qty,plan\n4410275,2026-03-14,99999410001,x,Lisinopril,90,Oxbow`);
    expect([h, got.rows.length, got.refused.includes(`"${h}"`)]).toEqual([h, 0, true]);
  }
  expect(read("claims", "Jane Example,2026-03-14,99999410001,Lisinopril,90,Oxbow").rows[0]!.problem).toBe('"Jane Example" is not a prescription number');
});
test("each bad cell says what is wrong with it", () => {
  const good = { rx: "4410275", date: "2026-03-14", ndc: "99999410001", drug: "Lisinopril", qty: "90", plan: "Oxbow", copay: "10", "plan pays": "0", cost: "", usual: "", controlled: "" };
  const say = (more: object) => check("claims", [{ at: 1, cells: { ...good, ...more }, problem: "" }])[0]!.problem;
  expect(say({})).toBe("");
  for (const [more, words] of [[{ rx: "" }, "number is missing"], [{ ndc: "9999410001" }, "three different drugs"], [{ ndc: "12" }, "not an NDC"], [{ date: "2026-02-30" }, "not a date"], [{ qty: "0" }, "not a quantity"], [{ qty: "" }, "quantity is missing"], [{ plan: "" }, "plan is missing"], [{ copay: "ten" }, "not an amount"], [{ copay: "-1" }, "below zero"], [{ "plan pays": "-1" }, ""], [{ usual: "200000" }, "over $100,000"], [{ controlled: "1" }, "not yes or no"], [{ drug: "" }, "drug is missing"]] as const) expect([more, say(more).includes(words)]).toEqual([more, true]);
  expect(check("claims", [1, 2].map((at) => ({ at, cells: good, problem: "" })))[1]!.problem).toBe("This is the same prescription and day as row 1");
});
test("a cost list may give the pack price, and one date for all of it", () => {
  const { rows } = read("costs", "NDC,Description,Package Price,Package Size\n99999-4100-01,Atorvastatin,$31.00,1000\n99999410101,Lisinopril,8.50,500", "2026-03-01");
  expect(toCosts(rows)).toEqual([{ ndc: "99999410001", drug: "Atorvastatin", unit: 3100, asOf: "2026-03-01" }, { ndc: "99999410101", drug: "Lisinopril", unit: 1700, asOf: "2026-03-01" }]);
  expect(read("costs", "ndc,unit cost\n99999410001,0.031").rows[0]!.problem).toBe("The date is missing");
});
test("remittances keep what the plan said and what it paid, also below zero", () => {
  expect(toRemits(read("remits", "rx,dos,payer,adjudicated amount,net paid\n4300001,1/5/2026,Oxbow,42.10,38.55\n4300002,1/5/2026,Oxbow,2,-1.15").rows)).toEqual([{ rx: "4300001", filled: "2026-01-05", plan: "Oxbow", said: 4210, paid: 3855 }, { rx: "4300002", filled: "2026-01-05", plan: "Oxbow", said: 200, paid: -115 }]);
});
test("schedules", () => { expect(["C-II", "2N", "CIV", "Schedule III", "5", "yes", "", "RX", "C-VI", "no", "maybe"].map(controlledOf)).toEqual([true, true, true, true, true, true, false, false, false, false, null]); });

const header = "NDC Description,NDC,NADAC Per Unit,Effective Date,Pricing Unit,Pharmacy Type Indicator,OTC,Explanation Code,Classification for Rate Setting,Corresponding Generic Drug NADAC Per Unit,Corresponding Generic Drug Effective Date,As of Date";
test("the public average file is read a line at a time (made-up rows in its published layout)", () => {
  const line = nadacReader(header); if (typeof line !== "function") throw new Error(line.missing);
  expect(line('"MADE-UP DRUG 20 MG, TABLET",99999410001,0.03118,12/17/2025,EA,C/I,N,"1, 5",G,,,01/07/2026')).toEqual({ ndc: "99999410001", drug: "MADE-UP DRUG 20 MG, TABLET", unit: 3118, asOf: "2026-01-07" });
  expect(line("MADE-UP,00099410001,12.5,12/17/2025,ML,C/I,N,1,B,,,01/07/2026")?.ndc).toBe("00099410001");
  for (const bad of ["", "x", "MADE-UP,99999410001,,12/17/2025,EA,C/I,N,1,G,,,01/07/2026", "MADE-UP,99999410001,0.1,12/17/2025,EA,C/I,N,1,G,,,soon"]) expect(line(bad)).toBeNull();
  expect(nadacReader("NDC,Price")).toEqual({ missing: "nadac per unit" });
});
test("days", () => {
  expect(["2026-03-14", "3/14/2026", "03/14/26", "20260314", "2026-03-14T09:15", "3/14/2026 9:15 AM", "14/3/2026", "2026-02-29", ""].map(readDay)).toEqual([...Array(6).fill("2026-03-14"), null, null, null]);
  expect([addDays("2026-02-28", 1), between("2026-03-01", "2026-02-27")]).toEqual(["2026-03-01", -2]);
});
