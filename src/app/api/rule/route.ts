import { getSettings, saveSettings } from "@/product/book";
import { Settings } from "@/product/model";
import { api } from "@/server/api";

export const PUT = api(async ({ ws, body }) => {
  const old = getSettings(ws), g = await body(Settings);
  saveSettings(ws, g);
  ws.record("price.saved", `${g.steps.length} ${g.steps.length === 1 ? "step" : "steps"}`, old, g);
  return { settings: g };
});
