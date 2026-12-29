import assert from "node:assert/strict";
import { test } from "node:test";
import { readPage } from "../src/crawl.js";
import { findNifs, validNif } from "../src/nif.js";
import { costNotes, findPhones } from "../src/phone.js";
import { scan } from "../src/trackers.js";

const page = (html) => readPage(html, "https://example.pt/");

test("NIF check digit", () => {
  assert.ok(validNif("123456789"));
  assert.ok(validNif("500 000 000"));
  assert.ok(!validNif("123456788"));
  assert.ok(!validNif("012345678"));
  assert.ok(!validNif("12345678"));
});

test("only numbers labelled as a tax number are read as one", () => {
  assert.deepEqual(findNifs("NIF: PT 123 456 789"), ["123456789"]);
  assert.deepEqual(findNifs("Contribuinte n.º 123.456.789"), ["123456789"]);
  assert.deepEqual(findNifs("N.I.P.C. 500000000"), ["500000000"]);
  assert.deepEqual(findNifs("Encomenda 123456789"), []);
});

test("phone numbers are found and classified, tax numbers are not", () => {
  const p = page(`<p>NIF 210000000</p><p>+351 912 345 678 | 21 000 00 00 | 800 200 100</p><a href="tel:00351707200200">Ligue</a><p>Ref. 1912345678</p>`);
  assert.deepEqual(Object.fromEntries(findPhones(p)), { 912345678: "mobile", 210000000: "fixed", 800200100: "free", 707200200: "special" });
});

test("both official wordings are accepted, with and without the article", () => {
  assert.ok(costNotes("(Chamada para a rede fixa nacional)").fixed);
  assert.ok(costNotes("chamada para rede móvel nacional").mobile);
  assert.ok(costNotes("Custo de chamada para a rede móvel nacional").mobile);
  assert.ok(costNotes("Chamada gratuita").free);
  assert.ok(!costNotes("Ligue já").fixed);
});

test("a tracker held back until consent is not counted as active", () => {
  const live = scan(page(`<script src="https://www.googletagmanager.com/gtag/js?id=G-X"></script>`));
  const held = scan(page(`<script type="text/plain" src="https://www.googletagmanager.com/gtag/js?id=G-X"></script>`));
  assert.deepEqual([...live.active], ["Google Analytics"]);
  assert.equal(held.active.size, 0);
  assert.deepEqual([...held.held], ["Google Analytics"]);
});

test("page text skips scripts and keeps words apart", () => {
  assert.equal(page("<div>um</div><div>dois<script>tres</script></div>").text, "um\ndois");
});
