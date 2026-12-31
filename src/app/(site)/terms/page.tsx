import type { Metadata } from "next";
export const metadata: Metadata = { title: "Terms", alternates: { canonical: "/terms" } };
// DRAFT: needs a lawyer's review before launch, above all Medicare Part D, state law and pharmacy contracts. The owner must add the company's name, address and governing law.
export default function Page() {
  return (
    <main className="page narrow"><h1>Terms</h1>
      <section><h2>What Twotill is</h2><p>A calculator and a record. It sets two amounts side by side for each fill, from the numbers you bring in and the price rule you wrote. It bills nothing, and changes nothing in your pharmacy system.</p></section>
      <section><h2>What stays with you</h2><p>Your cash prices, the price you send on a claim, what you tell a patient, and how you fill a prescription. Whether your contracts and your state allow a cash price is for you and your lawyer to say. Later fees are estimates and can be wrong.</p></section>
      <section><h2>What you may not do with it</h2><p>Use it to charge cash to someone whose program forbids it, or to steer a patient away from a benefit without telling them what they give up. Don&apos;t bring in patients&apos; names or contact details.</p></section>
      <section><h2>Not medical or legal advice</h2><p>Nothing here says that a drug is right for a patient. When no claim is sent, the plan&apos;s safety check doesn&apos;t run, and yours is the only one.</p></section>
      <section><h2>Your account and your data</h2><p>Use your own name and keep your password safe. The data is yours, and we use it only to run the service for you. Pharmacy records have to be kept for years, so download what you need before you delete a workspace.</p></section>
      <section><h2>Paying and stopping</h2><p>Plans run by the month. Stop whenever you like, and the plan ends with the month you paid for. You can still read and download your data after that.</p></section>
    </main>
  );
}
