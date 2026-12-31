import type { CostRow } from "@/product/model";
import { api } from "@/server/api";

export const DELETE = api(({ ws, params }) => {
  const old = ws.data.remove<CostRow>("cost", params.id!, "That cost");
  ws.record("cost.deleted", `${old.drug || old.ndc}, ${old.as_of}`, old);
});
