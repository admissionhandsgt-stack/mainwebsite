import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { getIntegration, getIntegrationFlag, setIntegration } from "@/lib/integrations";
import { CANDIDATES, readState, tick, verifyToken } from "@/lib/edgeRoute";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Admin → Fast India routing: the watchdog's state, its switch, the write-only Cloudflare token, and two buttons. */
export async function GET() {
  const auth = await requireAdmin();
  if (auth instanceof Response) return auth;
  const [state, enabled, token] = await Promise.all([readState(), getIntegrationFlag("edge.route.enabled"), getIntegration("cloudflare.dns.token")]);
  return NextResponse.json({ state, enabled, tokenSet: Boolean(token), candidates: CANDIDATES });
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (auth instanceof Response) return auth;
  let b: { action?: unknown; token?: unknown };
  try {
    b = await request.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
  switch (b.action) {
    case "token": {
      const t = typeof b.token === "string" ? b.token.trim() : "";
      if (!/^[A-Za-z0-9_-]{30,80}$/.test(t)) return NextResponse.json({ error: "That does not look like a Cloudflare API token." }, { status: 400 });
      const problem = await verifyToken(t);
      if (problem) return NextResponse.json({ error: problem }, { status: 400 });
      await setIntegration("cloudflare.dns.token", t, true);
      return NextResponse.json({ ok: true, message: "Token saved and checked: it can read the Pages domain and edit DNS." });
    }
    case "enable":
      await setIntegration("edge.route.enabled", "true");
      return NextResponse.json({ ok: true, result: await tick("try") });
    case "disable":
      // Off means off: back to the normal route now, and the watchdog will not switch to fast again until turned on.
      await setIntegration("edge.route.enabled", "false");
      return NextResponse.json({ ok: true, result: await tick("normal") });
    case "check":
      return NextResponse.json({ ok: true, result: await tick() });
    default:
      return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }
}
