// Section keywords and line patterns shared by the parser, the inspector and validation rules.
// Patterns are meant to be applied to comment-stripped, whitespace-normalized lines.

export const SECTION_KINDS = ["DEF", "SEM", "TR", "FL", "EX", "REM"] as const;
export type KnownSectionKind = (typeof SECTION_KINDS)[number];

const KINDS = SECTION_KINDS.join("|");

/** `DEF`, `TR`, … at the start of a line (possibly followed by content). */
export const SECTION_RE = new RegExp(String.raw`^\s*(${KINDS})\b`, "u");
/** A sense number alone: `2.` */
export const NUMBER_RE = /^\s*(\d+)\.\s*$/u;
/** A sense number followed by a section keyword: `2. DEF` */
export const NUMBER_WITH_SECTION_RE = new RegExp(String.raw`^\s*(\d+)\.\s*(${KINDS})\s*$`, "u");
/** A section keyword followed by content on the same line: `DEF ~ = …` */
export const RUN_IN_SECTION_RE = new RegExp(String.raw`^\s*(${KINDS})\s+(.+)$`, "u");
/** An annotation: `*` (comment) or `!`, `!!`, … (error, with penalty), optionally followed by `.` (about the last example). */
export const ANNOTATION_RE = /^\s*([*!]+)(\.?)\s*(.*)$/u;
