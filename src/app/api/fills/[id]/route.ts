import { changeFill } from "@/product/book";
import { type FillRow, FillChange } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";

export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<FillRow>("fill", params.id!, "That fill"), g = await body(FillChange), fill = db().transaction(() => changeFill(ws, old.id, g))();
  ws.record("fill.changed", `${fill.rx}, ${fill.drug}`, old, fill);
  return { fill };
});
export const DELETE = api(({ ws, params }) => {
  const old = ws.data.remove<FillRow>("fill", params.id!, "That fill");
  ws.record("fill.deleted", `${old.rx}, ${old.drug}`, old);
});
