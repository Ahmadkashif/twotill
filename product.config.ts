/** Everything a product changes first. Safe to import anywhere: no secrets here. */
export type Limits = { members: number; storageMb: number } & Record<string, number>;
export type Plan = {
  id: string;
  name: string;
  /** Shown to buyers. The amount charged is set in Stripe under the price id. */
  monthly: number;
  currency: string;
  /** Name of the environment variable that holds the Stripe price id. */
  stripePriceEnv?: string;
  limits: Limits;
};

export const product = {
  name: "Twotill",
  /** Short, lower case. Used for cookies and file names. */
  slug: "twotill",
  port: 5210,
  trialDays: 14,
  /** What a new workspace gets during its trial, and what a sample workspace gets. */
  trial: { id: "trial", name: "Free trial", monthly: 0, currency: "USD", limits: { members: 5, storageMb: 200, fills: 20000 } } as Plan,
  plans: [
    { id: "store", name: "Store", monthly: 129, currency: "USD", stripePriceEnv: "STRIPE_PRICE_STORE", limits: { members: 5, storageMb: 1000, fills: 100000 } },
    { id: "busy", name: "Busy store", monthly: 199, currency: "USD", stripePriceEnv: "STRIPE_PRICE_BUSY", limits: { members: 20, storageMb: 5000, fills: 300000 } },
  ] as Plan[],
  uploads: {
    maxMb: 20,
    /** Checked against the bytes of the file, not its name. */
    types: ["application/pdf", "image/png", "image/jpeg", "image/webp", "text/csv", "text/plain",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  },
};
