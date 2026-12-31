import type { Metadata } from "next";
import { Do } from "@/client/account-forms";
import { KindPick, PasteBox, PlanForm } from "@/client/forms";
import { ENOUGH } from "@/engine/fees";
import { getFees, getPlans } from "@/product/book";
import { db } from "@/server/db";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Plans" };
const pc = (r: number) => `${(r * 100).toFixed(1)}%`;
export default async function Page() {
  const ws = await pageWorkspace(), fee = getFees(ws), plans = getPlans(ws).sort((a, b) => +!!a.kind - +!!b.kind), used = new Map((db().prepare("select plan_id id, count(*) n from fill where workspace_id = ? group by plan_id").all(ws.id) as { id: string; n: number }[]).map((r) => [r.id, r.n]));
  return (
    <>
      <h1>Plans and what they take back</h1>
      <p>Say what kind each plan is. Medicaid fills are never compared with cash, and Medicare and other government plans carry their own cautions.</p>
      {plans.length ? <ul className="plain plans">{plans.map((p) => { const f = fee(p.id); return <li key={p.id} data-need={!p.kind || undefined}><h2>{p.name}</h2><div className="kind"><KindPick id={p.id} name={p.name} kind={p.kind} /></div>
        <p>{f.from === "plan" ? <><strong>{pc(f.rate)}</strong> taken back later, from {f.lines.toLocaleString("en-US")} lines. Eight in ten were between {pc(f.low)} and {pc(f.high)}.</> : f.from === "store" ? <>{f.lines ? `Only ${f.lines} ${f.lines === 1 ? "line" : "lines"}` : "No lines"} from this plan, and it takes {ENOUGH} to say something. Until then we use <strong>{pc(f.rate)}</strong>, the average of all your plans.</> : "No remittances yet, so no later fee is taken off."}</p>
        <p className="row"><span className="small">{(used.get(p.id) ?? 0).toLocaleString("en-US")} fills</span>{f.lines > 0 && <Do path={`/api/plans/${p.id}/remits`} method="DELETE" confirm={`Take out the ${f.lines} remittance lines of ${p.name}?`}>Take out its lines</Do>}{!used.get(p.id) && <Do path={`/api/plans/${p.id}`} method="DELETE" confirm={`Delete ${p.name}?`}>Delete</Do>}</p></li>; })}</ul> : <p>No plans yet. They come in with your claims, or you can add one below.</p>}
      <div className="beside"><section aria-labelledby="rem"><h2 id="rem">Bring in remittances</h2><PasteBox kind="remits" /></section>
        <aside><h2>What these lines are</h2><p>For each past claim: what the plan answered it would pay at the counter, and what it had paid once every later fee was taken.</p><p>From that we learn what share each plan takes back. Lines from the last 12 months count. The estimate says how many lines it rests on, and how far they spread.</p><p>If a fee comes as one sum for a whole quarter, spread it over that quarter&apos;s claims first.</p></aside></div>
      <section aria-labelledby="add"><h2 id="add">Add a plan by hand</h2><PlanForm /></section>
    </>
  );
}
