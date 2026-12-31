import type { Metadata } from "next";
export const metadata: Metadata = { title: "Privacy", alternates: { canonical: "/privacy" } };
// DRAFT: needs a lawyer's review before launch. The owner must add the company's name and address, and a business associate agreement for stores.
export default function Page() {
  return (
    <main className="page narrow"><h1>Privacy</h1>
      <section><h2>If you got a link from your pharmacy</h2><p>The page shows two prices and the last four digits of a prescription number. It doesn&apos;t name you or the drug, and it uses no cookies. If you ask for one of the prices, your pharmacy sees that, and nobody else does.</p></section>
      <section><h2>What a store brings in</h2><ul><li>Fills: prescription number, date, drug, quantity, plan and amounts. No patient names. Columns that look like one are turned away before they are sent.</li><li>Costs, remittances, the cash price rule, and decisions with the name of the person who made them.</li></ul><p>A prescription number with a date and a drug is still health information, and we treat it that way.</p></section>
      <section><h2>If you have an account</h2><p>We keep your name, your email address, a scrambled form of your password, and a history of changes with names and times. We also keep what you write on the contact page, so we can answer.</p></section>
      <section><h2>Who sees it</h2><p>The people in your workspace, and nobody else. If you pay, Stripe handles your card and we never see its number. Emails go through our mail provider. We don&apos;t sell data, show ads, use tracking cookies, or pass anything to plans, drug makers or discount cards. If a court orders us to hand data over, we will tell you unless the law forbids it.</p></section>
      <section><h2>Cookies</h2><p>One, to keep you signed in.</p></section>
      <section><h2>Getting it out and deleting it</h2><p>An owner can download everything and can delete the workspace. Deleting removes it at once from the live system, and from backups as they are replaced. Sample workspaces are deleted after 24 hours.</p></section>
    </main>
  );
}
