import { crawl } from "./crawl.js";
import { CHECKS, isShop, RULES_REVIEWED, STALE_DAYS } from "./checks.js";
import { MESSAGES } from "./messages.js";

/**
 * Check a website.
 * @param {string} url
 * @param {{ lang?: "pt"|"en", shop?: boolean, consumers?: boolean, maxPages?: number, timeout?: number, now?: Date }} [options]
 *   shop: leave undefined to detect it. consumers: false for sites that never sell to consumers.
 */
export async function check(url, options = {}) {
  const { lang = "pt", shop, consumers = true, maxPages, timeout, now = new Date() } = options;
  const start = /^https?:\/\//i.test(url) ? url : `https://${url}`;
  const site = await crawl(start, { maxPages, timeout });
  site.shopDeclared = shop === true;
  const selling = shop ?? isShop(site);
  const m = MESSAGES[lang];
  const results = CHECKS.map((c) => {
    const base = { id: c.id, title: m.checks[c.id].title, law: c.law, lawUrl: c.url };
    if (c.consumers && !consumers) return { ...base, status: "skip", message: m.skipConsumers };
    if (c.shop && !selling) return { ...base, status: "skip", message: m.skipShop };
    const r = c.run(site);
    return { ...base, status: r.status, message: m.checks[c.id][r.key](r.data) };
  });
  const count = (s) => results.filter((r) => r.status === s).length;
  return {
    url: site.home.url,
    checkedAt: now.toISOString(),
    rulesReviewed: RULES_REVIEWED,
    rulesStale: now - new Date(RULES_REVIEWED) > STALE_DAYS * 86_400_000,
    lang,
    shop: selling,
    partial: site.partial,
    pages: site.pages.map((p) => p.url),
    failedPages: site.failed,
    summary: { pass: count("pass"), fail: count("fail"), review: count("review"), skip: count("skip") },
    results,
  };
}
