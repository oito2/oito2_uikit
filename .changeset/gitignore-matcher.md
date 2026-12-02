---
'@oito2/ui-syntax': minor
---

`GitignoreMatcher` parses `.gitignore` text and tells whether a path is ignored and by which rule (`match`, `isIgnored`), with git's semantics: negation, anchoring, directory-only rules, `**`, character classes, escapes, trailing spaces and case folding. It matches with tokens instead of regular expressions, so its time stays linear in the pattern and path lengths.
