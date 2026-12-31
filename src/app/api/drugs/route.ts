import { api } from "@/server/api";
import { db } from "@/server/db";

/** The codes of the store's own drugs, so that the browser can pick their lines out of a very large public file. */
export const GET = api(({ ws }) => ({ codes: (db().prepare("select ndc from fill where workspace_id = ? union select ndc from cost where workspace_id = ? and source = 'own'").all(ws.id, ws.id) as { ndc: string }[]).map((r) => r.ndc) }));
