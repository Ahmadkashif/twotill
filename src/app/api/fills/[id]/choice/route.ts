import { choose, getLine } from "@/product/book";
import { Choose } from "@/product/model";
import { api } from "@/server/api";
import { Oops } from "@/server/errors";

export const PUT = api(async ({ ws, params, body }) => {
  const old = getLine(ws, params.id!), choice = choose(ws, old.fill.id, await body(Choose));
  ws.record("choice.made", `${old.fill.rx}, ${choice.picked}`, old.choice ?? undefined, choice);
  return { choice };
});
export const DELETE = api(({ ws, params }) => {
  const { fill, choice } = getLine(ws, params.id!);
  if (!choice) throw new Oops(404, "Nothing is decided on this fill.");
  ws.data.remove("choice", choice.id);
  ws.record("choice.undone", fill.rx, choice);
});
