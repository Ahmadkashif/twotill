import type { Metadata } from "next";
import Link from "next/link";
import { Do } from "@/client/account-forms";

export const metadata: Metadata = { title: "How it works", description: "From your cash price rule and a day of claims to two prices at the counter, a decision with a name, and a sheet for appeals.", alternates: { canonical: "/how-it-works" } };
export default function Page() {
  return (
    <main className="page how">
      <h1>From a day of claims to an answer at the counter</h1>
      <p className="lead">The first evening takes the longest, because Twotill has to learn your prices. After that you paste one file a day.</p>
      <ol className="plain path">
        <li><div><h2>Write down how you price</h2><p>A markup and a fee for cheap, middling and dear drugs, and your lowest price. You see it worked out on five drugs while you type. We never set the price for you.</p></div><table className="till cash"><caption>A rule from a made-up store</caption><thead><tr><th scope="col">Costs you</th><th scope="col">Cash price</th></tr></thead><tbody><tr><th scope="row">$1.50</th><td>$9.00</td></tr><tr><th scope="row">$6.00</th><td>$15.00</td></tr><tr><th scope="row">$75.00</th><td>$100.00</td></tr></tbody></table></li>
        <li><div><h2>Paste the paid claims</h2><p>Copy the columns from your pharmacy system&apos;s report, or open a CSV. Bad rows are shown with the reason, and you fix them there.</p></div><div className="refuse"><p>The column &ldquo;Patient Name&rdquo; looks like it says who the patient is. Take it out and paste again. Nothing was sent.</p><small>The check runs on your own computer.</small></div></li>
        <li><div><h2>Say what kind each plan is</h2><p>Commercial, Medicare Part D, Medicaid or another government program. Once for each plan. Then bring in past remittances, so that later fees are counted too.</p></div><ul className="plain kinds"><li>Commercial<span>Compared</span></li><li>Medicare Part D<span>Compared, with a warning</span></li><li>Other government<span>Compared, with a warning</span></li><li data-no="">Medicaid<span>Never compared</span></li></ul></li>
        <li><div><h2>Read both sides of a fill</h2><p>What the patient pays comes first. Under it, what the store keeps after the drug and the later fee. Beside it, the things to think about before you say anything: the deductible, the plan&apos;s safety check, the price on the claim.</p></div><dl className="both"><div><dt>Patient, on insurance</dt><dd>$25.00</dd></div><div><dt>Patient, in cash</dt><dd>$14.25</dd></div><div><dt>Store, on insurance</dt><dd>$4.80</dd></div><div><dt>Store, in cash</dt><dd>$8.85</dd></div></dl></li>
        <li><div><h2>Decide, with a name on it</h2><p>Somebody writes down cash or insurance, and what the patient was told. The amounts stay as they were that day, even when your costs change later. You can take it back.</p></div><p className="written">In cash. Told both prices at the counter.<span>Dana Whitlock, December 9</span></p></li>
        <li><div><h2>Take the losing claims to the plan</h2><p>Claims that paid less than the drug cost are listed by plan. Download them with the drug codes, your cost and the public average, ready for an appeal. At the end of the month you see what patients saved and what you kept.</p></div><table><caption>From the sheet for an appeal</caption><thead><tr><th scope="col">Drug</th><th scope="col">Paid in all</th><th scope="col">Cost</th><th scope="col">Short</th></tr></thead><tbody><tr><th scope="row">Insulin pen</th><td>$130.77</td><td>$133.50</td><td>$2.73</td></tr><tr><th scope="row">Estradiol patch</th><td>$47.10</td><td>$48.80</td><td>$1.70</td></tr></tbody></table></li>
      </ol>
      <section className="how-end"><h2>Try it on a made-up store first</h2><p>Two months of made-up fills, seven plans, and refills due next week. No account needed.</p><div className="row"><Do path="/api/sample" then="/app">Open a sample store</Do><Link href="/method">Check the sums</Link></div></section>
    </main>
  );
}
