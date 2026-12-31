import type { ReactNode } from "react";
import { dollars } from "@/engine/money";
import type { Answer } from "@/engine/tills";

const Sum = ({ rows, total }: { rows: [string, number][]; total: [string, number, string?] }) => <dl className="sum">{rows.map(([t, c]) => <div key={t}><dt>{t}</dt><dd>{dollars(c)}</dd></div>)}<div className="total"><dt>{total[0]}</dt><dd data-loss={total[1] < 0 || undefined}>{dollars(total[1])}</dd>{total[2] && <small>{total[2]}</small>}</div></dl>;
/** Both tills. The one that costs the patient less is pulled out wider. */
export function Tills({ a, planPays, cost, range, level = 2, children }: { a: Answer; planPays: number; cost: number; /** Shown when the fee has a spread */ range?: boolean; level?: 2 | 3; children?: ReactNode }) {
  const H = `h${level}` as "h2", { insurance: i, cash: c } = a;
  return (
    <div className="tills" data-less={a.less}>
      <section className="till claim" aria-label="On insurance"><H>On insurance</H><p className="price"><span>Patient pays</span> <strong>{dollars(i.patient)}</strong></p>
        <Sum rows={[["Copay", i.patient], ["Plan pays", planPays], ["Drug cost", -cost], ["Fee taken back later", -i.later]]} total={["Store keeps", i.keeps, range && i.worst !== i.best ? `between ${dollars(i.worst)} and ${dollars(i.best)}` : undefined]} /></section>
      <section className="till cash" aria-label="In cash"><H>In cash</H><p className="price"><span>Patient pays</span> <strong>{dollars(c.patient)}</strong></p>
        <Sum rows={[["Your cash price", c.patient], ["Drug cost", -cost]]} total={["Store keeps", c.keeps]} /></section>
      {children}
    </div>
  );
}
/** The patient's side first, then what it does to the store. */
export function inWords(a: Answer) {
  const d = a.cash.keeps - a.insurance.keeps, store = Math.abs(d) < 1 ? "The store keeps the same either way." : `The store keeps ${dollars(Math.abs(d))} ${d > 0 ? "more" : "less"} in cash.`;
  return [a.less === "same" ? "The two prices are about the same for the patient." : a.less === "cash" ? `Cash costs the patient ${dollars(a.saves)} less.` : `Insurance costs the patient ${dollars(-a.saves)} less.`, store] as const;
}
