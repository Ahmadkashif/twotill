import { getLine } from "@/product/book";
import { Ask, type FillRow } from "@/product/model";
import { visitor } from "@/server/api";
import { Oops } from "@/server/errors";
import { scoped } from "@/server/scoped";

/** A patient says which of the two prices they would like. A person at the store still decides. */
export const POST = visitor<FillRow>("fill", async ({ visit, body }) => {
  const { asked } = await body(Ask), l = getLine({ id: visit.workspaceId, data: scoped(visit.workspaceId) }, visit.row.id);
  if (l.tills.no) throw new Oops(409, "The store is still working on this price. Please ask at the counter.");
  if (l.choice) throw new Oops(409, "The store has already filled this in. Please ask at the counter.");
  visit.update({ asked, asked_at: new Date().toISOString() });
  visit.record("Patient", "fill.asked", `${visit.row.rx}, ${asked}`);
  return { ok: true };
});
