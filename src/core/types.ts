export type Severity = "error" | "warning" | "info";

export interface Position {
  line: number;
  character: number;
}

export interface Range {
  start: Position;
  end: Position;
}

export interface DiagnosticLike {
  code: string;
  message: string;
  severity: Severity;
  range: Range;
}

export type SectionKind = "DEF" | "SEM" | "TR" | "FL" | "EX" | "REM" | "UNKNOWN";

export interface HeaderNode {
  raw: string;
  lemma: string | null;
  xsampa: string | null;
  ipa: string | null;
  range: Range;
}

/** A non-empty source line, comment-stripped and whitespace-normalized. */
export interface SourceLine {
  /** 0-based line number in the document. */
  line: number;
  text: string;
}

export interface InspectedAnnotation {
  marker: "*" | "!";
  /** Number of `!` (0 for `*`). */
  penalty: number;
  /** `example` when the markers are followed by `.`: the note is about the item's last example. */
  target: "item" | "example";
  text: string;
}

export interface AnnotationNode extends InspectedAnnotation {
  range: Range;
}

/** One item line of an FL section (examples and annotations excluded). */
export interface FlCallNode {
  name: string;
  value: string;
  regimePre: string | null;
  regimePost: string | null;
  /** The name is a known lexical function (or a combination of them). */
  known: boolean;
  /** The line has the expected `fonction = valeur [régime]` form. */
  wellFormed: boolean;
  raw: string;
  /** Range of the function name (whole line if it can't be located). */
  range: Range;
}

export interface SenseNode {
  /** Sense number as written (`"1"` for an implicit sense, when sections come before any number). */
  number: string;
  implicit: boolean;
  /** The sense number line (the first section line for an implicit sense). */
  range: Range;
}

export interface SectionNode {
  kind: SectionKind;
  titleRaw: string;
  /** Index in `EntryAst.senses` of the sense this section belongs to. */
  sense: number;
  /** Content lines, annotation lines included, in document order. */
  lines: SourceLine[];
  range: Range;
  flCalls?: FlCallNode[];
}

export interface EntryAst {
  header: HeaderNode | null;
  /** Lines between the header and the first sense or section: grammatical features and annotations. */
  preamble: SourceLine[];
  senses: SenseNode[];
  sections: SectionNode[];
  /** Content lines that belong to no section (e.g. after a sense number, before any section title). */
  stray: SourceLine[];
  /** Every annotation line in the document. */
  annotations: AnnotationNode[];
  rawLines: string[];
}

export type ItemStatus = "valid" | "missing" | "invalid";

export interface InspectedExample {
  status: ItemStatus;
  text: string;
  url: string | null;
  web: boolean;
  annotations: InspectedAnnotation[];
}

export interface InspectedDefinition {
  status: ItemStatus;
  raw: string;
  definiendum: string;
  definiens: string;
  annotations: InspectedAnnotation[];
}

export interface InspectedSem extends InspectedDefinition {
  conditions: string | null;
}

export interface InspectedRegime {
  status: ItemStatus;
  pattern: string;
  examples: InspectedExample[];
  annotations: InspectedAnnotation[];
}

export interface InspectedLexicalFunction {
  status: ItemStatus;
  name: string;
  /** The name is a known lexical function (or a combination of them). */
  known: boolean;
  value: string;
  regimePre: string | null;
  regimePost: string | null;
  examples: InspectedExample[];
  annotations: InspectedAnnotation[];
}

export interface InspectedSense {
  number: string;
  rem: string[];
  definition: InspectedDefinition | null;
  sem: InspectedSem | null;
  examples: InspectedExample[];
  regimes: InspectedRegime[];
  lexicalFunctions: InspectedLexicalFunction[];
  definitionShort: string;
}

export interface InspectedEntry {
  lemma: string | null;
  xsampa: string | null;
  ipa: string | null;
  /** Annotations on the header line. */
  headerAnnotations: InspectedAnnotation[];
  grammaticalFeatures: string[];
  /** Annotations on the grammatical features line(s). */
  grammarAnnotations: InspectedAnnotation[];
  senses: InspectedSense[];
  sections: Record<string, string[]>;
  fls: Array<{
    name: string;
    value: string;
    known: boolean;
    sectionIndex: number;
  }>;
  annotations: InspectedAnnotation[];
  errors: number;
  warnings: number;
}

export interface AnalysisResult {
  ast: EntryAst;
  diagnostics: DiagnosticLike[];
  inspected: InspectedEntry | null;
}
