# TODO

- [x] Define the list of lexical functions (LFs) in a dedicated shared file.
- [ ] Add configuration files for core grammar constants (POS tags, variables, etc.).
- [ ] Add multilingual support for user-facing strings (i18n).
- [ ] Improve sense number / section handling in `parseSections` (run-in forms, transitions, edge cases).
  - e.g. `1. DEF ~ = meuble` (number + section + content on one line) is not recognized: no sense is created and the line lands in `grammaticalFeatures`.
- [ ] Fix extension/view icon behavior in VS Code (activity bar + inspector tab icon).

## Audit findings (2026-12-10)

Worked on in branch `audit-2026-12-10`. Regression tests are in `test/analyzer.test.js` (`npm test`).

### Done

- [x] Inspector kept resetting on every keystroke: it now updates with `postMessage`; open senses (per file) and scroll position are kept. Typing is debounced (250 ms).
- [x] Inspector showed the wrong file: only the active editor updates it now. Validate Workspace, split editors and diff views no longer take it over.
- [x] Lexical-function lines with accented values were dropped from `fls` (34 of 84 in the sample): the regex is now Unicode-aware.
- [x] Header X-SAMPA accepts any symbol between the slashes (`"`, `{`, `?`, …); the grammar's headword rule was updated to match. `%` still can't be used, since it starts a comment.
- [x] A header containing repeated spaces was also listed as a grammatical feature.
- [x] Escapes (`\"`, `\(`, `\)`, `\%`) are removed from inspector display text. `raw` fields keep them.
- [x] Stray trailing spaces in the X-SAMPA mapping for `I\` and `U\`.
- [x] Section keywords and sense-number patterns are defined once in `src/core/syntax.ts`.
- [x] `parseSections` records each section's `sense`; validation rules use it instead of re-scanning raw lines (which counted content like `3.5 kg` as a sense). A sense number now closes the current section.
- [x] Nested `InspectedEntry` types are named (`InspectedSense`, `InspectedExample`, …).
- [x] `build` cleans `dist/` first (stale files from deleted sources were being packaged); only `.js` files are packaged; `repository` field added.
- [x] Webview has a Content-Security-Policy (script nonce) and `localResourceRoots`.
- [x] Diagnostics are cleared when a `.dico` file is deleted or an untitled document is closed. They are kept for closed files so Validate Workspace results stay in the Problems view.
- [x] README lists `DICO: Show Structured Data` and `npm test`.
- [x] `/` no longer auto-closes (it left stray slashes in URLs); it still surrounds selections.

### Done (second pass)

- [x] **Single parser.** `parseBody` (`src/core/parser/parseSections.ts`) builds the senses, sections (with line numbers), preamble and stray lines once; validation and the inspector both read that AST. Shared item parsing is in `parseItems.ts`, `parseFunctions.ts` and `parseAnnotations.ts`.
- [x] **Lexical functions are checked.** Unknown names → error `lf.unknown`; lines that aren't `fonction = valeur [régime]` (format of the original Python implementation) → warning `lf.malformed`. The inspector still shows every line and underlines unknown names.
- [x] Content after a sense number but outside any section is no longer silently dropped: warning `section.outside`.
- [x] `FlCallNode.range` points at the function name on the right line.
- [x] Annotations on the header and grammar lines are kept (`headerAnnotations`, `grammarAnnotations`) and shown in the inspector; they no longer trigger the grammar-line warning.

### Open

- [ ] `section.unknown` can never fire: a line is only a section title if it matches a known keyword. Students writing `Def` or `DEFF` get their title treated as content of the previous section. Consider detecting lines that look like a misspelled section title.
- [ ] `1. DEF ~ = …` (number + section + content on one line) is still not recognized (not supported by the Python version either). Today the line lands in the preamble or in `stray`.
- [ ] Packaging: add a `LICENSE` file and set a real `publisher` (later).

### Reminder: annotations (not there yet in development)

The parser now keeps every annotation (`EntryAst.annotations`, with `marker`, `penalty`, `target`, range), and the inspector attaches them to items, examples, the header and the grammar line. Still to do, when we get there:

- [ ] Validation (`validateAnnotationMarkers` is a stub). The Python version reported "Il n'y a rien à annoter ici" (annotation at the start of a sense or section) and "Annotation illisible".
- [ ] Grading: penalties (`!` = 1 point, `!!` = 2, …) and `FULL_PENALTY = 3` for invalid (`-`) items, as in `src/py/dico.py`.
- [ ] Annotations after a sense number but before any section are recorded but attached to nothing.
- [ ] `validateRequiredSections` and `validateSectionOrder` are written but not wired into `validateDocument.ts`.

`src/py/` is the original Python implementation; keep it as a reference.

### Checked and fine

- `tsc` type check is clean. `npm audit` finds 0 vulnerabilities.
- HTML escaping in the inspector is sound, and source links are restricted to `http(s)`.
- All TextMate grammar regexes compile under VS Code's regex engine (Oniguruma).
- Activation events are implied by the contributed commands, views and language (engine ≥ 1.74).
