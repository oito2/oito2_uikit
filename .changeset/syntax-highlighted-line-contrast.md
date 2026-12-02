---
'@oito2/ui': minor
'@oito2/ui-themes': patch
---

Syntax colors stay readable on highlighted code lines: every theme now raises each syntax role to the text contrast target (4.5:1, 7:1 with high contrast) on the code background with the highlighted-line tint over it, as well as on every surface. Some syntax colors of the base schemes and presets change slightly. New `highlightedLineOpacity` (0.14) and `highlightedLineOf(primary, background)` in `@oito2/ui/theme`.
