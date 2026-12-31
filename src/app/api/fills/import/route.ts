import { putFill } from "@/product/book";
import { FillLines } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";
import { assertRoom } from "@/server/plans";

/** The same day can be sent again. Fills with a decision on them stay as they are. */
export const POST = api(async ({ ws, body }) => {
  const { rows } = await body(FillLines), n = { added: 0, replaced: 0, kept: 0 };
  db().transaction(() => { for (const r of rows) n[putFill(ws, r)]++; if (n.added) assertRoom(ws.id, "fills", { adding: 0 }); })();
  ws.record("fills.added", `${rows.length.toLocaleString("en-US")} fills`);
  return n;
});
