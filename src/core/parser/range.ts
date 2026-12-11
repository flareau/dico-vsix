import { Range } from "../types";

export function makeRange(line: number, startChar: number, endChar: number): Range {
  return {
    start: { line, character: startChar },
    end: { line, character: endChar }
  };
}
