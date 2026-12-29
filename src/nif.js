// Portuguese tax number: nine digits, the last one a mod 11 check digit.
export function validNif(value) {
  const d = String(value).replace(/\D/g, "");
  if (!/^(?:[1235689]\d{8}|45\d{7}|7\d{8})$/.test(d)) return false;
  let sum = 0;
  for (let i = 0; i < 8; i++) sum += Number(d[i]) * (9 - i);
  const check = 11 - (sum % 11);
  return Number(d[8]) === (check >= 10 ? 0 : check);
}

const LABELLED = /(?:\bN\.?\s?I\.?\s?F\.?\b|\bN\.?\s?I\.?\s?P\.?\s?C\.?\b|contribuinte|identifica[çc][ãa]o fiscal|pessoa coletiva|pessoa colectiva|\bVAT\b)[^\d]{0,40}(?:PT\s?)?(\d{3}[ .]?\d{3}[ .]?\d{3})(?!\d)/gi;

/** Numbers that the text itself labels as a tax number. */
export function findNifs(text) {
  return [...new Set([...text.matchAll(LABELLED)].map((m) => m[1].replace(/\D/g, "")))];
}
