// Background function (up to 15 minutes): does the actual Google Sheet sync.
// Started by the nightly schedule or the "Sync now" button. Protected by a token only the app knows.
import { createHash, timingSafeEqual } from "node:crypto";
import { db } from "./_lib/db.ts";
import { runSheetSync, syncToken } from "./_lib/sheets.ts";

const same = (a: string, b: string) => {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
};

export default async (req: Request): Promise<Response> => {
  if (!same(req.headers.get("x-sync-token") || "", syncToken())) return new Response("Not allowed", { status: 403 });
  const result = await runSheetSync(db());
  console.log("sheet sync:", result.ok ? "ok" : "failed", result.message);
  return new Response("done", { status: 202 });
};
