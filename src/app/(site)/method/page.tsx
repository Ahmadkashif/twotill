import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "The sums and their limits", description: "How Twotill works out what the store keeps on insurance and in cash, how later fees are learned, and what hasn't been tested.", alternates: { canonical: "/method" } };
export default function Page() {
  return (
    <main className="page sums">
      <h1>Every sum fits on the back of a receipt</h1>
      <div className="receipts">
        <section className="till claim"><h2>On insurance</h2><dl className="sum"><div><dt>Copay</dt><dd>$20.00</dd></div><div><dt>Plan pays</dt><dd>$6.40</dd></div><div><dt>Drug cost</dt><dd>-$8.10</dd></div><div><dt>Later fee, 8.5% of $6.40</dt><dd>-$0.54</dd></div><div className="total"><dt>Store keeps</dt><dd>$17.76</dd></div></dl></section>
        <section className="till cash"><h2>In cash</h2><dl className="sum"><div><dt>Cost plus 50%</dt><dd>$12.15</dd></div><div><dt>Plus your fee</dt><dd>$6.00</dd></div><div><dt>Rounded up to 25 cents</dt><dd>$18.25</dd></div><div><dt>Drug cost</dt><dd>-$8.10</dd></div><div className="total"><dt>Store keeps</dt><dd>$10.15</dd></div></dl></section>
        <p>Here cash costs the patient $1.75 less and leaves the store $7.61 less. Both are shown. Differences up to 50 cents count as the same.</p>
      </div>
      <section className="split"><h2>Where the cost comes from</h2><div><p>The cost on the claim if there is one. If not, your own newest cost list before the fill. If that is missing or too old, the public average (NADAC), and the page says so. If nothing is fresh enough, there is no answer.</p><p>NADAC comes from a voluntary survey of what pharmacies paid. It leaves out rebates, and your own cost can be quite different.</p></div></section>
      <section className="split"><h2>How the later fee is learned</h2><div><p>For each plan we add up what it said it would pay and what it had paid in the end, over the last 12 months. The difference, as a share, is the fee. Under 20 lines we use the average of all your plans, and say so.</p>
        <table><caption>How far off the fee was on the next fill, in our check with made-up plans</caption><thead><tr><th scope="col">Lines from the plan</th><th scope="col">Its own lines</th><th scope="col">All plans together</th></tr></thead><tbody><tr><th scope="row">20</th><td>57 cents</td><td>$1.32</td></tr><tr><th scope="row">50</th><td>57 cents</td><td>$1.23</td></tr><tr><th scope="row">100</th><td>57 cents</td><td>$1.12</td></tr></tbody></table>
        <p className="small">The made-up plans took back up to 15% each, spread by 1 to 6 points around their own fee. More lines don&apos;t shrink the error below that spread. This checks our arithmetic, not any real plan.</p></div></section>
      <section className="untested"><h2>What hasn&apos;t been tested</h2><ul><li>Nothing here has been measured on a real store&apos;s claims or remittances. The sample store is made up.</li><li>The reader for the public NADAC file is built from its published layout. We haven&apos;t tried it on a real file yet.</li><li>We can&apos;t say how often cash is less at your store. A study of 2013 claims found the copay above the drug&apos;s cost to the insurer on 23% of fills. That is an old number, and not the same as your cash price.</li></ul></section>
      <section className="split"><h2>What the sums leave out</h2><div><ul><li>Fees that come as one sum for a quarter, unless you spread them over that quarter&apos;s claims.</li><li>Whether the patient will reach the deductible this year.</li><li>Rebates from your wholesaler, vials, labels and staff time.</li><li>What your contracts and your state say about cash prices.</li></ul></div></section>
      <section className="split"><h2>Rules we rest on</h2><div><p>Two federal laws of 2018 stop plans from forbidding a pharmacist to tell a patient that cash is less. We keep Medicaid out altogether. Medicare and other government programs have rules of their own, and the page warns on each of those fills. <a href="https://www.govinfo.gov/app/details/COMPS-14304">Public Health Service Act, section 2729</a>. <a href="https://www.ecfr.gov/current/title-42/section-447.15">Medicaid, 42 CFR 447.15</a>.</p><p>We aren&apos;t lawyers. If something here looks wrong to you, <Link href="/contact">please tell us</Link>.</p></div></section>
    </main>
  );
}
