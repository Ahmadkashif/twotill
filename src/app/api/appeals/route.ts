import { addDays, readDay, today } from "@/engine/days";
import { appealRows, averageOf, getLines, getSettings } from "@/product/book";
import type { PlanRow } from "@/product/model";
import { api, download } from "@/server/api";
import { Oops } from "@/server/errors";
import { csv } from "@/server/export";

const names = ["plan", "rx", "fill_date", "ndc", "drug", "quantity", "patient_paid", "plan_paid", "paid_in_all", "store_cost", "cost_from", "short_by", "nadac_for_this_quantity", "nadac_as_of"];
export const GET = api(({ ws, req }) => {
  const q = new URL(req.url).searchParams, now = today(getSettings(ws).zone), from = q.get("from") ?? addDays(now, -30), to = q.get("to") ?? now, plan = q.get("plan");
  if (readDay(from) !== from || readDay(to) !== to || to < from) throw new Oops(400, "Give a first and a last day.");
  const one = plan ? ws.data.get<PlanRow>("plan", plan, "That plan") : null;
  const rows = appealRows(getLines(ws, from, to).filter((l) => !one || l.plan.id === one.id), averageOf(ws));
  return download(new TextEncoder().encode(csv(names, rows)), `Paid below cost, ${one ? `${one.name}, ` : ""}${from} to ${to}.csv`, "text/csv");
}, { always: true });
