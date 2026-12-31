import { randomUUID } from "node:crypto";
import { CostLines } from "@/product/model";
import { api } from "@/server/api";
import { db } from "@/server/db";

/** A drug's cost on a day that is already there is replaced, so a corrected list can simply be sent again. */
export const POST = api(async ({ ws, body }) => {
  const { rows, source } = await body(CostLines);
  const put = db().prepare("insert into cost (id, workspace_id, ndc, drug, unit, as_of, source) values (?, ?, ?, ?, ?, ?, ?) on conflict (workspace_id, ndc, source, as_of) do update set unit = excluded.unit, drug = excluded.drug");
  db().transaction(() => { for (const r of rows) put.run(randomUUID(), ws.id, r.ndc, r.drug, r.unit, r.asOf, source); })();
  ws.record(source === "own" ? "costs.added" : "nadac.added", `${rows.length.toLocaleString("en-US")} ${rows.length === 1 ? "drug" : "drugs"}`);
  return { added: rows.length };
});
