import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";
import { check } from "../src/index.js";
import { CHECKS, RULES_REVIEWED } from "../src/checks.js";
import { MESSAGES } from "../src/messages.js";
import { toMarkdown, toText } from "../src/report.js";
import { FOOTER, LONG, serve, shop } from "./server.js";

const by = (r) => Object.fromEntries(r.results.map((x) => [x.id, x.status]));
const run = async (t, routes, options) => check(await serve(t, routes), options);
const swap = (from, to) => Object.fromEntries(Object.entries(shop()).map(([k, v]) => [k, v.replaceAll(from, to)]));

test("a complete shop passes everything", async (t) => {
  const r = await run(t, shop());
  assert.equal(r.shop, true);
  assert.deepEqual(r.results.filter((x) => !["pass", "skip"].includes(x.status)), []);
});

const FILLER = `<a href="/">Início</a><p>${"Fazemos loiça à mão em Portugal. ".repeat(10)}</p>`;

test("a bare site is told what is missing", async (t) => {
  const r = await run(t, { "/": `<h1>Olá</h1>${FILLER}<p>Ligue 912 345 678</p><form><input type="email"></form><script>fbq('init', '1')</script>` });
  const s = by(r);
  for (const id of ["identity", "complaints-book", "phone-cost", "privacy-policy", "trackers"]) assert.equal(s[id], "fail", id);
  assert.equal(s["dispute-resolution"], "review");
  assert.equal(s.withdrawal, "skip");
  assert.equal(r.partial, false);
});

test("complaints book: named without a link, and linked away from the home page", async (t) => {
  assert.equal(by(await run(t, swap("https://www.livroreclamacoes.pt/Inicio/", "#")))["complaints-book"], "fail");
  const home = shop()["/"].replace("https://www.livroreclamacoes.pt/Inicio/", "#");
  assert.equal(by(await run(t, shop({ "/": home })))["complaints-book"], "review");
});

test("complaints book: a look-alike domain does not count", async (t) => {
  assert.equal(by(await run(t, swap("www.livroreclamacoes.pt", "livroreclamacoes.pt.example.com")))["complaints-book"], "fail");
});

test("a site built in the browser is never told something is missing", async (t) => {
  const app = await run(t, { "/": `<div id="root"></div><form><input type="email"></form><script src="/app.js"></script>` }, { shop: true });
  assert.equal(app.partial, true);
  assert.equal(app.summary.fail, 0);
  assert.match(toText(app).replace(/\s+/g, " "), /construído em grande parte no browser/);
  const footer = await run(t, { "/": `${FILLER}<script>window.data = {"link":"https://www.livroreclamacoes.pt"}</script>` });
  assert.equal(by(footer)["complaints-book"], "review");
});

test("other people's phone numbers on legal pages are ignored", async (t) => {
  const privacy = shop()["/privacidade"] + "<p>CNPD, tel. 213 928 400</p>";
  assert.equal(by(await run(t, shop({ "/privacidade": privacy.replaceAll("(Chamada para a rede fixa nacional)", "") })))["phone-cost"], "pass");
});

test("a policy page whose text is not in the HTML is not judged", async (t) => {
  const menu = `<nav>${LONG}</nav>`;
  const r = await run(t, shop({ "/": menu + shop()["/"], "/privacidade": `${menu}<h1>Política de privacidade</h1>${FOOTER}` }));
  assert.match(r.results.find((x) => x.id === "privacy-policy").message, /não consegui ler/);
});

test("words that merely contain a legal word are not followed", async (t) => {
  const r = await run(t, { "/": `${FILLER}<a href="/higiene-oral">Oral</a><a href="/sobremesa">Sobremesas</a><a href="/termos-e-condicoes">T</a>`, "/higiene-oral": "x", "/sobremesa": "x", "/termos-e-condicoes": "x" });
  assert.deepEqual(r.pages.map((u) => new URL(u).pathname), ["/", "/termos-e-condicoes"]);
});

test("invalid tax number", async (t) => {
  const r = await run(t, swap("500 000 000", "500 000 001"));
  assert.match(r.results[0].message, /500000001 não é válido/);
});

test("phone wording must match the type of number", async (t) => {
  assert.equal(by(await run(t, swap("210000000", "912345678")))["phone-cost"], "review");
  assert.equal(by(await run(t, swap("(Chamada para a rede fixa nacional)", "")))["phone-cost"], "fail");
});

test("link to the closed EU platform", async (t) => {
  assert.equal(by(await run(t, swap("https://www.cniacc.pt", "https://ec.europa.eu/consumers/odr/")))["eu-odr-link"], "review");
});

test("privacy policy: broken link, and one without the main points", async (t) => {
  const broken = shop(); delete broken["/privacidade"];
  const b = await run(t, broken);
  assert.equal(by(b)["privacy-policy"], "fail");
  assert.equal(b.failedPages.length, 1);
  assert.equal(by(await run(t, shop({ "/privacidade": `<h1>Política de privacidade</h1>${LONG}${FOOTER}` })))["privacy-policy"], "review");
});

test("trackers: alone, with a consent tool, and set by the server", async (t) => {
  const tag = `<script src="https://www.googletagmanager.com/gtag/js?id=G-X"></script>`;
  assert.equal(by(await run(t, shop({ "/": shop()["/"] + tag }))).trackers, "fail");
  assert.equal(by(await run(t, shop({ "/": `${shop()["/"]}${tag}<script src="https://consent.cookiebot.com/uc.js"></script>` }))).trackers, "review");
  assert.equal(by(await run(t, shop({ "/": `${shop()["/"]}${tag}<script src="https://www.googletagmanager.com/gtm.js?id=GTM-X"></script>` }))).trackers, "review");
  assert.equal(by(await run(t, shop({ "/": { headers: { "set-cookie": "_ga=1; Path=/" }, body: shop()["/"] } }))).trackers, "fail");
});

test("ticked consent box fails, a ticked necessary cookie box does not", async (t) => {
  const box = (label) => shop({ "/": `${shop()["/"]}<label><input type="checkbox" checked> ${label}</label>` });
  assert.equal(by(await run(t, box("Quero receber a newsletter")))["ticked-boxes"], "fail");
  assert.equal(by(await run(t, box("Cookies necessários")))["ticked-boxes"], "skip");
});

test("withdrawal: declared shop fails, detected shop asks for review", async (t) => {
  const routes = swap("Tem direito de livre resolução no prazo de 14 dias.", "");
  assert.equal(by(await run(t, routes, { shop: true })).withdrawal, "fail");
  assert.equal(by(await run(t, routes)).withdrawal, "review");
  assert.equal(by(await run(t, routes, { shop: false })).withdrawal, "skip");
});

test("sites that do not sell to consumers skip the consumer rules", async (t) => {
  const s = by(await run(t, shop(), { consumers: false }));
  for (const c of CHECKS) assert.equal(s[c.id] === "skip", Boolean(c.consumers) || c.id === "ticked-boxes", c.id);
});

test("reads at most the pages it was told to, and stays on the site", async (t) => {
  const many = Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`/termos-${i}`, "<p>x</p>"]));
  const links = Object.keys(many).map((k) => `<a href="${k}">t</a>`).join("") + `<a href="http://localhost:1/privacidade">fora</a>`;
  const r = await run(t, { "/": links, ...many }, { maxPages: 5 });
  assert.equal(r.pages.length, 5);
  assert.equal(r.failedPages.length, 0);
});

test("both languages word every check", () => {
  const shape = (l) => Object.entries(MESSAGES[l].checks).map(([k, v]) => `${k}:${Object.keys(v).sort()}`).sort();
  assert.deepEqual(shape("pt"), shape("en"));
  assert.deepEqual(Object.keys(MESSAGES.pt.checks).sort(), CHECKS.map((c) => c.id).sort());
});

test("text from a site cannot inject terminal codes or Markdown", async (t) => {
  const r = await run(t, { "/": `<label><input type="checkbox" checked> newsletter \u001b[2J | <img src=x> </label>` });
  assert.ok(!toText(r).includes("\u001b"));
  const row = toMarkdown(r).split("\n").find((l) => l.includes("newsletter"));
  assert.ok(row.includes("\\|"));
});

test("reports carry the review date and warn when the rules are old", async (t) => {
  const url = await serve(t, shop());
  const day = 86_400_000;
  const reviewed = new Date(RULES_REVIEWED).getTime();
  const fresh = await check(url, { now: new Date(reviewed + 179 * day) });
  const old = await check(url, { now: new Date(reviewed + 181 * day) });
  assert.equal(fresh.rulesStale, false);
  assert.equal(old.rulesStale, true);
  for (const print of [toText, toMarkdown]) {
    assert.match(print(fresh), new RegExp(RULES_REVIEWED));
    assert.doesNotMatch(print(fresh), /pode ter mudado/);
    assert.match(print(old).replace(/\s+/g, " "), /a lei pode ter mudado/);
  }
});

const cli = (...args) => new Promise((ok) => execFile(process.execPath, [join(import.meta.dirname, "../bin/conforme.js"), ...args], (e, stdout, stderr) => ok({ code: e?.code ?? 0, stdout, stderr })));

test("command line: exit codes and formats", async (t) => {
  const good = await serve(t, shop());
  const bad = await serve(t, { "/": FILLER });
  const [a, b, c, d, e] = await Promise.all([cli(good, "--json"), cli(bad, "--lang", "en"), cli("http://127.0.0.1:1"), cli(), cli(good, "--markdown")]);
  assert.equal(a.code, 0); assert.equal(JSON.parse(a.stdout).summary.fail, 0);
  assert.equal(b.code, 1); assert.match(b.stdout, /Complaints book/);
  assert.equal(c.code, 2); assert.match(c.stderr, /Could not check/);
  assert.equal(d.code, 2);
  assert.match(e.stdout, /^# Relatório de verificação/);
});
