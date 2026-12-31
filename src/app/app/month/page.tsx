import type { Metadata } from "next";
import Link from "next/link";
import { sayMonth, today } from "@/engine/days";
import { dollars } from "@/engine/money";
import { getSettings, month, span } from "@/product/book";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Month" };
const shift = (m: string, n: number) => { const d = new Date(`${m}-15T00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
const n = (x: number) => x.toLocaleString("en-US");
export default async function Page({ searchParams }: PageProps<"/app/month">) {
  const ws = await pageWorkspace(), q = await searchParams, now = today(getSettings(ws).zone).slice(0, 7), had = span(ws), m = typeof q.m === "string" && /^20\d{2}-(0[1-9]|1[0-2])$/.test(q.m) ? q.m : now, s = month(ws, m), d = s.kept - s.wouldHave, top = Math.max(1, ...s.plans.map((p) => p.shortBy)), last = `${m}-${new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate()}`;
  return (
    <>
      <div className="head-row"><h1>{sayMonth(m)}</h1><nav className="picks" aria-label="Month">{had.first && had.first.slice(0, 7) < m && <Link href={`/app/month?m=${shift(m, -1)}`}>{sayMonth(shift(m, -1))}</Link>}{m < now && <Link href={`/app/month?m=${shift(m, 1)}`}>{sayMonth(shift(m, 1))}</Link>}</nav></div>
      {!s.fills ? <p>No fills this month. <Link href="/app/add">Bring some in</Link></p> : <>
        <div className="month"><section className="till cash" aria-labelledby="pat"><h2 id="pat">Patients paid less by</h2><p className="price"><strong>{dollars(s.saved)}</strong></p><p>on {n(s.cash)} {s.cash === 1 ? "fill" : "fills"} that went in cash.</p></section>
          <section className="till claim" aria-labelledby="sto"><h2 id="sto">On those fills the store kept</h2><p className="price"><strong>{dollars(s.kept)}</strong></p><p>{s.cash ? <>On insurance it would have been about {dollars(s.wouldHave)}, so {d === 0 ? "the same" : `${dollars(Math.abs(d))} ${d > 0 ? "more" : "less"} in cash`}.</> : "Nothing went in cash yet."}</p></section></div>
        <p className="answer">Cash was less on {n(s.cheaper)} of the {n(s.compared)} fills we could compare, by {dollars(s.couldSave)} in all.</p>
        <p>{n(s.cash)} went in cash, {n(s.insurance)} stayed on insurance after a look, and {n(s.open)} have no decision. {n(s.medicaid)} Medicaid {s.medicaid === 1 ? "fill was" : "fills were"} not compared.{s.noAnswer > 0 && <> {n(s.noAnswer)} had a number missing.</>}</p>
        <section aria-labelledby="below"><h2 id="below">Claims that paid below cost, by plan</h2><p className="small">The copay and the plan&apos;s payment together, against the drug&apos;s cost. Later fees are not in it.</p>
          <ul className="plain below">{s.plans.map((p) => <li key={p.id}><h3>{p.name}</h3><p>{p.short ? <><strong>{dollars(p.shortBy)}</strong> short on {n(p.short)} of {n(p.fills)} fills</> : `None of ${n(p.fills)} fills`}</p><i style={{ width: `${(p.shortBy / top) * 100}%` }} />{p.short > 0 && <a href={`/api/appeals?plan=${p.id}&from=${m}-01&to=${last}`} download>Sheet for an appeal<span className="unseen"> for {p.name}</span></a>}</li>)}</ul></section></>}
    </>
  );
}
