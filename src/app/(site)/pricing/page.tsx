import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";

export const metadata: Metadata = { title: "Pricing", description: "$129 a month for a store, $199 for a busy one. The first 14 days are free.", alternates: { canonical: "/pricing" } };
export default function Page() {
  const [store, busy] = product.plans, n = (x: number) => x.toLocaleString("en-US");
  return (
    <main className="page prices">
      <div className="price-top"><h1>${store!.monthly} a month for a store</h1><div><p className="lead">Free for the first {product.trialDays} days, with no card. That is long enough to see two weeks of your own fills.</p><Link className="button" href="/sign-up">Start free</Link></div></div>
      <table className="register"><thead><tr><td /><th scope="col">{store!.name}</th><th scope="col">{busy!.name}</th></tr></thead><tbody>
        <tr className="big"><th scope="row">Each month</th><td>${store!.monthly}</td><td>${busy!.monthly}</td></tr>
        <tr><th scope="row">Fills kept</th><td>{n(store!.limits.fills!)}</td><td>{n(busy!.limits.fills!)}</td></tr>
        <tr><th scope="row">People</th><td>{store!.limits.members}</td><td>{busy!.limits.members}</td></tr>
        <tr><th scope="row">Everything else</th><td>Included</td><td>Included</td></tr></tbody></table>
      <p className="small">US dollars, before tax. A store that fills 250 prescriptions a day fills about 75,000 a year. Delete old fills whenever you like, and they stop counting.</p>
      <section className="fees-none"><h2>We take nothing from a fill</h2><div><p>No fee per prescription, no share of a cash sale, no discount card behind it. If a patient pays cash, that sale is yours.</p><p>We don&apos;t promise that it pays for itself. Look at the Month page after two weeks. If the fills it found aren&apos;t worth ${store!.monthly} to you, don&apos;t pay.</p></div></section>
      <section className="price-asks"><div><h2>Two stores?</h2><p>Each store has its own prices and its own plans, so each is its own workspace and its own bill. One sign-in opens them all.</p></div><div><h2>When you stop</h2><p>The plan ends with the month you paid for. You can still read and export everything after that.</p></div></section>
    </main>
  );
}
