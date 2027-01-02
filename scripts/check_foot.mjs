#!/usr/bin/env node
/**
 * The foot of the screen: what a finger really hits on the cookie choice, the nudges and the sticky bars (2027-01-02 —
 * until then the round "Call Expert" button lay over the cookie choice's "OK" on every phone).
 *   node scripts/check_foot.mjs [base] [--shots <dir>]
 * Sends nothing: our analytics calls are blocked. ~40 s, pages side by side.
 */
import { chromium } from "playwright";
import { blockAnalytics } from "./lib/noAnalytics.mjs";

const args = process.argv.slice(2);
const base = (args.find((a) => /^https?:/.test(a)) ?? "https://www.admissionhands.com").replace(/\/$/, "");
const shots = args.includes("--shots") ? args[args.indexOf("--shots") + 1] : null;
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
const SMALL = { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true };
const WIDE = (w) => ({ viewport: { width: w, height: 900 } });
// A visitor on a later page of the visit, for whom the next nudge due is the Telegram one (10 s) or the rank one (20 s).
const LATER = { visit: { pv: 5, nudged: false } };
const CASES = [
  ["/", PHONE], ["/md-ms-india", PHONE], ["/md-ms-india", SMALL], ["/neet-pg-cut-off-reduction", PHONE], ["/mbbs-india/fees", PHONE],
  ["/mbbs-india", PHONE], ["/", WIDE(1440)], ["/mbbs-india", WIDE(1440)], ["/mbbs-india", WIDE(1024)],
  ["/neet-pg-cut-off-reduction", PHONE, { ...LATER, wait: 24_000, nudge: true }], ["/mbbs-india/fees", WIDE(1440), { ...LATER, wait: 24_000, nudge: true }],
];

const browser = await chromium.launch();
let bad = 0;
await Promise.all(
  CASES.map(async ([path, device, more = {}], i) => {
    const ctx = await browser.newContext(device);
    await blockAnalytics(ctx);
    if (more.visit) await ctx.addInitScript((v) => sessionStorage.getItem("ah_visit_v1") ?? sessionStorage.setItem("ah_visit_v1", JSON.stringify(v)), more.visit);
    const page = await ctx.newPage();
    await page.goto(base + path, { waitUntil: "domcontentloaded", timeout: 45_000 });
    await page.waitForTimeout(3_000);
    await page.evaluate(() => window.scrollTo({ top: 1_200, behavior: "instant" }));
    // The round buttons leave after 4 s without a touch: look while they are there.
    await page.waitForTimeout(more.wait ?? 1_500);
    if (more.wait) await page.evaluate(() => window.scrollBy({ top: 60, behavior: "instant" }));
    await page.waitForTimeout(600);
    const r = await page.evaluate(() => {
      const say = (e) => (e ? `${e.tagName.toLowerCase()} "${(e.getAttribute("aria-label") || e.textContent || "").trim().slice(0, 40)}"` : "nothing");
      const shown = (e) => !!e && e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      const test = (box) =>
        [...box.querySelectorAll("button,a,input,select")].filter(shown).flatMap((x) => {
          const q = x.getBoundingClientRect();
          return [0.1, 0.5, 0.9].flatMap((f) => {
            const e = document.elementFromPoint(q.left + q.width * f, q.top + q.height / 2);
            return e && (x === e || x.contains(e)) ? [] : [`${say(x)} is under ${say(e?.closest("a,button") ?? e)}`];
          });
        });
      const find = (s) => [...document.querySelectorAll(s)].filter(shown);
      const parts = {
        consent: find('[aria-label="Cookie choice"]'),
        nudge: find('.animate-rise.fixed[role="dialog"], .animate-rise.fixed[role="status"]'),
        bar: find(".fixed.bottom-0.left-0.right-0, .fixed.bottom-6.left-1\\/2"),
        round: find(".float-contact"),
      };
      return { seen: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v.length])), under: [...new Set(Object.values(parts).flat().flatMap((b) => (b.matches("button") ? [] : test(b))))] };
    });
    const faults = [...r.under];
    if (more.nudge && !r.seen.nudge) faults.push("no nudge appeared: nothing was tested");
    if (!more.nudge && !r.seen.consent) faults.push("no cookie choice: nothing was tested");
    if (r.seen.nudge && r.seen.consent) faults.push("the cookie choice shows together with a nudge");
    if (faults.length) bad++;
    console.log(`${faults.length ? "FAIL" : "ok  "} ${path} @${device.viewport.width}${more.nudge ? " + nudge" : ""}  ${JSON.stringify(r.seen)}${faults.map((f) => `\n       ${f}`).join("")}`);
    if (shots) await page.screenshot({ path: `${shots}/foot_${i}.png` });
    await ctx.close();
  }),
);
await browser.close();
console.log(bad ? `\n${bad} of ${CASES.length} failed` : `\nall ${CASES.length} good`);
process.exit(bad ? 1 : 0);
