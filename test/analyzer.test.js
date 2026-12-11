// Tests for the pure analysis core (no VS Code dependency).
// Run with `npm test`, which builds to dist/ first.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { analyzeDocument } = require("../dist/core/analyzer");
const { xsampaToIpa } = require("../dist/core/xsampaToIpa");

const sample = fs.readFileSync(path.join(__dirname, "installation.dico"), "utf8");

function codes(text) {
  return analyzeDocument(text).diagnostics.map((d) => d.code);
}

test("sample entry analyzes without diagnostics", () => {
  const result = analyzeDocument(sample);
  assert.deepEqual(result.diagnostics, []);
  assert.equal(result.inspected.lemma, "installation");
  assert.deepEqual(result.inspected.grammaticalFeatures, ["nom, féminin"]);
  assert.deepEqual(result.inspected.senses.map((s) => s.number), ["2", "3", "4", "5", "6", "8"]);
});

test("every FL line with a value is kept in fls, including accented values", () => {
  const result = analyzeDocument(sample);
  const inspectorCount = result.inspected.senses.flatMap((s) => s.lexicalFunctions).filter((lf) => lf.value).length;
  assert.equal(result.inspected.fls.length, inspectorCount);

  const values = result.inspected.fls.map((fl) => fl.value);
  assert.ok(values.includes("@désinstallation#1"));
  assert.ok(values.includes("réussi"));
  assert.ok(values.includes("procéder"));
});

test("header accepts X-SAMPA stress marks and symbols", () => {
  assert.deepEqual(codes('élan /e"lA~/\nnom\n'), []);
  assert.deepEqual(codes("oeuf /{f/\nnom\n"), []);
  assert.equal(analyzeDocument('élan /e"lA~/\nnom\n').inspected.ipa, "eˈlɑ̃");
});

test("header with repeated spaces is not listed as a grammatical feature", () => {
  const result = analyzeDocument("table  /tabl/\nnom\n1.\nDEF\n~ = x\n");
  assert.deepEqual(result.inspected.grammaticalFeatures, ["nom"]);
});

test("X-SAMPA mapping has no stray whitespace", () => {
  assert.equal(xsampaToIpa("I\\"), "ɪ̈");
  assert.equal(xsampaToIpa("U\\"), "ʊ̈");
});

test("escape sequences are removed from displayed text", () => {
  const result = analyzeDocument(sample);
  const example = result.inspected.senses[0].regimes[0].examples[0];
  assert.match(example.text, /^D'après le crédit Mutuel, "Jeunes Agriculteurs \+" combine/);

  const pct = analyzeDocument("a /a/\nnom\nDEF\n~ = 50 \\% de X\n");
  assert.equal(pct.inspected.senses[0].definition.definiens, "50 % de X");
});

test("duplicate sections are reported per sense", () => {
  const result = analyzeDocument("a /a/\nnom\n1.\nDEF\nx\n2.\nDEF\ny\nDEF\nz\n");
  assert.deepEqual(
    result.diagnostics.map((d) => `${d.code}@${d.range.start.line}`),
    ["section.duplicate@8"],
  );
});

test("content lines starting with a number do not start a new sense", () => {
  // Validation used to count senses by scanning raw lines for /^\s*\d+\./, so "3.5 kg"
  // looked like a sense number and the duplicate DEF went unreported.
  const result = analyzeDocument("a /a/\nnom\n1.\nDEF\n~ = x\n3.5 kg\nDEF\ny\n");
  assert.deepEqual(result.diagnostics.map((d) => d.code), ["section.duplicate"]);
});

test("a sense number closes the previous section", () => {
  const result = analyzeDocument("a /a/\nnom\n1.\nDEF\n~ = x\n\n2.\nDEF\n~ = y\n");
  const [first, second] = result.ast.sections;
  assert.deepEqual([first.sense, second.sense], [1, 2]);
  assert.equal(first.range.end.line, 5);
});
