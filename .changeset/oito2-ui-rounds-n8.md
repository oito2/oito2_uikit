---
'@oito2/ui': minor
'@oito2/ui-extras': patch
---

Accessibility and behavior fixes from the oito2_ui review rounds:

- `draggable` stops at the edges of its positioned container; `boundedByParent: false` lets the element leave it.
- `SearchField`: Escape on the empty field without `onEscape` reaches the ancestors, so a dialog or popover around it closes.
- `Carousel`: the arrow keys change the page only while the viewport has the focus, not inside a page or on a button.
- `Splitter`: a pane collapsed to nothing stays in the document, hidden, so its content keeps its state.
- `Marquee`: while it scrolls it takes the keyboard focus and shows the click cursor, and a click, Enter or Space pauses and resumes it.
- `Tour`: a step with `waitForTap` keeps its Next button, with the focus on the skip button, for the keyboard and assistive technologies.
- `TagsField` keeps a refused suggestion in the input; `ColorPicker` without the opacity slider keeps the current opacity when a swatch is picked and shows that swatch as selected.
- `foldText` folds ą ă đ ĺ ľ ő ŕ ş ș ţ ț ű; `HighlightedText` highlights the whole ß when a match ends inside its ss.
- `Sparkline` reports a `min` or `max` that isn't finite as an error and ignores it.
- The `AngleSlider` dial and the bottom sheet snap handle show the click cursor.
- Touch targets of 48 pixels on touch screens for `Rating`, the `ColorPicker` sliders and fields, the `WeekScheduleGrid` legend, clickable `Banner` and `SelectableContainer` surfaces, the `Steps` headers, the bottom sheet snap handle and the `Combobox` (and `Autocomplete`) options.
- `NavigationMenu` (`@oito2/ui-extras`): Down on a trigger whose panel the pointer opened moves the focus into the panel.
