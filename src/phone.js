// Portuguese numbers with an optional +351: 2x fixed, 9x mobile, 800 free, 808/707/760 special.
const PHONE = /(?<![\d.,-])(?:(?:\+|00)351[\s.]?)?((?:2\d{2}|9[1236]\d|800|808|707|760|761|762|300)[\s.]?\d{3}[\s.]?\d{3}|2[12][\s.]\d{3}[\s.]\d{2}[\s.]\d{2})(?![\d])/g;
const NOT_PHONE = /(nif|nipc|contribuinte|pessoa coletiva|pessoa colectiva|matr[íi]cula|vat|capital|iban|registo|fiscal)[^\d]{0,40}(?:PT\s?)?$/i;

export function kind(number) {
  if (/^9/.test(number)) return "mobile";
  if (/^2/.test(number)) return "fixed";
  if (/^800/.test(number)) return "free";
  return "special";
}

export function findPhones(page) {
  const found = new Map();
  for (const a of page.links) {
    if (!/^tel:/i.test(a.raw)) continue;
    const n = a.raw.replace(/\D/g, "").replace(/^(00)?351/, "");
    if (/^\d{9}$/.test(n)) found.set(n, kind(n));
  }
  for (const m of page.text.matchAll(PHONE)) {
    if (NOT_PHONE.test(page.text.slice(Math.max(0, m.index - 60), m.index))) continue;
    const n = m[1].replace(/\D/g, "");
    if (n.length === 9) found.set(n, kind(n));
  }
  return found;
}

const FIXED = /chamadas?\s+para\s+(?:a\s+)?rede\s+fixa(?:\s+nacional)?/i;
const MOBILE = /chamadas?\s+para\s+(?:a\s+)?rede\s+m[óo]vel(?:\s+nacional)?/i;
const FREE = /chamadas?\s+gratuitas?|n[úu]mero\s+gratuito|linha\s+gratuita/i;
const PRICE = /(?:€|eur|c[êe]ntimos?)\s*(?:\/|por)\s*min|custo\s+(?:da|de)\s+(?:uma\s+)?chamada|chamada\s+local/i;

export function costNotes(text) {
  return { fixed: FIXED.test(text), mobile: MOBILE.test(text), free: FREE.test(text), price: PRICE.test(text) };
}
