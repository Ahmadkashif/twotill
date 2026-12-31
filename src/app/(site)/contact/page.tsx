import type { Metadata } from "next";
import { ContactForm } from "@/client/contact";
export const metadata: Metadata = { title: "Contact", alternates: { canonical: "/contact" } };
export default function Page() {
  return <main className="door"><div><h1>Write to us</h1><ContactForm /></div><div className="aside"><h2>Please leave patients out</h2><p>Don&apos;t put a patient&apos;s name or prescription number in this form.</p><h2>Worth telling us</h2><ul><li>Which pharmacy system you use, and what its report looks like.</li><li>A fill where the sum looks wrong, with the five numbers.</li><li>A rule in your state that we should know about.</li></ul></div></main>;
}
