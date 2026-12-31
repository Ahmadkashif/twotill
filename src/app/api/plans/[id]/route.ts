import { getPlans } from "@/product/book";
import { PlanChange, type PlanRow } from "@/product/model";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<PlanRow>("plan", params.id!, "That plan"), g = await body(PlanChange);
  if (g.name && getPlans(ws).some((p) => p.id !== old.id && p.name.toLowerCase() === g.name!.toLowerCase())) throw new Oops(409, `There is already a plan called ${g.name}.`);
  const plan = ws.data.update<PlanRow>("plan", old.id, g);
  ws.record("plan.changed", plan.name, old, plan);
  return { plan };
});
export const DELETE = api(({ ws, params }) => {
  const old = ws.data.get<PlanRow>("plan", params.id!, "That plan");
  if (ws.data.list("fill", { where: { plan_id: old.id }, limit: 1 }).length) throw new Oops(409, `${old.name} has fills, so it can't be deleted.`);
  ws.data.remove("plan", old.id);
  ws.record("plan.deleted", old.name, old);
});
