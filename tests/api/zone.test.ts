import { afterEach, expect, test, vi } from "vitest";
import { POST as sample } from "@/app/api/sample/route";
import { POST as make } from "@/app/api/workspaces/route";
import { getSettings, ruleSet } from "@/product/book";
import { start } from "@/product/model";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { dayOf, listedZone, today, zoneOf } from "@/server/zone";
import { Browser, signUp } from "./helpers";
import { ready } from "./isolation-cases";

afterEach(() => { vi.useRealTimers(); });
const from = (b: Browser, path: string, zone: string | null, body: object = {}) => {
  const headers = new Headers({ "content-type": "application/json", origin: process.env.APP_URL!, "x-forwarded-for": b.address, cookie: [...b.cookies].map(([k, v]) => `${k}=${v}`).join("; ") });
  if (zone) headers.set("x-time-zone", zone);
  return new Request(new URL(path, process.env.APP_URL), { method: "POST", headers, body: JSON.stringify(body) });
};

test("a new store starts in the zone of its browser, until it saves its own with the price rule", async () => {
  for (const [sent, zone] of [["America/Los_Angeles", "America/Los_Angeles"], ["America/Detroit", "America/New_York"], ["America/Boise", "America/Denver"], ["Asia/Tokyo", "America/New_York"], ["Mars/Base", "America/New_York"], [null, "America/New_York"]] as const) {
    const p = await signUp(null), res = await make(from(p, "/api/workspaces", sent, { name: "Store" })), { id } = await res.json(), ws = { id, data: scoped(id) };
    expect([sent, res.status, zoneOf(ws), getSettings(ws).zone]).toEqual([sent, 200, zone, zone]);
    // It is a start and not an answer: the store is still asked for its rule.
    expect(ruleSet(ws)).toBe(false);
    await p.ok("PUT", "/api/rule", { ...start, zone: "Pacific/Honolulu" }); expect([zoneOf(ws), getSettings(ws).zone]).toEqual(["Pacific/Honolulu", "Pacific/Honolulu"]);
  }
  expect(listedZone("America/Phoenix")).toBe("America/Phoenix");
});

test("the sample store stays in its own zone", async () => {
  expect((await sample(from(new Browser(), "/api/sample", "America/Los_Angeles"))).status).toBe(200);
  const { id } = db().prepare("select id from workspace where sample = 1").get() as { id: string }; expect(zoneOf({ id })).toBe("America/Chicago");
});

test("in the evening the day is still the store's own, before and after the rule is saved", async () => {
  const p = await signUp(), ws = { id: p.ws }; await ready(p);
  const at = (now: string) => { vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) }); const d = today(ws); vi.useRealTimers(); return d; };
  for (const zone of ["America/New_York", "America/Los_Angeles"]) { await p.ok("PUT", "/api/rule", { ...start, zone }); expect([zone, at("2027-01-15T01:00:00Z")]).toEqual([zone, "2027-01-14"]); }
  expect(dayOf(ws, "2027-01-15T08:30:00Z")).toBe("2027-01-15");
});

test("the days of a link and the name of the export go by the store's zone", async () => {
  const p = await signUp(), { id } = await ready(p), link = async () => (await p.ok("POST", "/api/shares", { kind: "fill", id, do: "make" })).link;
  await link(); db().prepare("update share set expires_at = '2099-01-15T06:00:00.000Z', opened_at = '2027-01-15T06:00:00.000Z'").run();
  expect(await link()).toMatchObject({ until: "2099-01-15", opened: "2027-01-15" });
  await p.ok("PUT", "/api/rule", { ...start, zone: "America/Los_Angeles" }); expect(await link()).toMatchObject({ until: "2099-01-14", opened: "2027-01-14" });
  const now = new Date(); now.setUTCDate(now.getUTCDate() + 1); now.setUTCHours(1, 0, 0, 0); vi.useFakeTimers({ toFake: ["Date"], now });
  const res = await p.get("/api/workspace/export"), day = new Date(now.getTime() - 86_400_000).toISOString().slice(0, 10); vi.useRealTimers();
  expect(res.headers.get("content-disposition")).toContain(`-export-${day}.zip`);
});
