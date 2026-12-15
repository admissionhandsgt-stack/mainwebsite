/**
 * Settings for outside services, owned by the admin rather than the deploy.
 *
 * The point of this file is that a non-technical admin can change the WhatsApp
 * verification number, rotate the webhook secret or repoint the gateway
 * without anyone touching an environment variable or redeploying.
 *
 * **Server only.** These values include API keys, and everything in
 * `site_settings` reaches the browser through `SiteShell`. Nothing here may be
 * added to the allow-list in `/api/content/[resource]`, and no client
 * component may import this file.
 *
 * Environment variables still win where they are set, so a deploy can pin a
 * value the admin must not be able to change — and so the existing `.env.local`
 * setup keeps working with nothing to migrate.
 */

import { db } from "@/db/client";
import { sql } from "drizzle-orm";

export type IntegrationKey =
  | "whatsapp.verify.enabled"
  | "whatsapp.verify.number"
  | "whatsapp.gateway.url"
  | "whatsapp.gateway.api_key"
  | "whatsapp.webhook.secret"
  // The official sender, Meta's Cloud API (lib/waCloud.ts).
  | "whatsapp.cloud.enabled"
  | "whatsapp.cloud.token"
  | "whatsapp.cloud.waba_id"
  | "whatsapp.cloud.phone_number_id"
  | "whatsapp.cloud.template"
  | "whatsapp.cloud.hourly_cap"
  | "whatsapp.cloud.daily_cap"
  // The app secret that signs each delivery-webhook POST (/api/whatsapp/cloud),
  // once somebody pastes it; until then the route's own checks stand alone.
  | "whatsapp.cloud.app_secret"
  | "whatsapp.followups.enabled"
  // The counsellors' lead sheet (lib/leadSheet.ts): the service account's key
  // (a secret), the spreadsheet's id, and the last enquiry copied to its log.
  | "google.service_account"
  | "google.sheets.leads_id"
  | "google.sheets.last_lead_id"
  // The AH Counselor app's website-sync endpoint and its key (a secret).
  | "counselor.sync_url"
  | "counselor.sync_key"
  // MBBS/BDS students into the counsellor app as NEET UG (2026-11-11): "true" to send; how many a run (1 for the first).
  | "counselor.ug_enabled"
  | "counselor.ug_batch"
  // Its branch guide (JSON), and when it was last fetched (ms).
  | "counselor.branches"
  | "counselor.branches_at"
  // Who gets reminders and the morning digest: JSON [{ "name", "phone" }].
  | "alerts.staff"
  // Counselling notices approved by the owner in Zyn's Telegram flow (lib/zynNotices.ts): the endpoint, its key
  // (a secret), the switch, the cursor (last approved_at taken) and the last run's summary (JSON).
  | "zyn.notices.url"
  | "zyn.notices.key"
  | "zyn.notices.enabled"
  | "zyn.notices.cursor"
  | "zyn.notices.last"
  // Outreach email (2026-11-10): the mailbox it is sent from, and the Telegram bot the owner approves each one in.
  | "email.smtp.host"
  | "email.smtp.port"
  | "email.smtp.user"
  | "email.smtp.pass"
  | "email.from_name"
  | "telegram.bot.token"
  | "telegram.bot.chat_id"
  | "telegram.bot.secret"
  | "telegram.bot.link_code"
  | "outreach.enabled"
  | "outreach.daily_cap"
  | "outreach.imap_uid"
  | "email.imap.folders"
  | "email.imap.last_append"
  | "email.imap.host"
  // Fast India routing (lib/edgeRoute.ts, 2026-12-15): the Cloudflare token (secret), the account, the owner's switch and
  // the watchdog's state (JSON).
  | "cloudflare.dns.token"
  | "cloudflare.account_id"
  | "edge.route.enabled"
  | "edge.route.state"
  | "search.tavily.key"
  | "search.tavily.used"
  | "search.tavily.key2"
  | "search.tavily.used2"
  // Search research's review (lib/serpResearch.ts): "hourly" (default) or "weekly"; when the last one was sent.
  | "serp.digest"
  | "serp.digest.at"
  // What the research and hunt chase (lib/researchFocus.ts): "pg" (default) or "all".
  | "serp.focus"
  // The hourly call list for students our follow-ups did not reach (lib/staffAlerts.ts): failures listed up to here.
  | "followups.call_alert_until"
  // Gemini (lib/gemini.ts): the owner's AI Studio keys, up to four, comma-separated (write-only, rotated), an optional
  // model name, and today's call count.
  | "ai.gemini.keys"
  | "ai.gemini.model"
  | "ai.gemini.used"
  // The OCR bridge for the AH tool (lib/ocrBridge.ts): the addresses allowed to call it, its switch, the month's pages.
  | "ocr.bridge.allow_ips"
  | "ocr.bridge.enabled"
  | "ocr.bridge.used";

/**
 * The environment variable that overrides each key, where one exists.
 *
 * Checked first: an operator setting these deliberately should not have them
 * silently overridden from a web form.
 */
const ENV_OVERRIDE: Partial<Record<IntegrationKey, string>> = {
  "whatsapp.verify.number": "WHATSAPP_VERIFY_NUMBER",
  "whatsapp.webhook.secret": "WAHA_WEBHOOK_SECRET",
  "whatsapp.gateway.url": "WAHA_GATEWAY_URL",
  "whatsapp.gateway.api_key": "WAHA_API_KEY",
  // Fast India routing (lib/edgeRoute.ts): the owner pastes the token in the admin; a dev machine's .env.local wins.
  "cloudflare.dns.token": "CLOUDFLARE_API_TOKEN",
  "cloudflare.account_id": "CLOUDFLARE_ACCOUNT_ID",
};

/**
 * Short-lived cache.
 *
 * Every verification request reads these, and they change perhaps twice a
 * year. Thirty seconds keeps the database out of the hot path while keeping a
 * rotation from taking effect so slowly that someone thinks it failed.
 */
const TTL_MS = 30_000;
let cache: { at: number; values: Map<string, string> } | null = null;

async function load(): Promise<Map<string, string>> {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.values;

  const values = new Map<string, string>();
  try {
    const rows = (await db.execute(sql`
      SELECT key, value FROM integrations
    `)) as unknown as { key: string; value: string | null }[];
    for (const r of rows) if (r.value) values.set(r.key, r.value);
  } catch (error) {
    // A database blip must not take the gate down in the open position. An
    // empty map means "not configured", which disables the WhatsApp path and
    // makes the webhook refuse everything.
    console.error("[integrations] read failed:", error);
    if (cache) return cache.values;
  }

  cache = { at: Date.now(), values };
  return values;
}

/** Drops the cache so the next read sees a write made in this isolate. */
export function invalidateIntegrations() {
  cache = null;
}

export async function getIntegration(key: IntegrationKey): Promise<string | null> {
  const envName = ENV_OVERRIDE[key];
  const fromEnv = envName ? process.env[envName] : undefined;
  if (fromEnv && fromEnv.trim()) return fromEnv.trim();

  const values = await load();
  const v = values.get(key);
  return v && v.trim() ? v.trim() : null;
}

export async function getIntegrationFlag(key: IntegrationKey): Promise<boolean> {
  const v = await getIntegration(key);
  return v === "true" || v === "1";
}

/** Which keys are currently pinned by the environment, for the admin to show. */
export async function envPinnedKeys(): Promise<IntegrationKey[]> {
  return (Object.keys(ENV_OVERRIDE) as IntegrationKey[]).filter((k) => {
    const name = ENV_OVERRIDE[k];
    return Boolean(name && process.env[name]?.trim());
  });
}

export interface IntegrationRow {
  key: string;
  value: string | null;
  isSecret: boolean;
  updatedAt: string | null;
}

/** Every row, for the admin screen. Secrets are masked by the caller. */
export async function listIntegrations(prefix: string): Promise<IntegrationRow[]> {
  const rows = (await db.execute(sql`
    SELECT key, value, is_secret, updated_at
      FROM integrations
     WHERE key LIKE ${prefix + "%"}
     ORDER BY key
  `)) as unknown as Record<string, unknown>[];

  return rows.map((r) => ({
    key: r.key as string,
    value: (r.value as string) ?? null,
    isSecret: Boolean(r.is_secret),
    updatedAt: r.updated_at ? new Date(r.updated_at as string).toISOString() : null,
  }));
}

/**
 * Writes a value.
 *
 * Upserts rather than updates so a key added in a later release starts working
 * the moment the admin saves it, without needing its seed row to exist first.
 */
export async function setIntegration(key: IntegrationKey, value: string, isSecret = false) {
  await db.execute(sql`
    INSERT INTO integrations (key, value, is_secret, updated_at)
    VALUES (${key}, ${value}, ${isSecret}, now())
    ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value, updated_at = now()
  `);
  invalidateIntegrations();
}

/** Shows enough of a secret to recognise it, never enough to use it. */
export function maskSecret(value: string | null): string {
  if (!value) return "";
  if (value.length <= 8) return "••••••••";
  return `••••••••${value.slice(-4)}`;
}
