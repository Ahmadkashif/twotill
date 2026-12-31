import { randomUUID } from "node:crypto";
import { planNamed } from "@/product/book";
import { RemitLines } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";

export const POST = api(async ({ ws, body }) => {
  const { rows } = await body(RemitLines);
  const put = db().prepare("insert into remit (id, workspace_id, plan_id, rx, filled, said, paid) values (?, ?, ?, ?, ?, ?, ?) on conflict (workspace_id, plan_id, rx, filled) do update set said = excluded.said, paid = excluded.paid");
  db().transaction(() => { for (const r of rows) put.run(randomUUID(), ws.id, planNamed(ws, r.plan), r.rx, r.filled, r.said, r.paid); })();
  ws.record("remits.added", `${rows.length.toLocaleString("en-US")} lines`);
  return { added: rows.length };
});
