#!/usr/bin/env node
import { parseArgs } from "node:util";
import { check } from "../src/index.js";
import { toMarkdown, toText } from "../src/report.js";

const HELP = `
  conforme <url> [options]

  Checks a website for the things Portuguese law asks websites to show.

  --shop / --no-shop   say whether it is an online shop (default: detect)
  --no-consumers       the site never sells to consumers
  --lang pt|en         language of the report (default: pt)
  --markdown           print a Markdown report
  --json               print JSON
  --max-pages <n>      pages to read at most (default: 12)
  --timeout <seconds>  limit per page (default: 15)

  Exit code: 0 nothing missing, 1 something missing, 2 could not check.
`;

const stop = (message) => { console.error(message); process.exit(2); };

let args;
try {
  args = parseArgs({
    allowPositionals: true,
    allowNegative: true,
    options: {
      shop: { type: "boolean" }, consumers: { type: "boolean", default: true }, lang: { type: "string", default: "pt" },
      markdown: { type: "boolean" }, json: { type: "boolean" }, "max-pages": { type: "string", default: "12" },
      timeout: { type: "string", default: "15" }, help: { type: "boolean", short: "h" },
    },
  });
} catch (e) { stop(`${e.message}\n${HELP}`); }

const { values: v, positionals } = args;
if (v.help) { console.log(HELP); process.exit(0); }
if (positionals.length !== 1) stop(HELP);
if (!["pt", "en"].includes(v.lang)) stop("--lang must be pt or en");
const maxPages = Number(v["max-pages"]);
const seconds = Number(v.timeout);
if (!Number.isInteger(maxPages) || maxPages < 1) stop("--max-pages must be a whole number above 0");
if (!(seconds > 0)) stop("--timeout must be a number above 0");

try {
  const r = await check(positionals[0], { lang: v.lang, shop: v.shop, consumers: v.consumers, maxPages, timeout: seconds * 1000 });
  const color = process.stdout.isTTY && !process.env.NO_COLOR;
  console.log(v.json ? JSON.stringify(r, null, 2) : v.markdown ? toMarkdown(r) : toText(r, { color, width: Math.min(process.stdout.columns || 80, 100) }));
  process.exitCode = r.summary.fail ? 1 : 0;
} catch (e) {
  stop(`Could not check ${positionals[0]}: ${e.cause?.code ?? e.message}`);
}
