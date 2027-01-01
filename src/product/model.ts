import { z } from "zod";
import { readDay } from "../engine/days.ts";
import { ndc } from "../engine/money.ts";
import type { Step } from "../engine/price.ts";
import type { Caution, PlanKind, Why } from "../engine/tills.ts";

export type StoreRow = { id: string; steps: string; least: number; round: number; max_age: number; same: number; zone: string };
export type PlanRow = { id: string; name: string; kind: PlanKind | null };
export type CostRow = { id: string; ndc: string; drug: string; unit: number; as_of: string; source: "own" | "nadac" };
export type FillRow = { id: string; workspace_id: string; plan_id: string; rx: string; filled: string; ndc: string; drug: string; qty: number; copay: number | null; plan_pays: number | null; cost: number | null; usual: number | null; controlled: number; asked: "" | Till; asked_at: string; /** The first decision, set by the database. It stays when the decision is taken back. */ decided_at: string | null };
export type Till = "cash" | "insurance";
export type ChoiceRow = { id: string; fill_id: string; picked: Till; decided_by: string; decided_on: string; told: string; copay: number; plan_pays: number; cost: number; later: number; claim_keeps: number; cash_price: number; cash_keeps: number };

export const kinds: Record<PlanKind, string> = { commercial: "Commercial or employer", medicare: "Medicare Part D", medicaid: "Medicaid", othergov: "Other government, like TRICARE" };
export const zones: Record<string, string> = { "America/New_York": "Eastern", "America/Chicago": "Central", "America/Denver": "Mountain", "America/Phoenix": "Arizona", "America/Los_Angeles": "Pacific", "America/Anchorage": "Alaska", "Pacific/Honolulu": "Hawaii", "America/Puerto_Rico": "Puerto Rico" };
export const start = { steps: [{ upTo: 2000, markup: 50, fee: 600 }, { upTo: 10000, markup: 20, fee: 1000 }, { upTo: null, markup: 8, fee: 1500 }] as Step[], least: 900, round: 25, maxAge: 45, same: 50, zone: "America/New_York" };

/** Why there are no two amounts to look at, and what to do about it. */
export const whys: Record<Why, [string, string]> = {
  medicaid: ["Medicaid, so not compared", "Patients on Medicaid generally can't be charged cash for a covered drug. This fill stays out of every list of cash prices."],
  noKind: ["Say what kind of plan this is", "Until someone marks the plan as commercial, Medicare, Medicaid or other government, nothing is compared."],
  noCopay: ["The copay is missing", "Add the patient's copay to see both tills."],
  noPlanPays: ["The plan's payment is missing", "Add what the plan answered it will pay."],
  noCost: ["No cost for this drug", "Add the store's cost to the fill, or bring in your cost list."],
  oldCost: ["The cost is too old", "Your newest cost for this drug is older than the limit you set. Bring in a fresh cost list, or write the cost on the fill."],
};
export const says: Record<Caution, string> = {
  usual: "Your cash price is lower than the usual and customary price that went out on this claim. A plan may be entitled to your real cash price, and may count this as overbilling. Check the price you send before you offer this one.",
  deductible: "Cash paid here may not count toward the patient's deductible or yearly limit. Someone who will reach theirs this year may be better off on insurance.",
  check: "Without a claim, the plan's safety check against drugs from other pharmacies doesn't run. Look at the patient's full list yourself.",
  medicare: "This is Medicare Part D. The patient may ask to pay cash. It counts toward their yearly limit only if their plan accepts the receipt, and some plans may not.",
  othergov: "This is a government program with rules of its own. Read them before you take cash for a covered drug.",
  controlled: "This is a controlled drug. Some states and wholesalers look hard at cash payments for these.",
  cashLoss: "At your cash price the store loses money on this fill.",
  claimLoss: "On insurance the store loses money on this fill.",
  noFees: "No fee is taken off here, because you haven't brought in remittances. What the store keeps on insurance may be less.",
  storeFees: "There are too few remittance lines from this plan, so the later fee is the average of all your plans.",
};

const id = z.string().min(1).max(64);
const day = (what: string) => z.string({ error: `Give the ${what}` }).refine((d) => /^\d{4}-/.test(d) && readDay(d) === d, `Give the ${what}`);
const money = (what: string, least = 0) => z.number({ error: `Give the ${what} in dollars` }).int().min(least, `The ${what} can't be below zero`).max(100_000_00, `The ${what} is over $100,000. Check it`);
const code = z.string({ error: "Give the drug code" }).refine((s) => /^\d{11}$/.test(s) && ndc(s) === s, "Give the drug code as 11 digits");
const text = (max: number) => z.string().trim().max(max, `Keep it under ${max} letters`).default("");
/** A number and no name, so that a patient's name can't slip in here. */
export const rxOk = (s: string) => /^[A-Za-z]{0,3}\d[\dA-Za-z-]{2,18}$/.test(s);
const rx = z.string({ error: "Give the prescription number" }).trim().refine(rxOk, "Give the prescription number, like 4410275, and no name");
const plan = z.string({ error: "Give the plan" }).trim().min(1, "Give the plan").max(80, "Keep the plan's name under 80 letters");
export const NewFill = z.object({
  rx, filled: day("fill date"), ndc: code, drug: z.string({ error: "Give the drug" }).trim().min(1, "Give the drug").max(120, "Keep the drug under 120 letters"),
  qty: z.number({ error: "Give the quantity" }).positive("The quantity must be above zero").max(100_000, "That quantity is over 100,000. Check it"), plan,
  copay: money("copay").nullable().default(null), planPays: money("plan's payment", -100_000_00).nullable().default(null), cost: money("cost").nullable().default(null), usual: money("usual and customary price").nullable().default(null), controlled: z.boolean().default(false),
});
export const FillChange = z.object({ rx, filled: day("fill date"), ndc: code, drug: NewFill.shape.drug, qty: NewFill.shape.qty, plan, copay: money("copay").nullable(), planPays: money("plan's payment", -100_000_00).nullable(), cost: money("cost").nullable(), usual: money("usual and customary price").nullable(), controlled: z.boolean() }).partial();
const lines = <T extends z.ZodType>(row: T) => z.object({ rows: z.array(row).min(1, "There is nothing to add").max(5000, "Bring in up to 5,000 rows at a time") });
export const FillLines = lines(NewFill);
export const NewCost = z.object({ ndc: code, drug: text(120), unit: z.number({ error: "Give the cost of one unit" }).int().positive("The cost of one unit must be above zero").max(1e10), asOf: day("date of the cost") });
export const CostLines = lines(NewCost).extend({ source: z.enum(["own", "nadac"]) });
export const RemitLines = lines(z.object({ rx, filled: day("fill date"), plan, said: money("amount the plan answered"), paid: money("amount it paid", -100_000_00) }));
const kind = z.enum(Object.keys(kinds) as [PlanKind, ...PlanKind[]], "Pick the kind of plan");
export const NewPlan = z.object({ name: plan, kind });
export const PlanChange = NewPlan.partial();
const cents = (what: string, max: number) => z.number({ error: `Give the ${what}` }).int().min(0, `The ${what} can't be below zero`).max(max, `The ${what} is too high. Check it`);
export const Settings = z.object({
  steps: z.array(z.object({ upTo: cents("top of the step", 100_000_00).nullable(), markup: z.number({ error: "Give the percent to add" }).min(0, "The percent can't be below zero").max(1000, "The percent can be up to 1,000"), fee: cents("fee", 1_000_00) })).min(1, "Keep at least one step").max(8, "Eight steps is the most")
    .refine((s) => s.at(-1)?.upTo === null && s.slice(0, -1).every((x, k) => x.upTo !== null && x.upTo > (s[k - 1]?.upTo ?? 0)), "Each step must reach higher than the one before, and the last one covers everything above"),
  least: cents("lowest price", 1_000_00), round: z.union([z.literal(1), z.literal(5), z.literal(25), z.literal(50), z.literal(100)], "Pick how to round"),
  maxAge: z.number({ error: "Give the days" }).int().min(1, "Give at least one day").max(365, "A cost can be up to a year old"), same: cents("small difference", 10_00), zone: z.string().refine((z) => z in zones, "Pick a time zone"),
});
export type Settings = z.infer<typeof Settings>;
export const Choose = z.object({ picked: z.enum(["cash", "insurance"], "Pick a till"), by: z.string({ error: "Write who decided" }).trim().min(1, "Write who decided").max(80), told: text(1000) });
export const Ask = z.object({ asked: z.enum(["cash", "insurance"], "Pick one of the two prices") });
