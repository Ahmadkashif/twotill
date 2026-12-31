// How far off is the learned later fee, by how many lines it rests on? Made-up plans and lines, so this checks the
// arithmetic and the cut-off of 20 lines. It says nothing about real plans. Run: node tools/fee-check.mjs
import { learnFees } from "../src/engine/fees.ts";
let s = 88; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
const line = (plan, fee, spread) => { const said = 300 + Math.round(rnd() * 6000); return { plan, said, paid: said - Math.round(said * Math.max(0, fee + (rnd() - 0.5) * 2 * spread)) }; };
const out = [];
for (const n of [5, 10, 20, 50, 100]) {
  let own = 0, all = 0, inside = 0, tests = 0;
  for (let round = 0; round < 400; round++) {
    // Six plans that take back between 0% and 15%, each with lines spread around its own fee.
    const plans = Array.from({ length: 6 }, (_, i) => ({ id: `p${i}`, fee: rnd() * 0.15, spread: 0.01 + rnd() * 0.05 }));
    const me = plans[0], mine = Array.from({ length: n }, () => line("p0", me.fee, me.spread)), others = plans.slice(1).flatMap((p) => Array.from({ length: 60 }, () => line(p.id, p.fee, p.spread)));
    const back = mine.reduce((a, r) => a + r.said - r.paid, 0), rate = back / mine.reduce((a, r) => a + r.said, 0), store = learnFees([...others, ...mine])("nobody").rate, f = learnFees(Array.from({ length: Math.max(20, n) }, (_, k) => mine[k % n]))("p0");
    for (let k = 0; k < 20; k++) { const next = line("p0", me.fee, me.spread), real = next.said - next.paid; own += Math.abs(real - next.said * rate); all += Math.abs(real - next.said * store); inside += real >= next.said * f.low - 1 && real <= next.said * f.high + 1 ? 1 : 0; tests++; }
  }
  out.push({ lines: n, "own lines, cents off": +(own / tests).toFixed(1), "all plans, cents off": +(all / tests).toFixed(1), "inside the range": `${Math.round((inside / tests) * 100)}%` });
}
console.table(out);
