---
'@oito2/ui': minor
---

**Reduced motion and text scale (P4):** a `ThemeProvider` sets `data-oito2-reduce-motion` when the system settings ask for reduced motion, which turns animations off as `prefers-reduced-motion` does, in CSS and in the components that animate from script. `SystemScope` takes `applyTextScale`: the theme then scales the type styles by `appliedTextScale(settings)` through `--oito2-text-scale` on KDE Plasma, Xfce, Cinnamon, MATE, COSMIC and LXQt. The type tokens are declared on every `.oito2-theme` too.

**Keyboard shortcuts help (P8):** new `ShortcutsHelp` dialog, `ShortcutsHelpView` and `openShortcutsHelp()`, with `shortcutsHelpCommand` bound to F1 and to the primary modifier with Shift and `/` (read from the physical key, ABNT2 included). `Command.alternateShortcuts`, `shortcutsOf`, and `useCommands().all` with disabled commands. Function keys run with the focus in a text field. With nested `Commands`, only the innermost scope around the focus matches a key, against the commands of every scope around it.

**Forms (P7):** new `Form`, `FormController` and `FormErrorSummary`; `Field.Root` takes `required` and `validator` and checks its control (`TextField`, `TextArea`, `TagsField`, `PinEntry` and the controls built on them), showing the error after the control loses the focus or the form finds errors. New `UnsavedChangesGuard`, `UnsavedChangesScope` and `UnsavedChangesController`: they ask before changes are lost when `MasterDetail.Root` or `NavigationPage.Root` switch pages, when the window closes (`WindowCloseGuard`, `isWindowCloseGuard`) and before the page unloads. **Changed:** `TagsField.validator` is now `tagValidator`.

**Drag (P5):** `onReorder` (and `dragHandle`) on `ListBox.Root`, `VirtualList` and `DataTable`: drag a row, or Alt+Up and Alt+Down. `TreeView` takes `onMove`, `canDrop`, `dragHandle` and `dropHighlight`: drop before, into or after a row, the selection together, a closed branch opens after 700 ms, Alt with the arrows moves the active node (into a lazy branch after it loads). Each move is announced.

**Columns (P6):** `DataTable` and the tree grid of `TreeView` take `hiddenColumns`/`onHiddenColumnsChange`, `columnOrder`/`onColumnsReorder`, `onResetColumns` and `pinnedColumns`, with a header menu, header drags and Alt with Left or Right; `TableColumn.hideable`.

**Touch targets (P1):** buttons, icon buttons, chips, segments, toggles, pagination, breadcrumb, editable labels, tree chevrons, grips, sortable headers, window controls and text fields have a 48-pixel hit area in the touch density without changing their look; list, virtual list and data table rows and tabs are 48 pixels tall there; dividers and grips have a 48-pixel drag area whose taps reach the elements beside them. A nested `ContextMenu.Trigger` opens its own menu only.
