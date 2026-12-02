---
'@oito2/ui-syntax': minor
---

New `gitignore` language (aliases `ignore` and `dockerignore`, never auto-detected), so `defaultLanguages` has the same 28 grammars as oito2_ui. `Highlighter` gains `modeOf` and `tokenize`, which returns uncolored `HighlightTokens` for `highlightedCodeOf` to color. `CodeBlock` gains `highlightedLines` (a primary tint with a bar on the leading edge), `maxHighlightLength` (default 20 000 UTF-16 code units; longer code stays plain text) and `backgroundHighlightLength` (default 5 000): code between the two shows as plain text with an "Applying syntax highlighting…" notice, announced once, while a Web Worker tokenizes it.
