import { LEXICAL_FUNCTION_PATTERNS } from "../lexicalFunctions";
import { FlCallNode, InspectedExample, ItemStatus, SourceLine } from "../types";
import { stripInlineComment, unescapeText } from "./commentSyntax";
import { parseAnnotationLine } from "./parseAnnotations";
import { parseExampleString, parseExamplifiedLine } from "./parseItems";
import { makeRange } from "./range";

const LF_ATOM_RE = `(?:${LEXICAL_FUNCTION_PATTERNS.join("|")})`;
const SIMPLE_LF_RE = new RegExp(`^(?:${LF_ATOM_RE})+$`, "u");

// Lenient split used to display whatever was written: name = [régime] valeur [régime].
const LF_PARTS_RE = /^(.*?)\s*=\s*(\[[^[\]]+\])?\s*(@?\s*.+?)\s*(\[[^[\]]+\])?\s*$/u;

// Expected form (from the original Python implementation, src/py/dico.py).
// Word characters are Unicode-aware (`\w` is ASCII-only in JS, even with the `u` flag).
const W = String.raw`\p{L}\p{N}_`;
const LF_STRICT_RE = new RegExp(
  String.raw`^(([${W}]+\s*:\s*)?[${W}/+\s'\-[\]~^\{\}]+?)\s*=\s*(\[[~ ${W}'\-#=.+]+\])?\s*(@?\s*[${W}#\-' ~]+?)\s*(\[[~ ${W}'\-#=.+]+\])?$`,
  "u",
);

export interface LfItem {
  status: ItemStatus;
  /** Function name, spaces around `+`, `:` and `/` removed (the whole item if there is no `=`). */
  name: string;
  value: string;
  regimePre: string | null;
  regimePost: string | null;
  inlineExample: InspectedExample | null;
  known: boolean;
  wellFormed: boolean;
}

export function normalizeLfName(rawName: string): string {
  return rawName.replace(/ *([+:/]) */gu, "$1").trim();
}

/** True if every part of a `/`- or `+`-separated combination is a known lexical function. */
export function isKnownLfName(name: string): boolean {
  const parts = name
    .split("/")
    .flatMap((chunk) => chunk.split("+"))
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.length > 0 && parts.every((p) => SIMPLE_LF_RE.test(p));
}

/** Parses an FL item line: `[+-] Fonction = [régime] valeur [régime] "exemple" (source)`. */
export function parseLfItem(line: string): LfItem {
  const parsed = parseExamplifiedLine(line);
  const core = parsed.item;
  const m = core.match(LF_PARTS_RE);

  if (!m) {
    return {
      status: parsed.status,
      name: core,
      value: "",
      regimePre: null,
      regimePost: null,
      inlineExample: parsed.inlineExample,
      known: false,
      wellFormed: false
    };
  }

  const name = normalizeLfName(m[1] ?? "");
  return {
    status: parsed.status,
    name,
    value: unescapeText((m[3] ?? "").trim()),
    regimePre: m[2] ? unescapeText(m[2].slice(1, -1).trim()) : null,
    regimePost: m[4] ? unescapeText(m[4].slice(1, -1).trim()) : null,
    inlineExample: parsed.inlineExample,
    known: isKnownLfName(name),
    wellFormed: LF_STRICT_RE.test(core)
  };
}

/** Builds the FL calls of a section from its lines (annotation and example-only lines are skipped). */
export function buildFlCalls(lines: SourceLine[], rawLines: string[]): FlCallNode[] {
  const results: FlCallNode[] = [];

  for (const { line, text } of lines) {
    if (parseAnnotationLine(text) || parseExampleString(text)) continue;

    const item = parseLfItem(text);
    if (!item.name) continue;

    results.push({
      name: item.name,
      value: item.value,
      regimePre: item.regimePre,
      regimePost: item.regimePost,
      known: item.known,
      wellFormed: item.wellFormed,
      raw: text,
      range: locateName(rawLines[line] ?? "", line, item.name)
    });
  }

  return results;
}

/** Range of the function name in the source line, or of the whole line if it can't be found. */
function locateName(source: string, line: number, name: string): ReturnType<typeof makeRange> {
  const content = stripInlineComment(source);
  const firstToken = name.split(/[+:/\s]/u)[0];
  const start = firstToken ? content.indexOf(firstToken) : -1;
  if (start === -1) {
    const indent = content.length - content.trimStart().length;
    return makeRange(line, indent, content.trimEnd().length);
  }

  const eq = content.indexOf("=", start);
  const end = eq === -1 ? content.trimEnd().length : content.slice(0, eq).trimEnd().length;
  return makeRange(line, start, Math.max(end, start + firstToken.length));
}
