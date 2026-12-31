import { addFill } from "@/product/book";
import { NewFill } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { assertRoom } from "@/server/plans";

export const POST = api(async ({ ws, body }) => {
  const g = await body(NewFill);
  assertRoom(ws.id, "fills");
  const fill = db().transaction(() => addFill(ws, g))();
  ws.record("fill.added", `${fill.rx}, ${fill.drug}`);
  return { fill };
});
