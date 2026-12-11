import { ANNOTATION_RE } from "../syntax";
import { InspectedAnnotation } from "../types";

/** Parses an annotation line (`* …`, `! …`, `!!. …`), or returns null if the line is not one. */
export function parseAnnotationLine(text: string): InspectedAnnotation | null {
  const m = text.match(ANNOTATION_RE);
  if (!m) return null;

  const marker: "!" | "*" = m[1].startsWith("!") ? "!" : "*";
  return {
    marker,
    penalty: marker === "!" ? m[1].length : 0,
    target: m[2] ? "example" : "item",
    text: (m[3] ?? "").trim()
  };
}
