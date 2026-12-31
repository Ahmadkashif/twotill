import { api, download } from "@/server/api";
import { deleteFile, readFile } from "@/server/files";

const showInPage = ["application/pdf", "image/png", "image/jpeg", "image/webp"];

export const GET = api(({ ws, req, params }) => {
  const f = readFile(ws.id, params.id);
  return download(new Uint8Array(f.data), f.name, f.type, { inline: new URL(req.url).searchParams.has("view") && showInPage.includes(f.type) });
});

export const DELETE = api(({ ws, params }) => { ws.record("file.deleted", deleteFile(ws.id, params.id).name); });
