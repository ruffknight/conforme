import { parse } from "node-html-parser";

const UA = "conforme (website checker; +https://github.com/ruffknight/conforme)";
const MAX_BYTES = 5_000_000;
const BLOCK = new Set(["P", "DIV", "LI", "BR", "TD", "TR", "H1", "H2", "H3", "H4", "H5", "H6", "FOOTER", "SECTION", "HEADER", "ARTICLE", "ADDRESS", "LABEL", "OPTION", "DT", "DD"]);

// Pages worth reading, best first. Matched on whole words, so that "oral" is
// not "RAL" and "sobremesa" is not "sobre".
const word = (w) => new RegExp(`(?<![\\p{L}\\d])(?:${w})(?![\\p{L}\\d])`, "iu");
const PRIORITY = [
  word("privacidade|privacy|rgpd|gdpr|prote[cç][aã]o[- ]de[- ]dados"),
  word("termos|condi[cç][oõ]es|terms|legal|legais|aviso[- ]legal"),
  word("ral|lit[ií]gios?|livre[- ]resolu[cç][aã]o|arbitragem|reclama[cç][oõ]es"),
  word("contactos?|contacte|contact|contacts|contact[- ]us|fale[- ]connosco"),
  word("devolu[cç][oõ]es|devolu[cç][aã]o|reembolsos?|returns|refunds?"),
  word("cookies"),
  word("sobre[- ]n[oó]s|quem[- ]somos|quemsomos|about|about[- ]us|empresa"),
  word("acessibilidade|accessibility"),
];

async function readLimited(res) {
  const chunks = [];
  let size = 0;
  for await (const chunk of res.body ?? []) {
    size += chunk.length;
    if (size > MAX_BYTES) break;
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  const declared = /charset=["']?([\w-]+)/i.exec(res.headers.get("content-type") ?? "")?.[1]
    ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(bytes.subarray(0, 2048).toString("latin1"))?.[1]
    ?? "utf-8";
  try { return new TextDecoder(declared).decode(bytes); } catch { return new TextDecoder().decode(bytes); }
}

function textOf(node) {
  if (node.nodeType === 3) return node.text;
  if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|SVG)$/.test(node.tagName ?? "")) return "";
  const inner = node.childNodes.map(textOf).join("");
  return BLOCK.has(node.tagName) ? `\n${inner}\n` : inner;
}

const resolve = (raw, base) => { try { return new URL(raw, base); } catch { return null; } };

export function readPage(html, url, setCookies = []) {
  const root = parse(html, { comment: false });
  const base = root.querySelector("base[href]")?.getAttribute("href");
  const baseUrl = base ? resolve(base, url)?.href ?? url : url;
  const links = root.querySelectorAll("a[href], area[href]").map((a) => {
    const raw = a.getAttribute("href").trim();
    const label = [a.text, a.getAttribute("aria-label"), a.getAttribute("title"), ...a.querySelectorAll("img").map((i) => i.getAttribute("alt"))]
      .filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
    return { raw, url: resolve(raw, baseUrl), label };
  });
  const text = textOf(root).replace(/\u00a0/g, " ").replace(/[ \t\r]+/g, " ").replace(/\s*\n\s*/g, "\n").trim();
  return { url, root, links, text, html, baseUrl, setCookies };
}

const pathOf = (u) => { try { return decodeURIComponent(u.pathname); } catch { return u.pathname; } };
const bare = (host) => host.replace(/^www\./, "");

async function get(url, timeout) {
  const res = await fetch(url, {
    headers: { "user-agent": UA, "accept-language": "pt-PT,pt;q=0.9", accept: "text/html,application/xhtml+xml" },
    redirect: "follow",
    signal: AbortSignal.timeout(timeout),
  });
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !/html/i.test(type)) {
    await res.body?.cancel();
    return { error: res.ok ? `not a web page (${type || "no type"})` : `HTTP ${res.status}` };
  }
  return { page: readPage(await readLimited(res), res.url, res.headers.getSetCookie()) };
}

// A page that builds itself in the browser arrives with little to read. What is
// absent from it may still be on screen, so nobody should be told it is missing.
const isPartial = (p) => p.text.length < 200 || !p.links.length || p.text.length / p.html.length < 0.01;

/** Reads the home page and the most relevant pages it links to, on the same site. */
export async function crawl(start, { maxPages = 12, timeout = 15_000 } = {}) {
  const first = await get(start, timeout);
  if (first.error) throw new Error(`${start}: ${first.error}`);
  const home = first.page;
  const host = bare(new URL(home.url).host);
  const strip = (u) => { const c = new URL(u); c.hash = ""; return c.href.replace(/\/$/, ""); };
  const seen = new Set([strip(home.url), strip(start)]);
  const queue = [];
  const enqueue = (page) => {
    for (const l of page.links) {
      if (!l.url || !/^https?:$/.test(l.url.protocol) || bare(l.url.host) !== host) continue;
      if (/\.(pdf|jpe?g|png|webp|svg|gif|zip|mp4|docx?)$/i.test(l.url.pathname)) continue;
      const key = strip(l.url);
      if (seen.has(key)) continue;
      const where = `${pathOf(l.url)} ${l.label.length < 60 ? l.label : ""}`;
      const rank = PRIORITY.findIndex((p) => p.test(where));
      if (rank === -1) continue;
      seen.add(key);
      queue.push({ url: l.url.href, rank });
    }
    queue.sort((a, b) => a.rank - b.rank);
  };
  enqueue(home);
  const pages = [home];
  const landed = new Set([strip(home.url)]);
  const failed = [];
  while (queue.length && pages.length + failed.length < maxPages) {
    const batch = queue.splice(0, Math.min(3, maxPages - pages.length - failed.length));
    const got = await Promise.all(batch.map(({ url }) => get(url, timeout).catch((e) => ({ error: e.message })).then((r) => ({ url, ...r }))));
    for (const r of got) {
      if (r.error) { failed.push({ url: r.url, error: r.error }); continue; }
      const at = strip(r.page.url);
      if (bare(new URL(at).host) !== host || landed.has(at)) continue;
      landed.add(at);
      pages.push(r.page);
      enqueue(r.page);
    }
  }
  return { home, pages, failed, partial: isPartial(home) };
}
