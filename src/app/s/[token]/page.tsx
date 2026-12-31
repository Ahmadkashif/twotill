import type { Metadata } from "next";
import { Do } from "@/client/account-forms";
import { sayDay } from "@/engine/days";
import { dollars } from "@/engine/money";
import { getLine } from "@/product/book";
import type { FillRow } from "@/product/model";
import { pageShare } from "@/server/page";
import { scoped } from "@/server/scoped";

export const metadata: Metadata = { title: "Two prices", robots: "noindex" };
/** What a patient sees: two prices and what they mean. No drug, no cost, nothing about the store's side. */
export default async function Page({ params }: PageProps<"/s/[token]">) {
  const { token } = await params, { row, workspaceId, workspaceName } = await pageShare<FillRow>("fill", token), l = getLine({ id: workspaceId, data: scoped(workspaceId) }, row.id), t = l.tills;
  return (
    <main className="patient">
      <p>{workspaceName}</p>
      <h1>Your prescription ending in {row.rx.slice(-4)}</h1>
      {t.no !== null ? <p>The store is still working on this price. Please ask at the counter.</p> : <>
        <p>{l.due ? "Due" : "Filled"} {sayDay(row.filled)}. You can use your insurance, or pay without it.</p>
        <div className="tills" data-less={t.less}><section className="till claim"><h2>On your insurance</h2><p className="price"><strong>{dollars(t.insurance.patient)}</strong></p>{!l.choice && <Do path={`/api/shared/${token}`} body={{ asked: "insurance" }}>Ask for this price</Do>}</section><section className="till cash"><h2>Without insurance</h2><p className="price"><strong>{dollars(t.cash.patient)}</strong></p>{!l.choice && <Do path={`/api/shared/${token}`} body={{ asked: "cash" }}>Ask for this price</Do>}</section></div>
        {l.choice ? <p role="status">The store has filled this in: {l.choice.picked === "cash" ? "without insurance" : "on your insurance"}.</p> : row.asked && <p role="status" className="note">You asked for the {row.asked === "cash" ? "price without insurance" : "insurance price"}. You can still change it.</p>}
        <h2>If you pay without insurance</h2><ul><li>It may not count toward your deductible or yearly limit.</li><li>Your plan won&apos;t check this drug against the others you take. Tell your pharmacist about everything you take.</li>{l.plan.kind === "medicare" && <li>You have Medicare Part D. Ask your plan first if it would accept the receipt and count it.</li>}</ul>
        <p className="small">Prices can change until you pick it up. Questions? Ask at the counter.</p></>}
    </main>
  );
}
