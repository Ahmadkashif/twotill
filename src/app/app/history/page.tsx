import type { Metadata } from "next";
import { history } from "@/server/audit";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "History" };
const words: Record<string, string> = { "price.saved": "saved the price rule", "plan.added": "added a plan", "plan.changed": "changed a plan", "plan.deleted": "deleted a plan", "fill.added": "added a fill", "fills.added": "brought in", "fill.changed": "changed a fill", "fill.deleted": "deleted a fill", "fill.asked": "asked for a price", "costs.added": "brought in costs", "nadac.added": "brought in public averages", "cost.deleted": "deleted a cost", "remits.added": "brought in remittances", "remits.deleted": "took out remittances", "choice.made": "wrote down a decision", "choice.undone": "took back a decision", "choice.deleted": "deleted a decision with its fill", "link.made": "made a link for the", "link.renewed": "replaced the link for the", "link.stopped": "switched off the link for the", "member.invited": "invited", "member.joined": "joined", "member.left": "removed", "member.role": "changed the role of", "workspace.created": "created the workspace", "workspace.renamed": "renamed the workspace", "workspace.exported": "exported everything" };

export default async function Page() {
  const ws = await pageWorkspace(), rows = history(ws.id, { count: 200 });
  return (
    <>
      <h1>History</h1>
      <p>The last 200 changes in this workspace. The full record is in the export.</p>
      {!rows.length && <p>Nothing has changed yet.</p>}
      <ul className="log plain">{rows.map((h) => <li key={h.id}><time dateTime={h.at}>{h.at.slice(0, 16).replace("T", " ")} UTC</time> {h.user_name} {words[h.action] ?? h.action.replace(".", " ")}{h.subject && `: ${h.subject}`}</li>)}</ul>
    </>
  );
}
