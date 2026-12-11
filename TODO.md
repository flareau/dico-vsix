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

### Open

- [ ] **Single parser.** Validation and the inspector still parse separately: `buildSenses` in `inspectEntry.ts` re-reads `rawLines` instead of using `ast.sections`. Its handling of annotation lines would need to move into the AST first (`parseSections` skips them), so this is best done together with the annotation work.
- [ ] **Unknown lexical-function names are not reported.** `validLfFn` only filters lines out of `fls`; `Foo = bar` gets no diagnostic. Decide on severity and message, then add a rule.
- [ ] `FlCallNode.range` has wrong line numbers. `parseFunctionsInLines(current.lines, currentStart + 1)` assumes section lines are contiguous, but blank, comment and annotation lines are skipped, and a run-in line sits on the header line itself. Not visible yet (ranges aren't used for diagnostics), but it will matter for an LF diagnostic. Fix: store each line's number alongside its text.
- [ ] `section.unknown` can never fire: section lines are only recognized when they match a known keyword, so nothing is ever `UNKNOWN`.
- [ ] `src/py/` is not referenced and imports a missing `semviz` module. Document it as a reference port or move it out of `src/`.
- [ ] Packaging: add a `LICENSE` file and set a real `publisher` (`vsce` warns about both).

### Deferred: not there yet in development

- Annotation validation (`validateAnnotationMarkers` is a stub; `ast.annotations` is unused).
- `validateRequiredSections` and `validateSectionOrder` are written but not wired into `validateDocument.ts`.

### Checked and fine

- `tsc` type check is clean. `npm audit` finds 0 vulnerabilities.
- HTML escaping in the inspector is sound, and source links are restricted to `http(s)`.
- All TextMate grammar regexes compile under VS Code's regex engine (Oniguruma).
- Activation events are implied by the contributed commands, views and language (engine ≥ 1.74).
