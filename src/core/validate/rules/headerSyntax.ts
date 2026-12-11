import { parseAnnotationLine } from "../../parser/parseAnnotations";
import { makeRange } from "../../parser/range";
import { DiagnosticLike, EntryAst } from "../../types";

const GRAMMAR_CHARS_RE = /^[\p{L}\p{N}_ ,.\-()';~#]+$/u;

export function validateHeaderSyntax(ast: EntryAst): DiagnosticLike[] {
  if (!ast.header) {
    return [{
      code: "header.missing",
      message: "En-tête de fiche absent.",
      severity: "error",
      range: makeRange(0, 0, 1)
    }];
  }

  if (!ast.header.lemma || !ast.header.xsampa) {
    return [{
      code: "header.invalid",
      message: "En-tête invalide. Format attendu : signifiant /X-SAMPA/.",
      severity: "error",
      range: ast.header.range
    }];
  }

  // Annotations between the header and the features are not features.
  const features = ast.preamble.filter((line) => !parseAnnotationLine(line.text));

  if (features.length === 0) {
    const firstSense = ast.senses[0];
    if (!firstSense) {
      return [{
        code: "header.grammar.missing",
        message: "Ligne de caractéristiques grammaticales manquante (2e ligne du fichier).",
        severity: "warning",
        range: ast.header.range
      }];
    }
    return [{
      code: "header.grammar.invalid",
      message: "La 2e ligne doit contenir les caractéristiques grammaticales du vocable.",
      severity: "warning",
      range: firstSense.range
    }];
  }

  const first = features[0];
  if (!GRAMMAR_CHARS_RE.test(first.text)) {
    return [{
      code: "header.grammar.invalid",
      message: "Caractéristiques grammaticales invalides. Caractères permis: A-Z 0-9 (),.;'-~#",
      severity: "warning",
      range: makeRange(first.line, 0, ast.rawLines[first.line].length)
    }];
  }

  return [];
}
