"use client";
import { useState } from "react";
import { dollars } from "@/engine/money";
import type { Rule } from "@/engine/price";
import { type Answer, tills } from "@/engine/tills";
import { inWords } from "./tills";

/** A made-up store's rule, the same three steps a new store starts from. */
const rule: Rule = { steps: [{ upTo: 2000, markup: 50, fee: 600 }, { upTo: 10000, markup: 20, fee: 1000 }, { upTo: null, markup: 8, fee: 1500 }], least: 900, round: 25 };
const kinds = [["A cheap generic", 2000, 0, 290], ["The plan keeps part of the copay", 2500, -1480, 540], ["A dear brand drug", 4700, 35850, 41200]] as const;
export function Hero() {
  const [n, set] = useState<[number, number, number]>([2000, 0, 290]), [copay, pays, cost] = n;
  const a = tills({ copay, planPays: pays, cost, costAge: null, usual: null, kind: "commercial" }, rule, { rate: 0.05, low: 0.03, high: 0.07, lines: 90, from: "plan" }, { maxAge: 45, same: 50 }) as Answer, words = inWords(a);
  const dial = (id: string, label: string, k: 0 | 1 | 2, min: number, max: number) => <p className="dial"><label htmlFor={id}>{label}</label><output htmlFor={id}>{dollars(n[k])}</output><input id={id} type="range" min={min} max={max} step={k === 1 ? 10 : 5} value={n[k]} aria-valuetext={dollars(n[k])} onChange={(e) => set(n.map((x, i) => (i === k ? +e.target.value : x)) as typeof n)} /></p>;
  const big = cost > 10000;
  return (
    <>
      <div className="tills hero-tills" data-less={a.less}>
        <section className="till claim" aria-label="On insurance"><h2>On insurance the patient pays</h2><p className="price"><strong>{dollars(a.insurance.patient)}</strong></p>
          {dial("h-copay", "Copay", 0, 0, 10000)}{dial("h-pays", "Plan pays", 1, big ? 0 : -2500, big ? 60000 : 10000)}
          <p className="keeps">Store keeps <b data-loss={a.insurance.keeps < 0 || undefined}>{dollars(a.insurance.keeps)}</b><small>after the drug and a 5% later fee</small></p></section>
        <section className="till cash" aria-label="In cash"><h2>In cash the patient pays</h2><p className="price"><strong>{dollars(a.cash.patient)}</strong></p>
          {dial("h-cost", "What the drug cost you", 2, 5, big ? 60000 : 10000)}
          <p className="keeps">Store keeps <b>{dollars(a.cash.keeps)}</b><small>after the drug</small></p></section>
      </div>
      <div className="hero-foot"><p role="status"><strong>{words[0]}</strong> {words[1]}</p><p className="hero-kinds"><span>Try</span>{kinds.map(([t, ...v]) => <button key={t} type="button" className="quiet" aria-pressed={v.every((x, i) => x === n[i])} onClick={() => set([...v])}>{t}</button>)}</p></div>
    </>
  );
}
