import { today as dayIn } from "../engine/days.ts";
import { start, zones } from "../product/model.ts";
import { db } from "./db.ts";

type In = { id: string };
/** The store's zone: the one saved with the price rule, or the one its browser had when the workspace was made, or Eastern. */
export function zoneOf(ws: In): string {
  const row = db().prepare("select coalesce((select zone from store where workspace_id = w.id), w.first_zone) zone from workspace w where w.id = ?").get(ws.id) as { zone: string | null } | undefined;
  return row?.zone ?? start.zone;
}
/** The zone from our list that has the same clock, in winter and in summer, or null. A browser in Detroit sends "America/Detroit", and we list Eastern. */
export function listedZone(given: string | null): string | null {
  if (!given || !/^[A-Za-z][\w+/-]{1,63}$/.test(given)) return null;
  if (given in zones) return given;
  const year = new Date().getUTCFullYear(), clock = (zone: string) => [0, 6].map((m) => new Intl.DateTimeFormat("en-US", { timeZone: zone, dateStyle: "short", timeStyle: "short" }).format(Date.UTC(year, m, 15))).join();
  try { const mine = clock(given); return Object.keys(zones).find((z) => clock(z) === mine) ?? null; } catch { return null; }
}
export function firstZone(ws: In, headers: Headers) {
  const zone = listedZone(headers.get("x-time-zone"));
  if (zone) db().prepare("update workspace set first_zone = ? where id = ?").run(zone, ws.id);
}
/** The day of a moment at this store, such as "2027-01-04". */
export const dayOf = (ws: In, moment: string | number): string => dayIn(zoneOf(ws), new Date(moment).getTime());
export const today = (ws: In): string => dayOf(ws, Date.now());
