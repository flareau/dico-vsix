import { DiagnosticLike, EntryAst } from "../types";
import { validateAnnotationMarkers } from "./rules/annotationMarkers";
import { validateHeaderSyntax } from "./rules/headerSyntax";
import { validateKnownSections } from "./rules/knownSections";
import { validateLexicalFunctions } from "./rules/lexicalFunctions";
import { validateOutsideSection } from "./rules/outsideSection";
import { validateUniqueSections } from "./rules/uniqueSections";

export function validateDocument(ast: EntryAst): DiagnosticLike[] {
  return [
    ...validateHeaderSyntax(ast),
    ...validateKnownSections(ast),
    ...validateUniqueSections(ast),
    ...validateOutsideSection(ast),
    ...validateLexicalFunctions(ast),
    ...validateAnnotationMarkers(ast)
  ];
}
