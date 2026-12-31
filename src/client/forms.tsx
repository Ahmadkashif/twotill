"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { cents, dollars, ndc } from "@/engine/money";
import { nadacReader } from "@/engine/nadac";
import { cashPrice, type Rule } from "@/engine/price";
import type { PlanKind } from "@/engine/tills";
import { type ChoiceRow, type FillRow, kinds, type Settings, type Till, zones } from "@/product/model";
import { check, columns, type Kind, read, type Row, toCosts, toFills, toRemits } from "@/product/paste";
import { Field, Form } from "./form";
import { send } from "./send";

export function Choice({ label, name, options, value, hint, onPick }: { label: string; name: string; options: [string, string][]; value?: string; hint?: string; onPick?: (v: string) => void }) {
  const id = useId();
  return <p data-part="field"><label htmlFor={id}>{label}</label><select id={id} name={name} defaultValue={value} aria-describedby={hint ? `${id}-h` : undefined} onChange={onPick && ((e) => onPick(e.target.value))}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>{hint && <small id={`${id}-h`}>{hint}</small>}</p>;
}
const plain = (c: number | null | undefined) => (c === null || c === undefined ? "" : (c / 100).toFixed(2));
const money = (s: string | undefined, what: string) => { if (!s?.trim()) return null; const c = cents(s); if (c === null) throw new Error(`"${s}" is not an amount in dollars. Check the ${what}.`); return c; };
const must = (s: string | undefined, what: string) => { const c = money(s, what); if (c === null) throw new Error(`Give the ${what}.`); return c; };
const count = (n: number) => n.toLocaleString("en-US");

export function FillForm({ fill, plan, plans, day }: { fill?: FillRow; plan?: string; plans: string[]; day: string }) {
  const router = useRouter(), list = useId();
  return (
    <Form button={fill ? "Save numbers" : "Add fill"} className="cols" action={async (v) => {
      const code = ndc(v.ndc!); if (!code) throw new Error("Give the drug code with its hyphens, or as 11 digits.");
      const body = { rx: v.rx, filled: v.filled, ndc: code, drug: v.drug, qty: Number(v.qty!.replace(/,/g, "")), plan: v.plan, copay: money(v.copay, "copay"), planPays: money(v.planPays, "plan's payment"), cost: money(v.cost, "cost"), usual: money(v.usual, "usual price"), controlled: v.controlled === "yes" };
      if (fill) { await send(`/api/fills/${fill.id}`, body, "PATCH"); router.refresh(); return "Saved."; }
      const out = await send<{ fill: FillRow }>("/api/fills", body); router.push(`/app/fills/${out.fill.id}`);
    }}>
      <Field label="Prescription number" name="rx" maxLength={22} defaultValue={fill?.rx} hint="No patient names, here or anywhere." />
      <Field label="Fill date" name="filled" type="date" max="9999-12-31" defaultValue={fill?.filled ?? day} hint="A day to come is fine for a refill that is due." />
      <Field label="Plan" name="plan" maxLength={80} defaultValue={plan} list={list} /><datalist id={list}>{plans.map((p) => <option key={p} value={p} />)}</datalist>
      <Field label="Drug" name="drug" maxLength={120} defaultValue={fill?.drug} />
      <Field label="NDC" name="ndc" maxLength={14} defaultValue={fill?.ndc} placeholder="99999-4100-01" />
      <Field label="Quantity" name="qty" inputMode="decimal" defaultValue={fill?.qty} />
      <Field label="Copay" name="copay" inputMode="decimal" required={false} defaultValue={plain(fill?.copay)} placeholder="15.00" />
      <Field label="Plan pays" name="planPays" required={false} defaultValue={plain(fill?.plan_pays)} placeholder="0.00" hint="Below zero if the plan takes money." />
      <Field label="Your cost for this fill" name="cost" inputMode="decimal" required={false} defaultValue={plain(fill?.cost)} hint="Leave empty to use your cost list." />
      <Field label="Usual and customary price on the claim" name="usual" inputMode="decimal" required={false} defaultValue={plain(fill?.usual)} />
      <Choice label="Controlled drug" name="controlled" value={fill?.controlled ? "yes" : "no"} options={[["no", "No"], ["yes", "Yes, schedule II to V"]]} />
    </Form>
  );
}

export function DecideForm({ fill, choice, asked, me }: { fill: string; choice: ChoiceRow | null; asked: "" | Till; me: string }) {
  const router = useRouter(), [picked, setPicked] = useState<Till | "">(choice?.picked ?? asked);
  return (
    <Form button={choice ? "Save changes" : "Write it down"} action={async (v) => { if (!picked) throw new Error("Pick a till first."); await send(`/api/fills/${fill}/choice`, { picked, by: v.by, told: v.told }, "PUT"); router.refresh(); return "Written down."; }}>
      <fieldset className="pick-till"><legend>Which way does this fill go?</legend>{([["insurance", "On insurance"], ["cash", "In cash"]] as const).map(([k, t]) => <label key={k} data-till={k}><input type="radio" name="picked" value={k} checked={picked === k} onChange={() => setPicked(k)} />{t}</label>)}</fieldset>
      <Field label="Decided by" name="by" maxLength={80} defaultValue={choice?.decided_by ?? me} />
      <Field label="What the patient was told" name="told" maxLength={1000} required={false} defaultValue={choice?.told} hint="Please leave names and conditions out." />
    </Form>
  );
}

export function KindPick({ id, name, kind }: { id: string; name: string; kind: PlanKind | null }) {
  const router = useRouter(), [say, setSay] = useState(""), [error, setError] = useState("");
  return <><label className="unseen" htmlFor={`k-${id}`}>Kind of plan, {name}</label><select id={`k-${id}`} defaultValue={kind ?? ""} data-need={!kind || undefined} onChange={async (e) => { setError(""); setSay(""); try { await send(`/api/plans/${id}`, { kind: e.target.value }, "PATCH"); setSay("Saved."); router.refresh(); } catch (x) { setError((x as Error).message); } }}>{!kind && <option value="" disabled>Pick a kind</option>}{Object.entries(kinds).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select><span role="status" className="small">{say}</span><span role="alert" className="problem">{error}</span></>;
}
export function PlanForm() {
  const router = useRouter();
  return <Form button="Add plan" className="cols" action={async (v, f) => { await send("/api/plans", { name: v.name, kind: v.kind }); f.reset(); router.refresh(); return `${v.name} is on the list.`; }}><Field label="Plan name" name="name" maxLength={80} hint="As it stands on your claims." /><Choice label="Kind" name="kind" options={Object.entries(kinds)} /></Form>;
}

type StepText = { upTo: string; markup: string; fee: string };
/** The price rule, with what it does to five real fills shown as you type. */
export function RuleForm({ settings, examples, first }: { settings: Settings; examples: [drug: string, cost: number][]; first?: boolean }) {
  const router = useRouter(), id = useId();
  const [steps, setSteps] = useState<StepText[]>(settings.steps.map((s) => ({ upTo: s.upTo === null ? "" : plain(s.upTo), markup: String(s.markup), fee: plain(s.fee) }))), [least, setLeast] = useState(plain(settings.least)), [round, setRound] = useState(settings.round as number);
  const rule = (): Rule => ({ steps: steps.map((s, k) => { const markup = Number(s.markup.replace(/[%\s]/g, "") || NaN); if (!Number.isFinite(markup)) throw new Error(`Step ${k + 1}: give the percent to add.`); return { upTo: k === steps.length - 1 ? null : must(s.upTo, `top of step ${k + 1}`), markup, fee: must(s.fee, `fee of step ${k + 1}`) }; }), least: must(least, "lowest price"), round });
  let now: Rule | null = null, why = ""; try { now = rule(); } catch (e) { why = (e as Error).message; }
  const set = (k: number, more: Partial<StepText>) => setSteps(steps.map((s, i) => (i === k ? { ...s, ...more } : s)));
  return (
    <div className="rule">
      <Form button="Save price rule" action={async (v) => { await send("/api/rule", { ...rule(), maxAge: Number(v.maxAge), same: must(v.same, "small difference"), zone: v.zone }, "PUT"); router.refresh(); if (first) router.push("/app"); return "Saved. Open fills use it now."; }}>
        <fieldset><legend>Start from what the fill costs you</legend>
          <ol className="steps plain">{steps.map((s, k) => { const last = k === steps.length - 1, one = steps.length === 1; return <li key={k}>
            <label>{last ? <span>{one ? "Every fill" : `Over $${steps[k - 1]!.upTo || "0"}`}</span> : <><span>Cost up to $</span><input value={s.upTo} inputMode="decimal" onChange={(e) => set(k, { upTo: e.target.value })} /></>}</label>
            <label><span>Add %</span><input value={s.markup} inputMode="decimal" onChange={(e) => set(k, { markup: e.target.value })} /></label><label><span>And $</span><input value={s.fee} inputMode="decimal" onChange={(e) => set(k, { fee: e.target.value })} /></label>
            {!last && <button type="button" className="quiet" onClick={() => setSteps(steps.filter((_, i) => i !== k))}>Remove<span className="unseen"> step {k + 1}</span></button>}</li>; })}</ol>
          {steps.length < 8 && <button type="button" className="quiet" onClick={() => setSteps([...steps.slice(0, -1), { ...steps.at(-1)!, upTo: "" }, steps.at(-1)!])}>Add a step</button>}</fieldset>
        <div className="cols"><p data-part="field"><label htmlFor={`${id}-l`}>Lowest price, in dollars</label><input id={`${id}-l`} value={least} inputMode="decimal" onChange={(e) => setLeast(e.target.value)} /></p>
          <p data-part="field"><label htmlFor={`${id}-r`}>Round up to</label><select id={`${id}-r`} value={round} onChange={(e) => setRound(+e.target.value)}>{[[1, "The cent"], [5, "5 cents"], [25, "25 cents"], [50, "50 cents"], [100, "The dollar"]].map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></p></div>
        <details open={first}><summary>Limits and time zone</summary><Field label="A cost is too old after, in days" name="maxAge" inputMode="numeric" defaultValue={settings.maxAge} hint="Older costs give no answer." /><Field label="Call two prices the same when they differ by up to, in dollars" name="same" inputMode="decimal" defaultValue={plain(settings.same)} /><Choice label="Time zone" name="zone" value={settings.zone} options={Object.entries(zones)} /></details>
      </Form>
      <section className="five" aria-labelledby={`${id}-f`}><h2 id={`${id}-f`}>What it does to {examples.length} fills</h2>{now ? <table><thead><tr><th scope="col">Fill</th><th scope="col">Costs you</th><th scope="col">Cash price</th></tr></thead><tbody>{examples.map(([d, c]) => <tr key={d}><th scope="row">{d}</th><td>{dollars(c)}</td><td><strong>{dollars(cashPrice(c, now))}</strong></td></tr>)}</tbody></table> : <p role="status">{why}</p>}<p className="small">Send this same price as your usual and customary price on claims. If the claim says more than you really charge, a plan may ask for the difference back.</p></section>
    </div>
  );
}

const what: Record<Kind, { one: string; many: string; label: string; example: string; path: string }> = {
  claims: { one: "fill", many: "fills", label: "Paste claims, or refills that are due", path: "/api/fills/import", example: "rx, date, ndc, drug, qty, plan, copay, plan pays, cost, usual, controlled\n4410275, 2026-03-14, 99999-4100-01, Atorvastatin 20 mg, 90, Tallgrass Commercial, 15.00, 0.00, 2.79, 19.00, no" },
  costs: { one: "cost", many: "costs", label: "Paste your cost list", path: "/api/costs/import", example: "ndc, drug, unit cost\n99999-4100-01, Atorvastatin 20 mg, 0.031" },
  remits: { one: "line", many: "lines", label: "Paste remittance lines", path: "/api/remits/import", example: "rx, date, plan, said, paid\n4300001, 2026-01-05, Tallgrass Commercial, 42.10, 38.55" },
};
/** Paste or open a file, correct the rows that could not be read, then add them all at once. */
export function PasteBox({ kind, day = "" }: { kind: Kind; day?: string }) {
  const router = useRouter(), id = useId(), w = what[kind], cols = columns[kind];
  const [text, setText] = useState(""), [rows, setRows] = useState<Row[] | null>(null), [on, setOn] = useState(day), [say, setSay] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const bad = rows?.filter((r) => r.problem).length ?? 0;
  const look = (t: string) => { setSay(""); const out = read(kind, t, on); setError(out.refused || (out.rows.length ? "" : "There is nothing to read yet.")); setRows(out.rows.length ? out.rows : null); };
  const keep = (left: Row[]) => setRows(left.length ? check(kind, left) : null);
  async function add() {
    setBusy(true); setError("");
    try {
      const all = kind === "claims" ? toFills(rows!) : kind === "costs" ? toCosts(rows!) : toRemits(rows!); let kept = 0, replaced = 0;
      for (let k = 0; k < all.length; k += 4000) { const n = await send<{ kept?: number; replaced?: number }>(w.path, { rows: all.slice(k, k + 4000), ...(kind === "costs" ? { source: "own" } : {}) }); kept += n.kept ?? 0; replaced += n.replaced ?? 0; }
      setSay(`Added ${count(all.length - kept - replaced)} ${all.length - kept - replaced === 1 ? w.one : w.many}.${replaced ? ` ${count(replaced)} took the place of the same prescription and day.` : ""}${kept ? ` ${count(kept)} already had a decision and stayed as they were.` : ""}`); setRows(null); setText(""); router.refresh();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const shown = rows && [...rows.filter((r) => r.problem), ...rows.filter((r) => !r.problem)].slice(0, bad > 5 ? Math.min(bad, 60) : 5);
  return (
    <div className="paste">
      {!rows && <>
        {kind === "costs" && <p data-part="field" className="narrow"><label htmlFor={`${id}-d`}>These costs are from</label><input id={`${id}-d`} type="date" max="9999-12-31" value={on} onChange={(e) => setOn(e.target.value)} /><small>Used for rows that have no date of their own.</small></p>}
        <p data-part="field"><label htmlFor={`${id}-t`}>{w.label}</label><textarea id={`${id}-t`} rows={6} value={text} placeholder={w.example} aria-describedby={`${id}-h`} onChange={(e) => setText(e.target.value)} /><small id={`${id}-h`}>Columns: {cols.join(", ")}. With a header row they can stand in any order. {kind === "costs" ? "A pack price and a pack size work too." : "Leave out every column about the patient."}</small></p>
        <p className="row"><button type="button" onClick={() => look(text)}>Read the rows</button><label className="button quiet file">Open a CSV file<input type="file" accept=".csv,.txt,text/csv,text/plain" className="unseen" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (!f) return; if (f.size > 12e6) { setError("That file is over 12 MB. Split it by month."); return; } const t = await f.text(); if (t.includes("\u0000")) { setError("That is not a text file. In Excel, use Save As and choose CSV."); return; } if (t.length < 200_000) setText(t); look(t); }} /></label></p></>}
      {rows && <>
        <p role="status">{count(rows.length)} {rows.length === 1 ? "row" : "rows"} read. {bad ? `${count(bad)} need${bad === 1 ? "s" : ""} a correction.` : "All of them are ready."}{!bad && rows.length > shown!.length && " These are the first few."}</p>
        <ul className="rows plain">{shown!.map((r) => <li key={r.at} data-bad={!!r.problem || undefined}>
          {r.problem && <p className="problem">Row {r.at}: {r.problem}.</p>}
          <div className="cells">{cols.map((c) => <label key={c}><span>{c}</span><input value={r.cells[c]} onChange={(e) => setRows(check(kind, rows.map((x) => (x.at === r.at ? { ...x, cells: { ...x.cells, [c]: e.target.value } } : x))))} /></label>)}</div>
          <button type="button" className="quiet" onClick={() => keep(rows.filter((x) => x.at !== r.at))}>Leave out<span className="unseen"> row {r.at}</span></button></li>)}</ul>
        <p className="row"><button type="button" disabled={busy || bad > 0} onClick={add}>{busy ? "Adding…" : `Add ${count(rows.length)} ${rows.length === 1 ? w.one : w.many}`}</button>{bad > 1 && <button type="button" className="quiet" onClick={() => keep(rows.filter((x) => !x.problem))}>Leave out all {count(bad)} bad rows</button>}<button type="button" className="quiet" onClick={() => setRows(null)}>Back to the text</button></p></>}
      <p role="alert" data-part="error">{error}</p><p role="status" data-part="note">{say}</p>
    </div>
  );
}
/** Picks the store's own drugs out of the public NADAC file, which is far too large to send. */
export function NadacBox() {
  const router = useRouter(), [say, setSay] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function open(f: File) {
    setBusy(true); setError(""); setSay("Looking for your drugs…");
    try {
      const res = await fetch("/api/drugs"); if (!res.ok) throw new Error("We could not get your list of drugs. Reload the page and try again."); const { codes } = (await res.json()) as { codes: string[] }, mine = new Set(codes); if (!mine.size) throw new Error("Bring in fills or your cost list first. Then we know which drugs to look for.");
      const from = f.stream().pipeThrough(new TextDecoderStream()).getReader(), found = new Map<string, { ndc: string; drug: string; unit: number; asOf: string }>(); let line: ReturnType<typeof nadacReader> | null = null, rest = "", seen = 0;
      const take = (l: string) => { if (!line) { line = nadacReader(l); if (typeof line !== "function") throw new Error(`This is not the NADAC file: the column "${line.missing}" is missing.`); return; } if (typeof line !== "function") return; seen++; const r = line(l); if (r && mine.has(r.ndc)) found.set(`${r.ndc} ${r.asOf}`, r); };
      for (;;) { const { done, value } = await from.read(), all = (rest + (value ?? "")).split(/\r?\n/); rest = done ? "" : all.pop()!; for (const l of all) if (l) take(l); if (done) break; }
      const rows = [...found.values()], drugs = new Set(rows.map((r) => r.ndc)).size; if (!rows.length) throw new Error(`None of your ${count(mine.size)} drugs is in this file. We read ${count(seen)} lines.`);
      for (let k = 0; k < rows.length; k += 4000) await send("/api/costs/import", { source: "nadac", rows: rows.slice(k, k + 4000) });
      setSay(`Found ${count(drugs)} of your ${count(mine.size)} drugs in ${count(seen)} lines.`); router.refresh();
    } catch (e) { setSay(""); setError((e as Error).message); } finally { setBusy(false); }
  }
  return <div><p className="row"><label className="button quiet file" data-busy={busy || undefined}>{busy ? "Reading the file…" : "Open a NADAC file"}<input type="file" accept=".csv,text/csv" disabled={busy} className="unseen" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) open(f); }} /></label></p><p role="alert" data-part="error">{error}</p><p role="status" data-part="note">{say}</p></div>;
}
