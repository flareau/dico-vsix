// Parsing of item lines shared by sections: status prefix (`+` missing, `-` invalid),
// examples (`"text" (source)`) and items followed by an inline example.
import { InspectedExample, ItemStatus } from "../types";
import { unescapeText } from "./commentSyntax";

export function splitStatus(line: string): { status: ItemStatus; rest: string } {
  const match = line.match(/^([+-])\s*(.*)$/u);
  if (!match) return { status: "valid", rest: line.trim() };
  return {
    status: match[1] === "+" ? "missing" : "invalid",
    rest: (match[2] ?? "").trim()
  };
}

/** Parses a line made only of an example (with optional status and source), or returns null. */
export function parseExampleString(line: string): InspectedExample | null {
  const m = line.match(/^([+-]\s*)?"((?:[^"\\]|\\.)+)"\s*(?:\(\s*(.+?)\s*\))?$/u);
  if (!m) return null;

  const prefix = m[1]?.trim();
  const status: ItemStatus = prefix === "+" ? "missing" : prefix === "-" ? "invalid" : "valid";
  const url = m[3]?.trim() ?? null;

  return {
    status,
    text: unescapeText((m[2] ?? "").trim()),
    url,
    web: Boolean(url && /^https?:\/\//iu.test(url)),
    annotations: []
  };
}

/** Splits `[+-] item "example" (source)` into status, item and optional inline example. */
export function parseExamplifiedLine(line: string): {
  status: ItemStatus;
  item: string;
  inlineExample: InspectedExample | null;
} {
  const { status, rest } = splitStatus(line);
  const m = rest.match(/^(.+?)\s*("(?:[^"\\]|\\.)+"\s*(?:\(\s*.+?\s*\))?)?$/u);

  if (!m) {
    return { status, item: rest, inlineExample: null };
  }

  const item = (m[1] ?? "").trim();
  const inlineRaw = (m[2] ?? "").trim();
  if (!inlineRaw) {
    return { status, item, inlineExample: null };
  }

  const inline = parseExampleString(inlineRaw);
  return {
    status,
    item,
    inlineExample: inline ? { ...inline, status } : null
  };
}
