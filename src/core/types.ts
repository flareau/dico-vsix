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

export interface AnnotationNode {
  marker: "*" | "!";
  text: string;
  range: Range;
}

export interface InspectedAnnotation {
  marker: "*" | "!";
  penalty: number;
  target: "item" | "example";
  text: string;
}

export interface FlCallNode {
  name: string;
  value: string;
  raw: string;
  range: Range;
}

export interface SectionNode {
  kind: SectionKind;
  titleRaw: string;
  /** Index of the numbered sense the section belongs to (0 before the first sense number). */
  sense: number;
  lines: string[];
  range: Range;
  flCalls?: FlCallNode[];
}

export interface EntryAst {
  header: HeaderNode | null;
  sections: SectionNode[];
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
  grammaticalFeatures: string[];
  senses: InspectedSense[];
  sections: Record<string, string[]>;
  fls: Array<{
    name: string;
    value: string;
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
