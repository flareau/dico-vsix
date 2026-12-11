// Builds the inspector's view of an entry from the parsed document (EntryAst).
// Structure (senses, sections, preamble) comes from the parser; this module
// interprets the content of each section and attaches annotations to items.
import { unescapeText } from "../parser/commentSyntax";
import { parseAnnotationLine } from "../parser/parseAnnotations";
import { parseLfItem } from "../parser/parseFunctions";
import { parseExampleString, parseExamplifiedLine, splitStatus } from "../parser/parseItems";
import { KnownSectionKind } from "../syntax";
import {
  DiagnosticLike,
  EntryAst,
  InspectedAnnotation,
  InspectedDefinition,
  InspectedEntry,
  InspectedExample,
  InspectedLexicalFunction,
  InspectedRegime,
  InspectedSem,
  InspectedSense
} from "../types";

interface AnnotationCarrier {
  annotations: InspectedAnnotation[];
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`;
}

/**
 * Attaches an annotation to the last item (or, with `.`, to its last example).
 * Annotations with nothing before them are not attached; they remain in `EntryAst.annotations`.
 */
function attachAnnotation<T extends AnnotationCarrier>(
  annotation: InspectedAnnotation,
  lastItem: T | null,
  getLastExample: (item: T) => InspectedExample | undefined,
  sink: InspectedAnnotation[],
): void {
  if (!lastItem) return;

  if (annotation.target === "example") {
    const ex = getLastExample(lastItem);
    if (ex) {
      ex.annotations.push(annotation);
      sink.push(annotation);
      return;
    }
  }

  lastItem.annotations.push(annotation);
  sink.push(annotation);
}

function parseDefinition(lines: string[], sink: InspectedAnnotation[]): InspectedDefinition | null {
  let definition: InspectedDefinition | null = null;

  for (const line of lines) {
    const annotation = parseAnnotationLine(line);
    if (annotation) {
      attachAnnotation(annotation, definition, () => undefined, sink);
      continue;
    }

    const { status, rest } = splitStatus(line);
    const m = rest.match(/^(.+?)\s*=\s*(.+)$/u);

    if (!definition) {
      definition = {
        status,
        raw: rest,
        definiendum: unescapeText(m ? (m[1] ?? "").trim() : rest),
        definiens: unescapeText(m ? (m[2] ?? "").trim() : ""),
        annotations: []
      };
      continue;
    }

    definition.raw = `${definition.raw} ${rest}`.trim();
    definition.definiens = `${definition.definiens} ${unescapeText(rest)}`.trim();
  }

  return definition;
}

function parseSem(lines: string[], sink: InspectedAnnotation[]): InspectedSem | null {
  let sem: InspectedSem | null = null;

  for (const line of lines) {
    const annotation = parseAnnotationLine(line);
    if (annotation) {
      attachAnnotation(annotation, sem, () => undefined, sink);
      continue;
    }

    const { status, rest } = splitStatus(line);
    const [equation, cond] = rest.split(/\s*\|\s*/u, 2);
    const m = equation.match(/^(.+?)\s*=\s*(.+)$/u);

    if (!sem) {
      sem = {
        status,
        raw: rest,
        definiendum: unescapeText(m ? (m[1] ?? "").trim() : equation.trim()),
        definiens: unescapeText(m ? (m[2] ?? "").trim() : ""),
        conditions: cond === undefined ? null : unescapeText(cond.trim()),
        annotations: []
      };
      continue;
    }

    sem.raw = `${sem.raw} ${rest}`.trim();
    sem.definiens = `${sem.definiens} ${unescapeText(rest)}`.trim();
  }

  return sem;
}

function parseEx(lines: string[], sink: InspectedAnnotation[]): InspectedExample[] {
  const items: InspectedExample[] = [];

  for (const line of lines) {
    const annotation = parseAnnotationLine(line);
    if (annotation) {
      attachAnnotation(annotation, items.at(-1) ?? null, (item) => item, sink);
      continue;
    }

    const parsed = parseExampleString(line);
    if (parsed) {
      items.push(parsed);
      continue;
    }

    const { status, rest } = splitStatus(line);
    if (!rest) continue;
    items.push({ status, text: unescapeText(rest), url: null, web: false, annotations: [] });
  }

  return items;
}

function parseTr(lines: string[], sink: InspectedAnnotation[]): InspectedRegime[] {
  const items: InspectedRegime[] = [];

  for (const line of lines) {
    const annotation = parseAnnotationLine(line);
    if (annotation) {
      attachAnnotation(annotation, items.at(-1) ?? null, (item) => item.examples.at(-1), sink);
      continue;
    }

    const ex = parseExampleString(line);
    if (ex && items.length > 0) {
      items[items.length - 1].examples.push(ex);
      continue;
    }

    const parsed = parseExamplifiedLine(line);
    if (!parsed.item) continue;

    const item: InspectedRegime = {
      status: parsed.status,
      pattern: unescapeText(parsed.item),
      examples: [],
      annotations: []
    };

    if (parsed.inlineExample) {
      item.examples.push(parsed.inlineExample);
    }

    items.push(item);
  }

  return items;
}

function parseFl(lines: string[], sink: InspectedAnnotation[]): InspectedLexicalFunction[] {
  const items: InspectedLexicalFunction[] = [];

  for (const line of lines) {
    const annotation = parseAnnotationLine(line);
    if (annotation) {
      attachAnnotation(annotation, items.at(-1) ?? null, (item) => item.examples.at(-1), sink);
      continue;
    }

    const ex = parseExampleString(line);
    if (ex && items.length > 0) {
      items[items.length - 1].examples.push(ex);
      continue;
    }

    const lf = parseLfItem(line);
    if (!lf.name) continue;

    const item: InspectedLexicalFunction = {
      status: lf.status,
      name: lf.name,
      known: lf.known,
      value: lf.value,
      regimePre: lf.regimePre,
      regimePost: lf.regimePost,
      examples: [],
      annotations: []
    };

    if (lf.inlineExample) {
      item.examples.push(lf.inlineExample);
    }

    items.push(item);
  }

  return items;
}

/** Grammatical features from the preamble, with annotations attached to the header or the features. */
function inspectPreamble(ast: EntryAst, sink: InspectedAnnotation[]): {
  grammaticalFeatures: string[];
  headerAnnotations: InspectedAnnotation[];
  grammarAnnotations: InspectedAnnotation[];
} {
  const grammaticalFeatures: string[] = [];
  const headerAnnotations: InspectedAnnotation[] = [];
  const grammarAnnotations: InspectedAnnotation[] = [];

  for (const { text } of ast.preamble) {
    const annotation = parseAnnotationLine(text);
    if (annotation) {
      (grammaticalFeatures.length > 0 ? grammarAnnotations : headerAnnotations).push(annotation);
      sink.push(annotation);
      continue;
    }
    grammaticalFeatures.push(text);
  }

  return { grammaticalFeatures, headerAnnotations, grammarAnnotations };
}

function inspectSenses(ast: EntryAst, sink: InspectedAnnotation[]): InspectedSense[] {
  // Section lines grouped by sense and kind; repeated sections of a kind are concatenated.
  const contents = ast.senses.map(
    (): Record<KnownSectionKind, string[]> => ({ DEF: [], SEM: [], TR: [], FL: [], EX: [], REM: [] }),
  );
  for (const section of ast.sections) {
    if (section.kind === "UNKNOWN") continue;
    contents[section.sense][section.kind].push(...section.lines.map((line) => line.text));
  }

  return ast.senses.map((sense, index) => {
    const sections = contents[index];
    const definition = parseDefinition(sections.DEF, sink);
    const sem = parseSem(sections.SEM, sink);
    const examples = parseEx(sections.EX, sink);
    const regimes = parseTr(sections.TR, sink);
    const lexicalFunctions = parseFl(sections.FL, sink);
    const definitionShort = truncate(definition?.definiens || definition?.raw || "Définition non renseignée", 120);

    return {
      number: sense.number,
      rem: sections.REM.map(unescapeText),
      definition,
      sem,
      examples,
      regimes,
      lexicalFunctions,
      definitionShort
    };
  });
}

export function inspectEntry(ast: EntryAst, diagnostics: DiagnosticLike[]): InspectedEntry {
  const annotations: InspectedAnnotation[] = [];
  const { grammaticalFeatures, headerAnnotations, grammarAnnotations } = inspectPreamble(ast, annotations);
  const senses = inspectSenses(ast, annotations);

  const sections: Record<string, string[]> = {};
  for (const section of ast.sections) {
    sections[section.kind] = [...(sections[section.kind] ?? []), ...section.lines.map((line) => line.text)];
  }

  return {
    lemma: ast.header?.lemma ?? null,
    xsampa: ast.header?.xsampa ?? null,
    ipa: ast.header?.ipa ?? null,
    headerAnnotations,
    grammaticalFeatures,
    grammarAnnotations,
    senses,
    sections,
    fls: ast.sections.flatMap((section, index) =>
      (section.flCalls ?? []).map((fl) => ({
        name: fl.name,
        value: fl.value,
        known: fl.known,
        sectionIndex: index
      })),
    ),
    annotations,
    errors: diagnostics.filter((item) => item.severity === "error").length,
    warnings: diagnostics.filter((item) => item.severity === "warning").length
  };
}
