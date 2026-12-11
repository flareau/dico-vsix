import { makeRange } from "../../parser/range";
import { DiagnosticLike, EntryAst } from "../../types";

/** Content after a sense number but before any section title belongs nowhere. */
export function validateOutsideSection(ast: EntryAst): DiagnosticLike[] {
  return ast.stray.map((line) => {
    const raw = ast.rawLines[line.line];
    const indent = raw.length - raw.trimStart().length;
    return {
      code: "section.outside",
      message: "Ligne hors section : ajouter avant elle un titre de section (DEF, SEM, TR, FL, EX ou REM).",
      severity: "warning",
      range: makeRange(line.line, indent, raw.trimEnd().length)
    };
  });
}
