---
'@oito2/ui-code-editor': minor
'@oito2/ui-syntax': minor
---

New package `@oito2/ui-code-editor`: `CodeEditor`, an editable code field built on CodeMirror 6 and colored with the `--oito2-syntax-*` roles through the highlight.js grammars of `@oito2/ui-syntax`, with line numbers (a press selects the line), highlighted lines, line markers (error, warning, info, with a tooltip and read as the description of the editor), read-only mode, `minLines`/`maxLines`, a focus border and Ctrl+Tab to leave it. Code longer than 5 000 characters is highlighted off the UI thread once the edits pause, and code longer than 20 000 stays plain. `@oito2/ui-syntax` now exports `tokenizeInBackground`, which tokenizes code in its Web Worker.
