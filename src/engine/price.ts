/** The store's own way to set a cash price. */
export type Step = {
  /** Fills that cost the store up to this many cents. Null covers everything above. */ upTo: number | null;
  /** Percent added to the cost */ markup: number;
  /** Cents added */ fee: number;
};
export type Rule = { steps: Step[]; /** Never less than this, in cents */ least: number; /** Round up to a multiple of this many cents */ round: number };

/**
 * The cash price for a fill that costs the store this much. A dearer fill never gets a lower price than a cheaper one:
 * past the edge of a step the price holds until the next step catches up.
 */
export function cashPrice(cost: number, rule: Rule): number {
  if (!rule.steps.length || rule.steps.at(-1)!.upTo !== null) throw new Error("The last step has to cover everything above");
  let price = rule.least;
  for (const s of rule.steps) {
    const past = s.upTo !== null && s.upTo < cost, c = past ? s.upTo! : cost;
    price = Math.max(price, c * (1 + s.markup / 100) + s.fee);
    if (!past) break;
  }
  return Math.ceil(price / rule.round - 1e-9) * rule.round;
}
