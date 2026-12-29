import { MESSAGES } from "./messages.js";

const MARK = { pass: "✓", fail: "✗", review: "!", skip: "·" };
const CODE = { pass: 32, fail: 31, review: 33, skip: 90 };
const ORDER = ["fail", "review", "pass", "skip"];
const sorted = (r) => ORDER.flatMap((s) => r.results.filter((x) => x.status === s));

// Text from websites reaches the terminal and Markdown files: drop control
// characters, and escape what Markdown would read as markup.
const plain = (s) => String(s).replace(/[\u0000-\u001f\u007f-\u009f]/g, " ");
const md = (s) => plain(s).replace(/[\\|<>`*_[\]]/g, "\\$&");

function wrap(text, width, indent) {
  const lines = [""];
  for (const word of text.split(" ")) {
    if (lines.at(-1) && lines.at(-1).length + word.length + 1 > width) lines.push("");
    lines[lines.length - 1] += (lines.at(-1) ? " " : "") + word;
  }
  return lines.join(`\n${indent}`);
}

export function toText(r, { color = false, width = 80 } = {}) {
  const m = MESSAGES[r.lang];
  const paint = (code, s) => (color ? `\x1b[${code}m${s}\x1b[0m` : s);
  const out = ["", `  ${paint(1, plain(r.url))}`, `  ${paint(90, m.ui.read(r.pages.length) + (r.shop ? `, ${m.ui.shop}` : ""))}`, ""];
  if (r.partial) out.push(`  ${paint(33, wrap(m.ui.empty, width - 4, "  "))}`, "");
  if (r.rulesStale) out.push(`  ${paint(33, wrap(m.ui.stale(r.rulesReviewed), width - 4, "  "))}`, "");
  for (const x of sorted(r)) {
    out.push(`  ${paint(CODE[x.status], MARK[x.status])} ${paint(x.status === "skip" ? 90 : 1, x.title)}  ${paint(90, x.law)}`);
    if (x.status !== "skip") out.push(`    ${wrap(plain(x.message), width - 6, "    ")}`);
  }
  if (r.failedPages.length) out.push("", `  ${m.ui.failed}:`, ...r.failedPages.map((f) => `    ${plain(f.url)} (${plain(f.error)})`));
  out.push("", `  ${ORDER.slice(0, 3).map((s) => paint(CODE[s], `${r.summary[s]} ${m.status[s].toLowerCase()}`)).join("   ")}`, `  ${paint(90, wrap(`${m.ui.disclaimer} ${m.ui.reviewed(r.rulesReviewed)}`, width - 4, "  "))}`, "");
  return out.join("\n");
}

export function toMarkdown(r) {
  const m = MESSAGES[r.lang];
  const out = [`# ${m.ui.report}`, "", `${md(r.url)}, ${r.checkedAt.slice(0, 10)}`, ""];
  if (r.partial) out.push(`> ${m.ui.empty}`, "");
  if (r.rulesStale) out.push(`> ${m.ui.stale(r.rulesReviewed)}`, "");
  out.push(`| ${m.ui.topic} | ${m.ui.result} | | ${m.ui.law} |`, "|---|---|---|---|");
  for (const x of sorted(r)) out.push(`| ${x.title} | **${m.status[x.status]}** | ${md(x.message)} | [${x.law}](${x.lawUrl}) |`);
  if (r.failedPages.length) out.push("", `${m.ui.failed}:`, "", ...r.failedPages.map((f) => `- ${md(f.url)} (${md(f.error)})`));
  out.push("", `_${m.ui.disclaimer} ${m.ui.reviewed(r.rulesReviewed)}_`, "");
  return out.join("\n");
}
