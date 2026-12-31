import type { PlanRow } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";

/** Takes out every remittance line of one plan, for a file that turned out wrong. */
export const DELETE = api(({ ws, params }) => {
  const plan = ws.data.get<PlanRow>("plan", params.id!, "That plan"), { changes } = db().prepare("delete from remit where workspace_id = ? and plan_id = ?").run(ws.id, plan.id);
  ws.record("remits.deleted", `${changes.toLocaleString("en-US")} lines, ${plan.name}`);
  return { deleted: changes };
});
