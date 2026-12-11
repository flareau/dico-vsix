import { DiagnosticLike, EntryAst } from "../../types";

const UNIQUE = new Set(["REM", "EX", "DEF", "SEM", "TR", "FL"]);

export function validateUniqueSections(ast: EntryAst): DiagnosticLike[] {
  const counts = new Map<string, number>();
  const diagnostics: DiagnosticLike[] = [];

  for (const section of ast.sections) {
    const key = `${section.sense}:${section.kind}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);

    if (UNIQUE.has(section.kind) && (counts.get(key) ?? 0) > 1) {
      diagnostics.push({
        code: "section.duplicate",
        message: `Section ${section.kind} dupliquée.`,
        severity: "warning",
        range: section.range
      });
    }
  }

  return diagnostics;
}
