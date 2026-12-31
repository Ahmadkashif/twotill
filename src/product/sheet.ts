import { type PDFFont, PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { sayDay } from "../engine/days.ts";
import { dollars } from "../engine/money.ts";
import type { Line } from "./book.ts";

const ink = rgb(0.063, 0.106, 0.29), blue = rgb(0.137, 0.263, 0.851), amber = rgb(0.976, 0.69, 0.184), soft = rgb(0.3, 0.33, 0.47), white = rgb(1, 1, 1);
const safe = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014\u2212]/g, "-").replace(/\s+/g, " ").replace(/[^\x20-\x7e\xa0-\xff]/g, "?");
/** Half a page for the patient: two prices and what each one means. Nothing about what the store pays or keeps. */
export async function sheet(store: string, l: Line, sample = false) {
  if (l.tills.no !== null) throw new Error("There are no two prices");
  const doc = await PDFDocument.create(), page = doc.addPage([612, 396]), font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold), { insurance, cash, less, saves } = l.tills;
  doc.setTitle(safe(`Two prices for prescription ${l.fill.rx}`)); doc.setProducer("Twotill"); doc.setCreator("Twotill");
  const text = (t: string, x: number, y: number, size: number, face: PDFFont = font, color = ink, width = 520) => {
    let line = "", at = y; const put = () => { page.drawText(line, { x, y: at, size, font: face, color }); at -= size * 1.35; line = ""; };
    for (const w of safe(t).split(" ")) { if (line && face.widthOfTextAtSize(`${line} ${w}`, size) > width) put(); line = line ? `${line} ${w}` : w; }
    if (line) put(); return at;
  };
  const y = text(store, 40, 348, 17, bold) - 2;
  text(`${l.fill.drug}, quantity ${l.fill.qty}. Prescription ${l.fill.rx}, ${sayDay(l.fill.filled)}.`, 40, y, 10.5, font, soft);
  for (const [x, fill, on, name, amount] of [[40, blue, white, "On your insurance", insurance.patient], [312, amber, ink, "Without insurance", cash.patient]] as const) {
    page.drawRectangle({ x, y: 196, width: 260, height: 104, color: fill }); text(name, x + 16, 274, 12, bold, on); text(dollars(amount), x + 16, 218, 40, bold, on);
  }
  let at = text(less === "same" ? "The two prices are about the same." : less === "cash" ? `Paying without insurance costs you ${dollars(saves)} less today.` : `Your insurance costs you ${dollars(-saves)} less today.`, 40, 170, 13, bold) - 2;
  at = text("You may ask for either price. If you pay without insurance, the amount may not count toward your deductible or yearly limit, and your plan won't check this drug against the others you take. Tell your pharmacist about everything you take.", 40, at, 10) - 3;
  if (l.plan.kind === "medicare") at = text("You have Medicare Part D. Ask your plan first if it would accept the receipt and count it.", 40, at, 10) - 3;
  text(`Prices of ${sayDay(l.fill.filled)}. They can change.${sample ? " SAMPLE from a made-up store." : ""}`, 40, 28, 8.5, font, soft);
  return doc.save();
}
