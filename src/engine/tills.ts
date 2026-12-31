import type { Fee } from "./fees.ts";
import { cashPrice, type Rule } from "./price.ts";

export type PlanKind = "commercial" | "medicare" | "medicaid" | "othergov";
/** Money in cents, for the whole fill. */
export type Fill = {
  copay: number | null;
  planPays: number | null;
  cost: number | null;
  /** Days since the cost was true. Null when it came with the claim itself. */
  costAge: number | null;
  /** The usual and customary price that went out on the claim */
  usual: number | null;
  /** Null when nobody has said yet what kind of plan it is */
  kind: PlanKind | null;
  controlled?: boolean;
};
/** Why there is no answer */
export type Why = "medicaid" | "noKind" | "noCopay" | "noPlanPays" | "noCost" | "oldCost";
export type Caution = "usual" | "deductible" | "check" | "medicare" | "othergov" | "controlled" | "cashLoss" | "claimLoss" | "noFees" | "storeFees";
export type Insurance = {
  patient: number;
  /** The fee we expect the plan to take back later */ later: number;
  /** After the cost and that fee */ keeps: number;
  /** What the store keeps when the fee is at the high or low end of what it has been */ worst: number; best: number;
};
export type Answer = {
  no: null;
  insurance: Insurance;
  cash: { patient: number; keeps: number };
  /** What the patient saves in cash. Below zero when insurance is less. */ saves: number;
  less: "cash" | "insurance" | "same";
  cautions: Caution[];
};
export type Tills = { no: Why } | Answer;
export type Limits = { /** A cost older than this many days gives no answer */ maxAge: number; /** Differences up to this many cents count as the same */ same: number };

export function tills(f: Fill, rule: Rule, fee: Fee, lim: Limits): Tills {
  // Medicaid comes first, so that no missing number can lead to a comparison.
  if (f.kind === "medicaid") return { no: "medicaid" };
  if (!f.kind) return { no: "noKind" };
  if (f.copay === null) return { no: "noCopay" };
  if (f.planPays === null) return { no: "noPlanPays" };
  if (f.cost === null) return { no: "noCost" };
  if (f.costAge !== null && f.costAge > lim.maxAge) return { no: "oldCost" };

  const { copay, planPays, cost } = f, price = cashPrice(cost, rule);
  const back = (rate: number) => Math.round(Math.max(0, planPays) * rate), before = copay + planPays - cost;
  const insurance = { patient: copay, later: back(fee.rate), keeps: before - back(fee.rate), worst: before - back(fee.high), best: before - back(fee.low) };
  const cash = { patient: price, keeps: price - cost };
  const saves = copay - price, less = Math.abs(saves) <= lim.same ? "same" : saves > 0 ? "cash" : "insurance";

  const cautions: Caution[] = [];
  if (f.usual !== null && price < f.usual) cautions.push("usual");
  if (less === "cash") {
    cautions.push("deductible", "check");
    if (f.kind === "medicare") cautions.push("medicare");
    if (f.kind === "othergov") cautions.push("othergov");
    if (f.controlled) cautions.push("controlled");
  }
  if (cash.keeps < 0) cautions.push("cashLoss");
  if (insurance.keeps < 0) cautions.push("claimLoss");
  if (planPays > 0 && fee.from === "none") cautions.push("noFees");
  if (planPays > 0 && fee.from === "store") cautions.push("storeFees");
  return { no: null, insurance, cash, saves, less, cautions };
}
/** What the claim itself fell short of the cost, before any later fee. Null when it covered the cost or a number is missing. */
export const shortBy = (f: Pick<Fill, "copay" | "planPays" | "cost">): number | null => {
  if (f.copay === null || f.planPays === null || f.cost === null) return null;
  const short = f.cost - f.copay - f.planPays;
  return short > 0 ? short : null;
};
