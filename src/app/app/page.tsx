import type { Metadata } from "next";
import Link from "next/link";
import { addDays, sayDay, today } from "@/engine/days";
import { dollars } from "@/engine/money";
import { cheaper, getLines, getPlans, getSettings, type Line, ruleSet, saving, span } from "@/product/book";
import { whys } from "@/product/model";
import { db } from "@/server/db";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Fills" };
const spans = { due: "Due soon", "1": "Today", "7": "Last 7 days", "30": "Last 30 days", "90": "Last 90 days" } as const;
const shows = { cash: "Cash is less", short: "Paid below cost", missing: "No answer yet", all: "All fills" } as const;
type Days = keyof typeof spans; type Show = keyof typeof shows;
const fits: Record<Show, (l: Line) => boolean> = { cash: cheaper, short: (l) => !!l.short, missing: (l) => l.tills.no !== null && l.tills.no !== "medicaid", all: () => true };
const order: Record<Show, (a: Line, b: Line) => number> = { cash: (a, b) => +!!a.choice - +!!b.choice || saving(b) - saving(a), short: (a, b) => b.short! - a.short!, missing: () => 0, all: () => 0 };

function Row({ l, show }: { l: Line; show: Show }) {
  const t = l.tills, half = t.no === null ? t.cash.keeps - t.insurance.keeps : 0;
  return <li><p className="what"><Link href={`/app/fills/${l.fill.id}`}>{l.fill.drug}</Link><span>{l.fill.rx}, {l.plan.name}, {l.due ? "due " : ""}{sayDay(l.fill.filled)}</span></p>
    {show === "short" ? <><p className="pair"><span data-till="claim"><small>Paid in all</small>{dollars(l.fill.copay! + l.fill.plan_pays!)}</span><span><small>Drug cost</small>{dollars(l.priced.cost!)}</span></p><p className="gap"><strong>{dollars(l.short!)} short</strong></p></>
      : t.no !== null ? <p className="no">{whys[t.no][0]}</p>
      : <><p className="pair"><span data-till="claim"><small>Insurance</small>{dollars(t.insurance.patient)}</span><span data-till="cash"><small>Cash</small>{dollars(t.cash.patient)}</span></p>
        <p className="gap"><strong>{t.less === "same" ? "About the same" : `${dollars(Math.abs(t.saves))} less ${t.less === "cash" ? "in cash" : "on insurance"}`}</strong><span>Store keeps {half === 0 ? "the same" : `${dollars(Math.abs(half))} ${half > 0 ? "more" : "less"}`} in cash</span></p></>}
    <p className="state">{l.choice ? `${l.choice.picked === "cash" ? "Cash" : "Insurance"}, ${l.choice.decided_by}` : l.fill.asked ? `Patient asks for ${l.fill.asked}` : t.no === null && t.less === "cash" ? "Open" : ""}</p></li>;
}

export default async function Page({ searchParams }: PageProps<"/app">) {
  const ws = await pageWorkspace(), q = await searchParams, had = span(ws), now = today(getSettings(ws).zone);
  const costs = (db().prepare("select count(*) n from cost where workspace_id = ?").get(ws.id) as { n: number }).n, plans = getPlans(ws), unmarked = plans.filter((p) => !p.kind).length;
  const steps: [boolean, string, string, string][] = [[ruleSet(ws), "/app/price", "Set your cash price rule", "What you add to your cost, and your lowest price."], [costs > 0, "/app/costs", "Bring in your cost list", "Skip it if your claims carry the cost."], [had.n > 0, "/app/add", "Bring in a day of claims", "Paste them, or add one by hand."], [plans.length > 0 && !unmarked, "/app/plans", "Say what kind each plan is", "Medicaid is never compared with cash."]];
  const start = <ol className="start">{steps.map(([done, href, t, more]) => <li key={href} data-done={done || undefined}><Link href={href}>{t}</Link><span>{done ? "Done" : more}</span></li>)}</ol>;
  if (!had.n) return <><h1>Set up your two tills</h1><p>Four short steps. After the third you can see your own fills side by side.</p>{start}</>;

  const asked = typeof q.days === "string" && q.days in spans ? (q.days as Days) : null;
  // An old file should not open on an empty page.
  const days: Days = asked ?? (had.last! >= addDays(now, -6) && had.first! <= now ? "7" : had.first! > now ? "due" : had.last! >= addDays(now, -29) ? "30" : "90");
  const lines = days === "due" ? getLines(ws, addDays(now, 1), addDays(now, 120)) : getLines(ws, addDays(now, 1 - +days), now);
  // With nothing to offer in cash yet, open on what is still missing.
  const show = (typeof q.show === "string" && q.show in shows ? q.show : !lines.some(cheaper) && lines.some(fits.missing) ? "missing" : "cash") as Show;
  const found = lines.filter(fits[show]).sort(order[show]), many = Math.min(2000, Math.max(60, Number(q.n) || 60)), less = lines.filter(cheaper), blank = lines.filter(fits.missing).length, open = less.filter((l) => !l.choice), at = (s: Show, d: Days) => `/app?show=${s}&days=${d}`;
  return (
    <>
      <h1>{days === "due" ? "Refills due" : "Fills"}</h1>
      {unmarked > 0 && <p className="note"><Link href="/app/plans">{unmarked === 1 ? "One plan has" : `${unmarked} plans have`} no kind yet.</Link> {unmarked === 1 ? "Its" : "Their"} fills are not compared until you say.</p>}
      {!ruleSet(ws) && <p className="note"><Link href="/app/price">Set your cash price rule.</Link> Until then these cash prices come from the rule we start everyone with.</p>}
      <nav className="picks" aria-label="Which days">{(Object.keys(spans) as Days[]).map((d) => <Link key={d} href={at(show, d)} aria-current={d === days ? "page" : undefined}>{spans[d]}</Link>)}</nav>
      <p className="answer">{less.length ? <>Cash is less for the patient on {less.length.toLocaleString("en-US")} of {lines.length.toLocaleString("en-US")} fills. {open.length ? `${open.length.toLocaleString("en-US")} still open.` : "All of them are decided."}</> : lines.length ? blank === lines.length ? "None of these fills has an answer yet." : `Cash is less on none of these ${lines.length.toLocaleString("en-US")} fills.${blank ? ` ${blank.toLocaleString("en-US")} have no answer yet.` : ""}` : "No fills on these days."}</p>
      {!lines.length && <p>Your fills run from {sayDay(had.first!)} to {sayDay(had.last!)}. <Link href="/app/add">Bring in more</Link></p>}
      {lines.length > 0 && <nav className="tabs" aria-label="Which fills">{(Object.keys(shows) as Show[]).map((s) => <Link key={s} href={at(s, days)} aria-current={s === show ? "page" : undefined}>{shows[s]} <b>{lines.filter(fits[s]).length.toLocaleString("en-US")}</b></Link>)}</nav>}
      {show === "short" && found.length > 0 && <p className="row"><span>What the claim paid in all didn&apos;t cover the drug. Later fees are not in it.</span> <a className="button quiet" download href={`/api/appeals?from=${days === "due" ? addDays(now, 1) : addDays(now, 1 - +days)}&to=${days === "due" ? addDays(now, 120) : now}`}>Download for appeals (CSV)</a></p>}
      {days === "due" && lines.length > 0 && <p className="small">For a refill to come, the copay and payment are what you brought in, often the last fill&apos;s. The plan may answer differently on the day.</p>}
      {lines.length > 0 && !found.length && <p>{({ cash: "Insurance is less, or the same, on every fill we could compare.", short: "Every claim here covered the drug's cost.", missing: "Every fill here has its numbers.", all: "" })[show]}</p>}
      <ul className="plain fills" data-show={show}>{found.slice(0, many).map((l) => <Row key={l.fill.id} l={l} show={show} />)}</ul>
      {found.length > many && <p><Link className="button quiet" href={`${at(show, days)}&n=${many * 2}`} scroll={false}>Show more</Link> <span className="small">{many} of {found.length.toLocaleString("en-US")}</span></p>}
    </>
  );
}
