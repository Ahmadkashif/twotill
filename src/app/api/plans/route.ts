import { getPlans } from "@/product/book";
import { NewPlan, type PlanRow } from "@/product/model";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const GET = api(({ ws }) => ({ plans: getPlans(ws) }));
export const POST = api(async ({ ws, body }) => {
  const g = await body(NewPlan);
  if (getPlans(ws).some((p) => p.name.toLowerCase() === g.name.toLowerCase())) throw new Oops(409, `${g.name} is already on the list.`);
  const plan = ws.data.insert<PlanRow>("plan", g);
  ws.record("plan.added", plan.name);
  return { plan };
});
