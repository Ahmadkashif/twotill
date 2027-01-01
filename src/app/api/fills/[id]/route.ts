import { changeFill, removeFill } from "@/product/book";
import { type FillRow, FillChange } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";

export const PATCH = api(async ({ ws, params, body }) => {
  const old = ws.data.get<FillRow>("fill", params.id!, "That fill"), g = await body(FillChange), fill = db().transaction(() => changeFill(ws, old.id, g))();
  ws.record("fill.changed", `${fill.rx}, ${fill.drug}`, old, fill);
  return { fill };
});
export const DELETE = api(({ ws, params }) => {
  db().transaction(() => {
    const { fill, choice } = removeFill(ws, params.id!);
    if (choice) ws.record("choice.deleted", `${fill.rx}, ${choice.picked}, decided by ${choice.decided_by}`, choice);
    ws.record("fill.deleted", `${fill.rx}, ${fill.drug}`, fill);
  })();
});
