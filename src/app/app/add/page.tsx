import type { Metadata } from "next";
import Link from "next/link";
import { FillForm, PasteBox } from "@/client/forms";
import { today } from "@/engine/days";
import { getPlans, getSettings } from "@/product/book";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Bring in fills" };
export default async function Page() {
  const ws = await pageWorkspace();
  return (
    <>
      <h1>Bring in fills</h1>
      <div className="beside"><section aria-labelledby="many"><h2 id="many">A day of claims</h2><PasteBox kind="claims" /></section>
        <aside><h2>What to export</h2><p>Ask your pharmacy system for paid claims with these columns. Refills due next week work the same way, with the last copay and payment.</p><p><strong>Leave patients out.</strong> A column that looks like a name, birth date, phone or member number is turned away before anything is sent.</p><p>Sending a day twice is fine. The new row takes the place of the old one, unless a decision is written on it.</p><p>New plans show up under <Link href="/app/plans">Plans</Link>, where you say what kind they are.</p></aside></div>
      <section aria-labelledby="one"><h2 id="one">One fill by hand</h2><FillForm plans={getPlans(ws).map((p) => p.name)} day={today(getSettings(ws).zone)} /></section>
    </>
  );
}
