import { NUMBER_RE, NUMBER_WITH_SECTION_RE, RUN_IN_SECTION_RE, SECTION_RE } from "../syntax";
import { AnnotationNode, SectionKind, SectionNode, SenseNode, SourceLine } from "../types";
import { stripInlineComment } from "./commentSyntax";
import { parseAnnotationLine } from "./parseAnnotations";
import { buildFlCalls } from "./parseFunctions";
import { makeRange } from "./range";

export interface ParsedBody {
  preamble: SourceLine[];
  senses: SenseNode[];
  sections: SectionNode[];
  stray: SourceLine[];
  annotations: AnnotationNode[];
}

function toSectionKind(value: string): SectionKind {
  switch (value) {
    case "DEF":
    case "SEM":
    case "TR":
    case "FL":
    case "EX":
    case "REM":
      return value;
    default:
      return "UNKNOWN";
  }
}

export function normalizeLine(line: string): string {
  return stripInlineComment(line).replace(/\s+/gu, " ").trim();
}

/**
 * Parses everything after the header line into senses and sections.
 *
 * Lines before the first sense number or section title form the preamble
 * (grammatical features). Annotation lines stay where they are, in the preamble
 * or in section lines; content that fits nowhere is kept in `stray`.
 */
export function parseBody(lines: string[], headerLine: number): ParsedBody {
  const preamble: SourceLine[] = [];
  const senses: SenseNode[] = [];
  const sections: SectionNode[] = [];
  const stray: SourceLine[] = [];
  const annotations: AnnotationNode[] = [];

  // Reassigned inside the helpers below; the assertion keeps TS from narrowing it to `null`.
  let current = null as SectionNode | null;
  let currentStart = -1;
  let sense = -1;

  const closeSection = (endLine: number): void => {
    if (!current) return;

    const end = Math.max(endLine, currentStart);
    current.range = {
      start: { line: currentStart, character: 0 },
      end: { line: end, character: lines[end]?.length ?? 0 }
    };
    if (current.kind === "FL") {
      current.flCalls = buildFlCalls(current.lines, lines);
    }

    sections.push(current);
    current = null;
  };

  const startSense = (number: string, implicit: boolean, line: number): void => {
    senses.push({ number, implicit, range: makeRange(line, 0, lines[line].length) });
    sense = senses.length - 1;
  };

  const openSection = (title: string, line: number, firstContent?: string): void => {
    closeSection(line - 1);
    if (sense === -1) startSense("1", true, line);

    currentStart = line;
    current = {
      kind: toSectionKind(title),
      titleRaw: title,
      sense,
      lines: firstContent ? [{ line, text: firstContent }] : [],
      range: makeRange(line, 0, lines[line].length)
    };
  };

  for (let i = 0; i < lines.length; i += 1) {
    if (i === headerLine) continue;

    const text = normalizeLine(lines[i]);
    if (!text) continue;

    const annotation = parseAnnotationLine(text);
    if (annotation) {
      annotations.push({ ...annotation, range: makeRange(i, 0, lines[i].length) });
      if (current) current.lines.push({ line: i, text });
      else if (sense === -1) preamble.push({ line: i, text });
      // Otherwise (after a sense number, before any section) there is nothing to annotate;
      // the annotation is still listed in `annotations`.
      continue;
    }

    const numberedSection = text.match(NUMBER_WITH_SECTION_RE);
    if (numberedSection) {
      closeSection(i - 1);
      startSense(numberedSection[1], false, i);
      openSection(numberedSection[2], i);
      continue;
    }

    const senseNumber = text.match(NUMBER_RE);
    if (senseNumber) {
      closeSection(i - 1);
      startSense(senseNumber[1], false, i);
      continue;
    }

    const runIn = text.match(RUN_IN_SECTION_RE);
    if (runIn) {
      openSection(runIn[1], i, runIn[2]);
      continue;
    }

    const section = text.match(SECTION_RE);
    if (section) {
      openSection(section[1], i);
      continue;
    }

    if (current) current.lines.push({ line: i, text });
    else if (sense === -1) preamble.push({ line: i, text });
    else stray.push({ line: i, text });
  }

  closeSection(lines.length - 1);

  return { preamble, senses, sections, stray, annotations };
}
