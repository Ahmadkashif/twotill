import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do, ShareLink } from "@/client/account-forms";
import { DecideForm, FillForm } from "@/client/forms";
import { inWords, Tills } from "@/client/tills";
import { sayDay, today } from "@/engine/days";
import { dollars } from "@/engine/money";
import { fillRemoval, getLine, getPlans, getSettings } from "@/product/book";
import { type FillRow, kinds, says, whys } from "@/product/model";
import { pageWorkspace } from "@/server/page";
import { getShare } from "@/server/share";

export const metadata: Metadata = { title: "One fill" };
const hyphens = (n: string) => `${n.slice(0, 5)}-${n.slice(5, 9)}-${n.slice(9)}`;

export default async function Page({ params }: PageProps<"/app/fills/[id]">) {
  const ws = await pageWorkspace(), { id } = await params;
  if (!ws.data.find<FillRow>("fill", id)) notFound();
  const { fill, plan, priced, fee, tills: t, choice, due } = getLine(ws, id), set = getSettings(ws), words = t.no === null ? inWords(t) : null, del = fillRemoval(ws, fill, choice);
  const cost = priced.from === "fill" ? "The drug cost came with this fill." : priced.from === "own" ? `The drug cost is from your list of ${sayDay(priced.asOf!)}.` : priced.from === "nadac" ? `The drug cost is the public average (NADAC) of ${sayDay(priced.asOf!)}, not your own.` : "";
  const back = fee.from === "plan" ? `${plan.name} took back ${(fee.rate * 100).toFixed(1)}% of what it said it would pay, over ${fee.lines.toLocaleString("en-US")} remittance lines. Eight in ten lines were between ${(fee.low * 100).toFixed(1)}% and ${(fee.high * 100).toFixed(1)}%. This is an estimate.` : fee.from === "store" ? `The later fee is ${(fee.rate * 100).toFixed(1)}%, the average of all your plans.` : "";
  return (
    <>
      <p className="back"><Link href="/app">All fills</Link></p>
      <h1>{fill.drug}</h1>
      <p className="facts">Prescription {fill.rx}. Quantity {fill.qty.toLocaleString("en-US")}. {plan.name}{plan.kind ? `, ${kinds[plan.kind].toLowerCase().replace("medicare part d", "Medicare Part D").replace("medicaid", "Medicaid").replace("tricare", "TRICARE")}` : ""}. {due ? "Due" : "Filled"} {sayDay(fill.filled)}.</p>
      {t.no === null ? <>
        <p className="answer">{words![0]}<br /><span>{words![1]}</span></p>
        <Tills a={t} planPays={fill.plan_pays!} cost={priced.cost!} range={fee.from !== "none"} />
        <p className="small">{cost} {t.insurance.later > 0 && back}</p>
        <div className="under">
          <section className="decide" aria-labelledby="dec"><h2 id="dec">{choice ? "What was decided" : "Your decision"}</h2>
            {fill.asked && !choice && <p className="note">By the link, the patient asked for the {fill.asked} price.</p>}
            {choice && <div className="made"><p><strong>{choice.picked === "cash" ? "In cash" : "On insurance"}</strong>, by {choice.decided_by} on {sayDay(choice.decided_on)}.</p><p className="small">At that time: copay {dollars(choice.copay)}, cash {dollars(choice.cash_price)}, drug cost {dollars(choice.cost)}. The store kept {dollars(choice.claim_keeps)} on insurance or {dollars(choice.cash_keeps)} in cash.</p></div>}
            <DecideForm key={choice?.id ?? "new"} fill={fill.id} choice={choice} asked={fill.asked} me={ws.sample ? "" : ws.userName} />
            {choice && <Do path={`/api/fills/${fill.id}/choice`} method="DELETE" confirm="Take this decision back?">Take it back</Do>}</section>
          <section aria-labelledby="know"><h2 id="know">Before you decide</h2><ul className="plain cautions">{t.cautions.map((c) => <li key={c} data-loud={["usual", "medicare", "othergov"].includes(c) || undefined}>{says[c]}</li>)}{!t.cautions.length && <li>Nothing stands out on this fill.</li>}</ul>
            <h2>For the patient</h2><p>The sheet and the link show the two prices and what each one means. They don&apos;t show your cost or what you keep. The link leaves the drug out too.</p>
            <p><a className="button quiet" href={`/api/fills/${fill.id}/sheet`} download>Print the two prices (PDF)</a></p>
            {!choice && <ShareLink kind="fill" id={fill.id} link={getShare(ws, "fill", fill.id)} />}</section>
        </div>
      </> : <div className="none"><h2>{whys[t.no][0]}</h2><p>{whys[t.no][1]}</p>{t.no === "noKind" && <p><Link className="button" href="/app/plans">Mark {plan.name}</Link></p>}{["noCost", "oldCost"].includes(t.no) && <p><Link className="button" href="/app/costs">Go to costs</Link></p>}</div>}
      <details className="numbers" open={["noCopay", "noPlanPays", "noCost", "oldCost"].includes(t.no ?? "")}><summary>Change the numbers</summary>
        {choice ? <p>A decision is written on this fill with these numbers. Take it back first.</p> : <FillForm key={fill.id} fill={{ ...fill, ndc: hyphens(fill.ndc) }} plan={plan.name} plans={getPlans(ws).map((p) => p.name)} day={today(set.zone)} />}
        {del.blocked ? <p>{del.blocked}</p> : <Do path={`/api/fills/${fill.id}`} method="DELETE" confirm={del.ask} then="/app">Delete this fill</Do>}</details>
    </>
  );
}
