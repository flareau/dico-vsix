import { HeaderNode } from "../types";
import { xsampaToIpa } from "../xsampaToIpa";
import { stripInlineComment } from "./commentSyntax";
import { makeRange } from "./parseDocument";

// X-SAMPA uses most ASCII punctuation (`"`, `{`, `?`, `@`, ...), so accept anything but `/`.
// (`%`, secondary stress in X-SAMPA, cannot be used: it starts a comment in DICO.)
const HEADWORD_RE = /^\s*([\p{L}\p{N}_\-'\s]+?)\s+\/\s*([^/]+?)\s*\/\s*$/u;

export function parseHeader(lines: string[]): HeaderNode | null {
  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = stripInlineComment(lines[i]).trim();
    if (!trimmed) continue;

    const match = trimmed.match(HEADWORD_RE);
    if (!match) {
      return {
        raw: trimmed,
        lemma: null,
        xsampa: null,
        ipa: null,
        range: makeRange(i, 0, lines[i].length)
      };
    }

    const xsampa = match[2].replace(/\s+/gu, "");
    return {
      raw: trimmed,
      lemma: match[1].trim(),
      xsampa,
      ipa: xsampaToIpa(xsampa),
      range: makeRange(i, 0, lines[i].length)
    };
  }

  return null;
}
