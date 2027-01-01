import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Help", description: "Which columns to export, what the two amounts mean, plans, costs, and what the patient sees.", alternates: { canonical: "/help" } };
const parts: [string, string, [string, string][]][] = [
  ["files", "Getting your files in", [
    ["Which columns do you need?", "Prescription number, fill date, NDC, drug, quantity, plan, copay and what the plan pays. Drug cost, usual and customary price and whether it is a controlled drug help, but can be empty. The order doesn't matter if there is a header row."],
    ["It turned my file away", "A column looked like it says who the patient is. Leave names, birth dates, phones, addresses and member numbers out of the export. We check that on your computer, before anything is sent."],
    ["It says my NDC could be three drugs", "Ten digits without hyphens don't say where the missing zero goes. Export the code with hyphens or as 11 digits."],
    ["I sent the same day twice", "The new rows take the place of the old ones. A fill with a decision on it stays as it was."],
    ["Can it read our pharmacy system directly?", "No. You bring files. Most systems can save a report as CSV or copy it from the screen."]]],
  ["amounts", "The two amounts", [
    ["Where does the cash price come from?", "From your own rule on the Cash price page, worked out from the drug's cost. We don't look up other stores or discount cards."],
    ["Why does the store keep less when the patient saves?", "Because the same drug is being paid for with less money. It turns around when the plan keeps part of the copay or takes a large fee later."],
    ["The plan pays a minus amount", "The plan takes part of the copay for itself. Bring it in as it is, with the minus sign."],
    ["The page warns about my usual and customary price", "The claim went out with a higher price than your real cash price. Fix the price in your pharmacy system first, and talk to whoever advises you on contracts. Offering cash and leaving the claim price alone is the risky order."],
    ["What does \"about the same\" mean?", "The two prices are within 50 cents of each other, or whatever you set on the Cash price page."]]],
  ["plans", "Plans and later fees", [
    ["Why is Medicaid left out?", "Patients on Medicaid generally can't be charged cash for a drug that Medicaid covers. Rules differ by state. We don't compare those fills at all."],
    ["Can a Medicare patient pay cash?", "They may ask to. It counts toward their yearly limit only if their plan accepts the receipt, and some plans may not. They should ask the plan first. Check your Part D contracts too."],
    ["Our plans take a fee once a quarter", "Spread that sum over the quarter's claims in a spreadsheet, then bring the lines in. Twotill can't split it for you."],
    ["We have only a few remittances from a plan", "Under 20 lines we use the average of all your plans, and say so on each fill."]]],
  ["patients", "Patients and decisions", [
    ["What does the patient see?", "Two prices, the last four digits of the prescription number, and what paying without insurance may cost them. The printed sheet has the drug on it. The link doesn't. Neither shows your cost."],
    ["What happens when a patient picks a price?", "The fill shows what they asked for. Nothing is billed or changed. You still write down the decision and fill it in your own system."],
    ["Can I change a decision?", "Yes. Take it back, or save a new one. The history keeps who did it and when."],
    ["Who can delete a fill?", "Anyone in the workspace, as long as no decision was ever written on it. After that only an owner can, also when the decision was taken back. The history keeps what was decided."],
    ["Can we tell a patient that cash is less?", "Federal law since 2018 says that plans can't forbid it. Your state may say more. This isn't legal advice."]]],
];
export default function Page() {
  return (
    <main className="page helps"><div className="help-top"><h1>Help</h1><nav aria-label="On this page">{parts.map(([id, t]) => <a key={id} href={`#${id}`}>{t}</a>)}</nav><p>Not here? <Link href="/contact">Write to us</Link>.</p></div>
      <div>{parts.map(([id, t, qs]) => <section key={id} id={id}><h2>{t}</h2>{qs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>)}</div></main>
  );
}
