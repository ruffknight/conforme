import { findNifs, validNif } from "./nif.js";
import { costNotes, findPhones } from "./phone.js";
import { scan } from "./trackers.js";

// The day someone last went through every source listed in docs/rules.md. Change it only after
// doing that: reports show it, and warn once it is more than STALE_DAYS old.
export const RULES_REVIEWED = "2026-12-29";
export const STALE_DAYS = 180;

// Every check returns { status, key, data }. The wording lives in messages.js.
//   pass    found what the rule asks for
//   fail    looked where it should be and it is not there
//   review  a person has to decide
//   skip    does not apply to this site
// Being wrong about "fail" accuses someone, so it needs a page that could be read.
const pass = (key = "pass", data = {}) => ({ status: "pass", key, data });
const fail = (key = "fail", data = {}) => ({ status: "fail", key, data });
const review = (key = "review", data = {}) => ({ status: "review", key, data });
const skip = (key = "skip", data = {}) => ({ status: "skip", key, data });

const path = (url) => { const u = new URL(url); return u.pathname + u.search; };
// "Not there" is only a fail when the page arrived complete.
const absent = (site, hint, key = "fail", data = {}) =>
  site.partial || (hint && site.pages.some((p) => hint.test(p.html))) ? review("unseen", data) : fail(key, data);
// What a page says beyond the menus and footer it shares with the home page.
const own = (site, page) => { const home = new Set(site.home.text.split("\n")); return page.text.split("\n").filter((l) => !home.has(l)).join("\n"); };
const all = (site) => site.pages.map((p) => p.text).join("\n");
const hostIs = (link, host) => link.url && (link.url.hostname === host || link.url.hostname.endsWith(`.${host}`));

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const POSTCODE = /(?<!\d)\d{4}\s?[-–]\s?\d{3}(?!\d)/;
const REGISTRY = /conservat[óo]ria|registo comercial|matr[íi]cula|certid[ãa]o permanente|capital social/i;
const COMPLAINTS = /livro de reclama[çc][õo]es|complaints? book/i;
const BOOK_IN_CODE = /livroreclamacoes\.pt(?!\.[a-z])/i;
const ADR = /resolu[çc][ãa]o alternativa de lit[íi]gios|\bRAL\b|arbitragem de (?:conflitos de )?consumo|centro de (?:arbitragem|informa[çc][ãa]o,? media[çc][ãa]o)|alternative dispute resolution|CNIACC|CICAP|CIMPAS|TRIAVE/i;
const ADR_HOSTS = ["cniacc.pt", "cicap.pt", "ciab.pt", "centroarbitragemlisboa.pt", "triave.pt", "cimpas.pt", "consumoalgarve.pt", "cacrc.pt", "arbitragemauto.pt", "consumidor.gov.pt"];
const PRIVACY = /privacidade|prote[çc][ãa]o de dados|privacy|rgpd|gdpr/i;
const WITHDRAWAL = /livre resolu[çc][ãa]o|direito de (?:retrata[çc][ãa]o|arrependimento)|right (?:of withdrawal|to withdraw)|withdrawal (?:right|period)/i;
const FOURTEEN = /(?:14|catorze|quatorze|fourteen)\s*(?:\(\s*\w+\s*\)\s*)?(?:dias|days)|(?:[3-9]\d|1[5-9]|2\d)\s+(?:dias|days)/i;
const SHOP = /add[_-]to[_-]cart|woocommerce|cdn\.shopify\.com|\/cart\/add|data-product-id|prestashop|"@type"\s*:\s*"Offer"/i;
const SHOP_TEXT = /adicionar ao (?:carrinho|cesto)|comprar agora|finalizar compra|add to cart|checkout/i;
const MARKETING = /newsletter|marketing|promo[çc]|novidades|publicidade|cookies?|consent|parceiros|partners|offers/i;

export const isShop = (site) => site.pages.some((p) => SHOP.test(p.html) || SHOP_TEXT.test(p.text));

const collectsData = (site) => site.pages.some((p) =>
  p.root.querySelectorAll("form").some((f) => f.querySelector('input[type="email"], input[type="tel"], textarea, input[name*="mail"], input[name*="nome"]')));

export const CHECKS = [
  {
    id: "identity",
    law: "DL 7/2004, art. 10.º",
    url: "https://www.wipo.int/wipolex/en/legislation/details/5537",
    run(site) {
      const text = all(site);
      const nifs = findNifs(text);
      const good = nifs.filter(validNif);
      if (nifs.length && !good.length) return fail("badNif", { nif: nifs[0] });
      const missing = [];
      if (!good.length) missing.push("nif");
      const mail = EMAIL.test(text) || site.pages.some((p) => p.links.some((l) => /^mailto:/i.test(l.raw) || /\/cdn-cgi\/l\/email-protection/.test(l.raw)));
      if (!mail) missing.push("email");
      if (!POSTCODE.test(text)) missing.push("address");
      if (missing.length) return absent(site, null, "missing", { missing });
      return REGISTRY.test(text) ? pass("pass", { nif: good[0] }) : review("registry", { nif: good[0] });
    },
  },
  {
    id: "complaints-book",
    law: "DL 156/2005, art. 5.º-B, n.º 2",
    url: "https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=737&tabela=leis",
    consumers: true,
    run(site) {
      const linked = (p) => p.links.some((l) => hostIs(l, "livroreclamacoes.pt"));
      if (linked(site.home)) return pass();
      const other = site.pages.find(linked);
      if (other) return review("notHome", { page: path(other.url) });
      return COMPLAINTS.test(all(site)) || site.pages.some((p) => p.links.some((l) => COMPLAINTS.test(l.label))) ? absent(site, BOOK_IN_CODE, "noLink") : absent(site, BOOK_IN_CODE);
    },
  },
  {
    id: "dispute-resolution",
    law: "Lei 144/2015, art. 18.º",
    url: "https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=2425&tabela=leis",
    consumers: true,
    run(site) {
      const linked = site.pages.some((p) => p.links.some((l) => ADR_HOSTS.some((h) => hostIs(l, h))));
      const text = all(site);
      const named = ADR.test(text);
      const address = ADR_HOSTS.some((h) => text.toLowerCase().includes(h));
      if (named && (linked || address)) return pass();
      return named || linked ? review("incomplete") : review("none");
    },
  },
  {
    id: "eu-odr-link",
    law: "Regulamento (UE) 2024/3228",
    url: "https://www.gov.pt/servicos/recorrer-a-resolucao-de-litigios-em-linha",
    consumers: true,
    run(site) {
      const page = site.pages.find((p) => p.links.some((l) => l.url && /(?:^|\.)ec\.europa\.eu$/.test(l.url.hostname) && /\/odr/i.test(l.url.pathname)) || /ec\.europa\.eu\/(?:consumers\/)?odr/i.test(p.text));
      return page ? review("review", { page: path(page.url) }) : pass();
    },
  },
  {
    id: "phone-cost",
    law: "DL 59/2021, art. 3.º (Lei 14/2023)",
    url: "https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=3629&tabela=leis",
    consumers: true,
    run(site) {
      const bare = [];
      const wrong = [];
      let any = false;
      // Legal pages quote other people's numbers (the CNPD, arbitration centres),
      // so only the home and contact pages speak for the business.
      for (const p of site.pages.filter((x) => x === site.home || /contact|fale-connosco|sobre-nos|quem-?somos|about/i.test(path(x.url)))) {
        const phones = findPhones(p);
        if (!phones.size) continue;
        any = true;
        const notes = costNotes(p.text);
        if (notes.price) continue;
        const kinds = new Set(phones.values());
        const lacking = [...kinds].filter((k) => k === "special" || !notes[k]);
        if (!lacking.length) continue;
        (notes.fixed || notes.mobile || notes.free ? wrong : bare).push({ page: path(p.url), numbers: [...phones].filter(([, k]) => lacking.includes(k)).map(([n]) => n) });
      }
      if (!any) return skip();
      if (bare.length) return absent(site, null, "fail", { page: bare[0].page, number: bare[0].numbers[0], pages: bare.length });
      if (wrong.length) return review("mismatch", { page: wrong[0].page, number: wrong[0].numbers[0] });
      return pass();
    },
  },
  {
    id: "privacy-policy",
    law: "RGPD, art. 13.º",
    url: "https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=2961&tabela=leis",
    run(site) {
      const links = site.home.links.filter((l) => PRIVACY.test(l.label) || (l.url && PRIVACY.test(decodeURIComponent(l.url.pathname.replace(/%(?![0-9a-f]{2})/gi, "%25")))));
      const policy = site.pages.find((p) => p !== site.home && PRIVACY.test(path(p.url)) && p.text.length > 800)
        ?? site.pages.find((p) => p.text.length > 800 && /pol[íi]tica de privacidade|privacy policy/i.test(p.root.querySelector("h1")?.text ?? ""));
      if (!policy) {
        if (links.length) {
          const broken = site.failed.find((f) => PRIVACY.test(f.url));
          return broken ? fail("broken", { page: path(broken.url), error: broken.error }) : review("unread");
        }
        return collectsData(site) || site.pages.some((p) => scan(p).active.size) ? absent(site, /privacidade|privacy[-_ ]policy/i) : review("none");
      }
      const t = own(site, policy);
      if (t.length < 800) return review("unread");
      const missing = [];
      if (!/finalidade|para que (?:usamos|utilizamos|servem)|purposes?/i.test(t)) missing.push("purpose");
      if (!/conserva[çc]|conservad|prazo|durante quanto tempo|retention|retain/i.test(t)) missing.push("retention");
      if (!/apagamento|direito (?:de|ao) (?:acesso|esquecimento)|retifica|rectifica|right (?:of|to) (?:access|erasure)/i.test(t)) missing.push("rights");
      if (!/CNPD|Comiss[ãa]o Nacional de Prote[çc][ãa]o de Dados|autoridade de controlo|supervisory authority/i.test(t)) missing.push("authority");
      return missing.length ? review("incomplete", { page: path(policy.url), missing }) : pass("pass", { page: path(policy.url) });
    },
  },
  {
    id: "trackers",
    law: "Lei 41/2004, art. 5.º",
    url: "https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=707&tabela=leis",
    run(site) {
      const results = site.pages.map(scan);
      const join = (k) => [...new Set(results.flatMap((r) => [...r[k]]))];
      const active = join("active");
      const consent = join("consent");
      const cookies = join("cookies");
      const embeds = join("embeds");
      if (cookies.length) return fail("cookies", { cookies });
      // A tag manager can load the consent request itself, which the HTML does not show.
      if (active.includes("Google Tag Manager") && !consent.length) return review("tagManager", { services: active });
      if (active.length && !consent.length) return fail("fail", { services: active });
      if (active.length) return review("managed", { services: active, consent });
      if (embeds.length) return review("embeds", { services: embeds });
      return pass();
    },
  },
  {
    id: "ticked-boxes",
    law: "RGPD, art. 4.º, n.º 11",
    url: "https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=2961&tabela=leis",
    run(site) {
      let seen = false;
      for (const p of site.pages) {
        for (const box of p.root.querySelectorAll('input[type="checkbox"]')) {
          const id = box.getAttribute("id");
          const label = (id && p.root.querySelectorAll("label").find((l) => l.getAttribute("for") === id)) || box.closest("label");
          const words = [label?.text, box.getAttribute("name"), id, box.getAttribute("aria-label")].filter(Boolean).join(" ");
          if (!MARKETING.test(words)) continue;
          if (/necess[áa]ri|necessary|essencia|essential/i.test(words)) continue;
          seen = true;
          if (box.hasAttribute("checked")) return fail("fail", { page: path(p.url), label: (label?.text ?? words).replace(/\s+/g, " ").trim().slice(0, 80) });
        }
      }
      return seen ? pass() : skip();
    },
  },
  {
    id: "withdrawal",
    law: "DL 24/2014, arts. 4.º e 10.º",
    url: "https://www.pgdlisboa.pt/leis/lei_mostra_articulado.php?nid=2062&tabela=leis",
    consumers: true,
    shop: true,
    run(site) {
      const page = site.pages.find((p) => WITHDRAWAL.test(p.text));
      if (page) return FOURTEEN.test(page.text) ? pass("pass", { page: path(page.url) }) : review("noPeriod", { page: path(page.url) });
      return site.shopDeclared ? absent(site, null) : review("none");
    },
  },
  {
    id: "accessibility",
    law: "DL 82/2022",
    url: "https://www.garrigues.com/pt/pt-PT/news/primeiro-prazo-do-novo-regime-juridico-da-acessibilidade-termina-em-junho-2025-com-novas",
    consumers: true,
    shop: true,
    run(site) {
      return site.pages.some((p) => p.links.some((l) => /acessibilidade|accessibility/i.test(l.label))) ? pass() : review();
    },
  },
];
