import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";
import { Hero } from "@/client/hero";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** One made-up evening. Copay, cash price, and what the store keeps more or less in cash. */
const evening: [string, string, string, string, string][] = [["Rosuvastatin 10 mg", "$25.00", "$12.00", "Patient saves $13.00", "Store keeps $1.70 more"], ["Montelukast 10 mg", "$20.00", "$12.25", "Patient saves $7.75", "Store keeps $7.75 less"], ["Duloxetine 30 mg", "$20.00", "$18.50", "Patient saves $1.50", "Store keeps $1.50 less"]];
/** The share that one made-up plan took back on 48 past lines, percent. */
const lines = [3, 4.2, 4.8, 5.1, 5.5, 5.9, 6.2, 6.4, 6.6, 6.8, 7, 7.1, 7.3, 7.4, 7.6, 7.7, 7.9, 8, 8.1, 8.2, 8.3, 8.4, 8.5, 8.6, 8.6, 8.7, 8.8, 8.9, 9, 9.1, 9.2, 9.4, 9.5, 9.6, 9.8, 9.9, 10.1, 10.3, 10.5, 10.7, 10.9, 11.2, 11.5, 11.9, 12.2, 12.7, 13.4, 14.6];

export default function Page() {
  return (
    <main>
      <section className="hero">
        <div className="hero-words"><h1>&ldquo;Is it cheaper without my insurance?&rdquo;</h1><div><p>Have both prices ready for every prescription, and know what each one leaves your store.</p><div className="row"><Do path="/api/sample" then="/app">Open a sample store</Do><Link className="button quiet" href="/sign-up">Start free</Link></div></div></div>
        <Hero />
      </section>

      <section className="slice evening">
        <h2>After closing, a short list instead of a feeling</h2>
        <div className="slip" role="img" aria-label="An example list from a made-up store: three fills where cash is less for the patient">{evening.map(([drug, a, b, p, s]) => <div key={drug}><b>{drug}</b><span className="slip-two"><i>{a}</i><i>{b}</i></span><span>{p}<br />{s}</span></div>)}</div>
        <div><p>Paste the day&apos;s paid claims. Twotill puts your own cash price beside each copay and lists the fills where cash is less for the patient, biggest saving first.</p><p><strong>Often, what the patient saves is what you give up.</strong> The page says so on every line. When a plan keeps part of the copay, or takes a large fee later, cash can be better for both of you.</p></div>
      </section>

      <section className="slice later">
        <div><h2>The payment on the claim isn&apos;t the last word</h2><p>Some plans take money back weeks or months later. Bring in your past remittances, and Twotill learns what share each plan keeps. It says how many lines that rests on and how far they spread.</p></div>
        <figure><svg viewBox="0 0 640 210" role="img" aria-label="48 past lines from a made-up plan. It took back 8.6 percent on the whole. Eight in ten lines were between 5.9 and 11.5 percent.">
          <rect x={40 + 5.9 * 36} y="22" width={5.6 * 36} height="128" className="band-fill" />
          {lines.map((x, i) => <circle key={i} cx={40 + x * 36} cy={146 - 17 * lines.slice(0, i).filter((y) => Math.floor(y / 0.5) === Math.floor(x / 0.5)).length - 6} r="7" />)}
          <line x1="40" x2="620" y1="152" y2="152" />{[0, 5, 10, 15].map((p) => <text key={p} x={40 + p * 36} y="176" textAnchor="middle">{p}%</text>)}<text x="40" y="202">Share taken back, one dot for each past line</text>
        </svg><figcaption>Eight in ten of this made-up plan&apos;s lines lie in the yellow part.</figcaption></figure>
      </section>

      <section className="slice usual">
        <h2>Cash still lower? Look at the price on your claim first.</h2>
        <div className="usual-two"><p>Many plans charge the patient the lower of the copay and the usual and customary price that you sent. So if your real cash price beats the copay, the price on your claims may be too high.</p><p>That is worth fixing before you offer cash to anyone. A plan may be entitled to your real price, and pharmacies have paid large settlements over it. Twotill marks every fill where the two don&apos;t match.</p></div>
      </section>

      <section className="slice patient-part">
        <div className="sheet" role="img" aria-label="An example of the sheet for a patient"><b>Your two prices</b><span>Prescription ending 0318</span><div><i>On your insurance<strong>$25.00</strong></i><i>Without insurance<strong>$12.00</strong></i></div><span>Without insurance it may not count toward your deductible. Tell us about every drug you take.</span></div>
        <div><h2>The patient sees two prices, and nothing about your side</h2><p>Print a sheet for the counter, or send a private link before the pickup. The patient can ask for one of the two prices. You still decide how to fill it.</p><p>Your cost and what you keep are never on it. The link leaves the drug&apos;s name out too.</p><p><Link href="/how-it-works">See the whole way from claim to counter</Link></p></div>
      </section>

      <section className="slice rules-part">
        <h2>Some fills it will not compare</h2>
        <ul className="plain"><li><strong>Medicaid.</strong> Those patients generally can&apos;t be charged cash for a covered drug, so they never show up in a cash list.</li><li><strong>An old or missing cost.</strong> No number is better than a wrong one.</li><li><strong>A plan you haven&apos;t marked.</strong> You say what kind it is before anything is compared.</li></ul>
        <div><p>Medicare and other government plans are compared, with a warning of their own on each fill. None of this is legal advice, and your contracts come first.</p><div className="row"><Do path="/api/sample" then="/app">Open a sample store</Do><Link href="/pricing">$129 a month for a store</Link></div></div>
      </section>
    </main>
  );
}
