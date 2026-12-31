import { addDays, today } from "@/engine/days";
import { pdf, type Person, upload } from "./helpers";

export const now = today("America/New_York");
export const plan = (name: string, kind = "commercial") => ({ name, kind });
/** Cost $3.00, so the first rule's price is $10.50. The copay is $15.00. */
export const fill = (rx: string, more: object = {}) => ({ rx, filled: addDays(now, -1), ndc: "99999410001", drug: "Atorvastatin 20 mg tablet", qty: 90, plan: "SECRET-A", copay: 1500, planPays: 0, cost: 300, usual: 1050, controlled: false, ...more });
/** A plan with its kind set, and a fill on it that can be compared. */
export async function ready(p: Person, rx = "4410275", more: object = {}, kind = "commercial") {
  const all = (await p.ok("GET", "/api/plans")).plans as { name: string }[], name = (more as { plan?: string }).plan ?? "SECRET-A";
  if (!all.some((x) => x.name === name)) await p.ok("POST", "/api/plans", plan(name, kind));
  return (await p.ok("POST", "/api/fills", fill(rx, more))).fill as { id: string; plan_id: string; rx: string };
}
const cost = async (p: Person) => { await p.ok("POST", "/api/costs/import", { source: "own", rows: [{ ndc: "99999410001", drug: "SECRET-A", unit: 3300, asOf: now }] }); const { db } = await import("@/server/db"); return (db().prepare("select id from cost where workspace_id = ?").get(p.ws) as { id: string }).id; };

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/fills/[id]": { make: async (p) => `/api/fills/${(await ready(p)).id}`, change: { drug: "stolen" } },
  "/api/fills/[id]/choice": { make: async (p) => { const at = `/api/fills/${(await ready(p, "4410276")).id}/choice`; await p.ok("PUT", at, { picked: "cash", by: "SECRET-A", told: "" }); return at; }, change: { picked: "insurance", by: "stolen", told: "" } },
  "/api/fills/[id]/sheet": { make: async (p) => `/api/fills/${(await ready(p, "4410277")).id}/sheet` },
  "/api/plans/[id]": { make: async (p) => `/api/plans/${(await p.ok("POST", "/api/plans", plan("SECRET-A two"))).plan.id}`, change: { name: "stolen" } },
  "/api/plans/[id]/remits": { make: async (p) => `/api/plans/${(await p.ok("POST", "/api/plans", plan("SECRET-A three"))).plan.id}/remits` },
  "/api/costs/[id]": { make: async (p) => `/api/costs/${await cost(p)}` },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/shared/[token]", "/api/contact"];
