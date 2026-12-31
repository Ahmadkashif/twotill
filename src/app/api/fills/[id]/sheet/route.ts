import { getLine } from "@/product/book";
import { sheet } from "@/product/sheet";
import { api, download } from "@/server/api";
import { Oops } from "@/server/errors";

export const GET = api(async ({ ws, params }) => {
  const l = getLine(ws, params.id!);
  if (l.tills.no) throw new Oops(409, "There are no two prices to print for this fill.");
  return download(await sheet(ws.name, l, ws.sample) as Uint8Array<ArrayBuffer>, `Two prices, prescription ${l.fill.rx}.pdf`, "application/pdf");
}, { always: true });
