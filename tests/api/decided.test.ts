import Database from "better-sqlite3";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join as path } from "node:path";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";
import { db, migrate } from "@/server/db";
import { currentWorkspace } from "@/server/workspace";
import { type Browser, join, type Person, signUp } from "./helpers";
import { ready } from "./isolation-cases";

const who = vi.hoisted(() => ({ ws: null as unknown }));
vi.mock("@/server/page", () => ({ pageWorkspace: async () => who.ws }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("not found"); }, usePathname: () => "/app", useRouter: () => ({}) }));
async function see(p: Browser, id: string) {
  who.ws = await currentWorkspace(new Headers({ cookie: [...p.cookies].map(([k, v]) => `${k}=${v}`).join("; ") }));
  const { default: Page } = await import("@/app/app/fills/[id]/page");
  return renderToStaticMarkup(await (Page as (x: object) => Promise<ReactElement>)({ params: Promise.resolve({ id }) })).replace(/<!-- -->/g, "").replaceAll("&#x27;", "'");
}
const lines = (action: string) => db().prepare("select user_name, subject, before from audit where workspace_id = ? and action = ?").all(owner.ws, action) as { user_name: string; subject: string; before: string }[];
const there = (id: string) => db().prepare("select 1 from fill where id = ?").get(id) !== undefined;
const words = "A decision was written on this fill, so it is kept. Only an owner can delete it.";

let owner: Person, member: Person, id: string;
const decide = (p: Person, picked = "cash") => p.ok("PUT", `/api/fills/${id}/choice`, { picked, by: "Dana Whitlock", told: "Told both prices." });
beforeEach(async () => { owner = await signUp(); member = await join(owner); id = (await ready(owner, "7001")).id; });
async function kept() {
  const res = await member.call("DELETE", `/api/fills/${id}`), said = await res.json(); expect(res.status).toBe(403); expect(JSON.stringify(said)).toContain(words); expect(there(id)).toBe(true); expect(lines("fill.deleted")).toEqual([]);
  const page = await see(member, id); expect(page).toContain(words); expect(page).not.toContain("Delete this fill");
}

test("a member deletes a fill that never carried a decision", async () => {
  expect(await see(member, id)).toContain("Delete this fill");
  await member.ok("DELETE", `/api/fills/${id}`); expect(there(id)).toBe(false); expect(lines("fill.deleted")).toHaveLength(1); expect(lines("choice.deleted")).toEqual([]);
});

test("once a decision is written, only an owner deletes the fill, and the history keeps the decision", async () => {
  await decide(member); await kept();
  expect(await see(owner, id)).toContain("Delete this fill"); await owner.ok("DELETE", `/api/fills/${id}`); expect(there(id)).toBe(false);
  const [gone, ...more] = lines("choice.deleted"); expect(more).toEqual([]); expect(gone!.subject).toBe("7001, cash, decided by Dana Whitlock");
  expect(JSON.parse(gone!.before)).toMatchObject({ fill_id: id, picked: "cash", decided_by: "Dana Whitlock", told: "Told both prices.", copay: 1500, cash_price: 1050, claim_keeps: 1200, cash_keeps: 750 });
});

test("taking the decision back doesn't open a way around it", async () => {
  await decide(member); await member.ok("DELETE", `/api/fills/${id}/choice`); await kept();
  await member.ok("PATCH", `/api/fills/${id}`, { copay: 1600 }); await kept();
  expect(() => db().prepare("update fill set decided_at = null where id = ?").run(id)).toThrow("never changed");
  await owner.ok("DELETE", `/api/fills/${id}`); expect(lines("choice.undone")).toHaveLength(1); expect(lines("choice.deleted")).toEqual([]);
});

test("fills decided on before this version get the mark, also when the decision was taken back", async () => {
  const back = (await ready(owner, "7002")).id, never = (await ready(owner, "7003")).id;
  await decide(owner); await owner.ok("PUT", `/api/fills/${back}/choice`, { picked: "insurance", by: "Luis", told: "" }); await owner.ok("DELETE", `/api/fills/${back}/choice`);
  const dir = mkdtempSync(path(tmpdir(), "decided-")), file = path(dir, "a.db");
  try {
    db().prepare("vacuum into ?").run(file); const d = new Database(file);
    d.exec("drop trigger fill_decided; drop trigger fill_stays_decided; alter table fill drop column decided_at"); d.prepare("delete from migrations where name = '0101_decided.sql'").run();
    migrate(d); const mark = (x: string) => (d.prepare("select decided_at from fill where id = ?").get(x) as { decided_at: string | null }).decided_at;
    expect(mark(id)).toBe((d.prepare("select created_at from choice where fill_id = ?").get(id) as { created_at: string }).created_at); expect(mark(back)).toBeTruthy(); expect(mark(never)).toBeNull(); d.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
