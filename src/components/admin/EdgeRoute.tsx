"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge, Button, Card, Field, INPUT, INPUT_H, Notice, Stats, TABLE, Toggle } from "@/components/admin/ui";

type Health = { fails: number; oks: number; at: string; why: string; ms?: number; certDays?: number };
type State = {
  mode: "normal" | "fast";
  active: string[];
  health: Record<string, Health>;
  ref: { ok: boolean; at: string; why: string; ms?: number };
  pages: { status: string; at: string };
  certDays: number | null;
  lastSwitch: string | null;
  fallbackAt: string | null;
  reason: string;
  probeAt: string | null;
  probe: Record<string, string>;
  log: { at: string; text: string }[];
};
type Data = { state: State; enabled: boolean; tokenSet: boolean; candidates: string[] };

const ist = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", second: "2-digit" }) : "—";

/** Admin → Fast India routing (lib/edgeRoute.ts). */
export default function EdgeRoute() {
  const [data, setData] = useState<Data | null>(null);
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState("");
  const [msg, setMsg] = useState<{ tone: "success" | "danger"; text: string } | null>(null);

  const load = useCallback(async () => {
    const r = await fetch("/api/admin/edge-route", { cache: "no-store" });
    if (r.ok) setData(await r.json());
  }, []);
  useEffect(() => {
    load();
    const t = setInterval(load, 15_000);
    return () => clearInterval(t);
  }, [load]);

  const act = async (body: Record<string, unknown>) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/admin/edge-route", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json();
      if (!r.ok) setMsg({ tone: "danger", text: j.error ?? "Something went wrong." });
      else setMsg({ tone: "success", text: j.message ?? j.result?.detail ?? "Done." });
      if (body.action === "token" && r.ok) setToken("");
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <Card><p className="text-sm text-slate-500">Loading…</p></Card>;
  const s = data.state;

  return (
    <div className="space-y-6">
      <Stats
        items={[
          { label: "Route now", value: s.mode === "fast" ? "Fast (India)" : "Normal", tone: s.mode === "fast" ? "success" : "neutral", hint: s.reason || undefined },
          { label: "Live fast addresses", value: s.active.length ? s.active.length : "—", hint: s.active.join(", ") || undefined },
          { label: "Pages domain", value: s.pages.status, tone: s.pages.status === "active" ? "success" : "warning", hint: `checked ${ist(s.pages.at)}` },
          { label: "Certificate", value: s.certDays === null ? "—" : `${s.certDays} days left`, tone: s.certDays !== null && s.certDays < 15 ? "warning" : "neutral" },
        ]}
      />

      <Card title="Switch" description="On: the watchdog moves www to the fast India addresses once every check passes, and back to the normal route by itself the moment one fails. Off: the normal route, as before.">
        <div className="flex flex-wrap items-center gap-4">
          <Toggle
            checked={data.enabled}
            disabled={busy || (!data.tokenSet && !data.enabled)}
            onChange={(v) => act({ action: v ? "enable" : "disable" })}
            label={data.enabled ? "Fast India routing is ON" : "Fast India routing is OFF"}
          />
          <Button size="sm" disabled={busy} onClick={() => act({ action: "check" })}>
            Check now
          </Button>
        </div>
        {!data.tokenSet && <p className="mt-3 text-sm text-amber-700">Paste the Cloudflare token below first — without it the watchdog could not fall back, so it will not switch on.</p>}
        {msg && (
          <div className="mt-3">
            <Notice tone={msg.tone}>{msg.text}</Notice>
          </div>
        )}
      </Card>

      <Card
        title="Cloudflare token"
        description="Needs two permissions: Zone → DNS → Edit (admissionhands.com) and Account → Cloudflare Pages → Read. Saved write-only: it is never shown again. Saving checks it can really do both."
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Field label={data.tokenSet ? "Replace the saved token" : "Token"} htmlFor="cf-token" className="flex-1">
            <input
              id="cf-token"
              type="password"
              autoComplete="off"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className={`${INPUT} ${INPUT_H}`}
              placeholder={data.tokenSet ? "•••••••• saved" : ""}
            />
          </Field>
          <Button variant="primary" disabled={busy || token.trim().length < 30} onClick={() => act({ action: "token", token })}>
            Save token
          </Button>
        </div>
      </Card>

      <Card title="Addresses" description="Every 30 seconds each address is asked for the site's favicon with our name and certificate, and the bytes are compared with the normal route's. Two failures in a row take an address out; three passes in a row make a spare ready.">
        <div className={TABLE.wrap}>
          <table className={TABLE.table}>
            <thead className={TABLE.head}>
              <tr>
                <th className={TABLE.th}>Address</th>
                <th className={TABLE.th}>Status</th>
                <th className={TABLE.th}>Last check</th>
                <th className={TABLE.th}>Time</th>
                <th className={TABLE.th}>Jio / Airtel (every 30 min)</th>
              </tr>
            </thead>
            <tbody>
              <tr className={TABLE.row}>
                <td className={TABLE.td}>Normal route (pages.dev)</td>
                <td className={TABLE.td}>{s.ref.ok ? <Badge tone="success">ok</Badge> : <Badge tone="danger">{s.ref.why}</Badge>}</td>
                <td className={TABLE.td}>{ist(s.ref.at)}</td>
                <td className={TABLE.td}>{s.ref.ms ? `${s.ref.ms} ms` : "—"}</td>
                <td className={TABLE.td}>{Object.entries(s.probe).find(([ip]) => !data.candidates.includes(ip))?.[1] ?? "—"}</td>
              </tr>
              {data.candidates.map((ip) => {
                const h = s.health[ip];
                const live = s.active.includes(ip);
                return (
                  <tr key={ip} className={TABLE.row}>
                    <td className={TABLE.td}>
                      {ip} {live && <Badge tone="success">live</Badge>}
                    </td>
                    <td className={TABLE.td}>
                      {!h ? "—" : h.fails > 0 ? <Badge tone="danger">{h.why}</Badge> : h.oks >= 3 ? <Badge tone="success">ready</Badge> : <Badge tone="info">{`ok ×${h.oks}`}</Badge>}
                    </td>
                    <td className={TABLE.td}>{ist(h?.at)}</td>
                    <td className={TABLE.td}>{h?.ms ? `${h.ms} ms` : "—"}</td>
                    <td className={TABLE.td}>{s.probe[ip] ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-slate-500">Last city check {ist(s.probeAt)} · last switch {ist(s.lastSwitch)}{s.fallbackAt ? ` · last automatic fallback ${ist(s.fallbackAt)}` : ""}</p>
      </Card>

      <Card title="What happened" description="Newest first.">
        {s.log.length ? (
          <ul className="space-y-1.5 text-sm text-slate-700">
            {[...s.log].reverse().map((l, i) => (
              <li key={i}>
                <span className="text-slate-500">{ist(l.at)}</span> — {l.text}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">Nothing yet.</p>
        )}
      </Card>
    </div>
  );
}
