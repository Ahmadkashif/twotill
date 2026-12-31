import type { Metadata } from "next";
import { Do } from "@/client/account-forms";
import { NadacBox, PasteBox } from "@/client/forms";
import { between, sayDay, today } from "@/engine/days";
import { getSettings } from "@/product/book";
import type { CostRow } from "@/product/model";
import { db } from "@/server/db";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Costs" };
const unit = (u: number) => `$${(u / 1e5).toFixed(5).replace(/0{1,3}$/, "")}`;
export default async function Page({ searchParams }: PageProps<"/app/costs">) {
  const ws = await pageWorkspace(), set = getSettings(ws), now = today(set.zone), q = await searchParams, find = typeof q.find === "string" ? q.find.trim() : "";
  const newest = db().prepare("select * from (select *, row_number() over (partition by ndc order by as_of desc) k from cost where workspace_id = ? and source = ?) where k = 1 and (? = '' or drug like ? or ndc like ?) order by drug, ndc limit 200");
  const like = `%${find.replace(/[%_-]/g, "")}%`, own = newest.all(ws.id, "own", find, like, like) as CostRow[], avg = new Map((db().prepare("select ndc, unit, max(as_of) as_of from cost where workspace_id = ? and source = 'nadac' group by ndc").all(ws.id) as CostRow[]).map((c) => [c.ndc, c])), old = own.filter((c) => between(c.as_of, now) > set.maxAge).length;
  return (
    <>
      <h1>What drugs cost you</h1>
      <p>Each fill uses the cost that stands on the claim. Without one it uses your list here, from the day closest to the fill. Costs older than {set.maxAge} days give no answer.</p>
      <div className="beside"><section aria-labelledby="own"><h2 id="own">Your cost list</h2><PasteBox kind="costs" day={now} /></section>
        <aside><h2>The public average</h2><p>NADAC is a federal average of what pharmacies in a survey paid. We use it only where you have no fresh cost of your own, and say so on the fill. It also goes beside your cost on the appeal sheet.</p><p>Download the current NADAC file from Medicaid&apos;s data site and open it here. It stays on your computer: we pick out the lines for your own drugs and keep only those.</p><NadacBox /></aside></div>
      <section aria-labelledby="list"><h2 id="list">Newest cost of each drug</h2>
        <form className="find" role="search"><label htmlFor="find">Find a drug or NDC</label><input id="find" name="find" defaultValue={find} maxLength={60} /><button className="quiet">Find</button></form>
        {old > 0 && <p className="note">{old} {old === 1 ? "is" : "are"} older than {set.maxAge} days.</p>}
        {own.length ? <div className="wide" tabIndex={0} role="region" aria-label="Costs"><table className="costs"><thead><tr><th scope="col">Drug</th><th scope="col">One unit</th><th scope="col">Public average</th><th scope="col">From</th><th scope="col"><span className="unseen">Delete</span></th></tr></thead><tbody>{own.map((c) => { const a = avg.get(c.ndc); return <tr key={c.id}><th scope="row">{c.drug || "No name"}<small>{c.ndc}</small></th><td>{unit(c.unit)}</td><td>{a ? unit(a.unit) : "None"}</td><td data-old={between(c.as_of, now) > set.maxAge || undefined}>{sayDay(c.as_of)}</td><td><Do path={`/api/costs/${c.id}`} method="DELETE" confirm={`Delete this cost of ${c.drug || c.ndc}?`}>Delete</Do></td></tr>; })}</tbody></table></div> : <p>{find ? "Nothing matches that." : "No costs yet. Paste your list above, or let your claims carry the cost."}</p>}
        {own.length === 200 && <p className="small">These are the first 200. Use the search to find others.</p>}</section>
    </>
  );
}
