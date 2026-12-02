---
'@oito2/ui': minor
---

Strings, dates and system settings of the November 2026 oito2_ui rounds. `Localizations` gains the strings of the new components (keyboard shortcuts help, sparkline, virtual list and data table, password strength, weekly schedule, code editor, path bar, accounts, drag and drop, columns, forms and unsaved changes) and `selectTime`, in English and Brazilian Portuguese; the Brazilian Portuguese `statusBusy` is now "Indisponível" and `fileUnreadable` reads "the file could not be read". Compact dates are written with two-digit day and month (`02/03/2026`), like oito2_ui. `parseCompactDate` no longer trims spaces and takes the year as written; the new `parseDate`, which `DateEntry` uses, trims spaces and reads a year of one or two digits as the year from 80 years before to 19 years after today. `SystemSettings` gains `reduceMotion`, `textScaleFactor` and `cursorSize` (`null` in `fallbackSystemSettings`).
