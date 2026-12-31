import type { Metadata } from "next";
import { RuleForm } from "@/client/forms";
import { today } from "@/engine/days";
import { getLines, getSettings, ruleSet } from "@/product/book";
import { addDays } from "@/engine/days";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Cash price" };
const made: [string, number][] = [["A fill that costs you $1.50", 150], ["One that costs $6", 600], ["One that costs $20", 2000], ["One that costs $75", 7500], ["One that costs $400", 40000]];
export default async function Page() {
  const ws = await pageWorkspace(), set = getSettings(ws), now = today(set.zone), seen = new Map<string, number>();
  for (const l of getLines(ws, addDays(now, -14), now)) if (l.priced.cost) seen.set(l.fill.drug, l.priced.cost);
  const by = [...seen].sort((a, b) => a[1] - b[1]), five = by.length >= 5 ? [0, 0.25, 0.5, 0.75, 1].map((q) => by[Math.round(q * (by.length - 1))]!) : made;
  return <><h1>Your cash price</h1><p>The store sets this, not us. A dearer drug never gets a lower price than a cheaper one, so prices hold still for a moment at the edge of a step.</p><RuleForm key={JSON.stringify(set)} settings={set} examples={five} first={!ruleSet(ws)} /></>;
}
