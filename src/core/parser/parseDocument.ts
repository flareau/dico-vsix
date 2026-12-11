import { EntryAst } from "../types";
import { parseHeader } from "./parseHeader";
import { parseBody } from "./parseSections";

export function parseDocument(text: string): EntryAst {
  const rawLines = text.split(/\r?\n/);
  const header = parseHeader(rawLines);
  const body = parseBody(rawLines, header?.range.start.line ?? -1);

  return {
    header,
    preamble: body.preamble,
    senses: body.senses,
    sections: body.sections,
    stray: body.stray,
    annotations: body.annotations,
    rawLines
  };
}
