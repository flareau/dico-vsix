import { DiagnosticLike, EntryAst } from "../../types";

export function validateLexicalFunctions(ast: EntryAst): DiagnosticLike[] {
  const diagnostics: DiagnosticLike[] = [];

  for (const section of ast.sections) {
    for (const call of section.flCalls ?? []) {
      if (!call.value) {
        diagnostics.push({
          code: "lf.malformed",
          message: "Format attendu : fonction = valeur [régime] (ex. Oper1 = faire [Dét ~]).",
          severity: "warning",
          range: call.range
        });
      } else if (!call.known) {
        diagnostics.push({
          code: "lf.unknown",
          message: `Fonction lexicale inconnue : ${call.name}. Vérifier le nom, les majuscules et les indices (ex. Magn, Oper1, AntiBon, QSyn).`,
          severity: "error",
          range: call.range
        });
      } else if (!call.wellFormed) {
        diagnostics.push({
          code: "lf.malformed",
          message: "Format attendu : fonction = valeur [régime] (ex. Oper1 = faire [Dét ~]).",
          severity: "warning",
          range: call.range
        });
      }
    }
  }

  return diagnostics;
}
