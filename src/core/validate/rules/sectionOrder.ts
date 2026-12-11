import { DiagnosticLike, EntryAst, SectionKind } from "../../types";

const ORDER: SectionKind[] = ["EX", "DEF", "SEM", "TR", "FL", "REM"];

export function validateSectionOrder(ast: EntryAst): DiagnosticLike[] {
  const diagnostics: DiagnosticLike[] = [];
  const highestSeenBySense = new Map<number, number>();

  for (const section of ast.sections) {
    const idx = ORDER.indexOf(section.kind);
    if (idx === -1) continue;

    const highestSeen = highestSeenBySense.get(section.sense) ?? -1;

    if (idx < highestSeen) {
      diagnostics.push({
        code: "section.order",
        message: `Ordre inhabituel des sections : ${section.kind}.`,
        severity: "info",
        range: section.range
      });
    } else {
      highestSeenBySense.set(section.sense, idx);
    }
  }

  return diagnostics;
}
