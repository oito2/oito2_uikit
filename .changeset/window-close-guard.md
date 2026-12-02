---
'@oito2/ui-window': minor
---

`NativeWindowController` is a `WindowCloseGuard`: `addCloseHandler` adds a handler asked before the window closes, such as an `UnsavedChangesGuard`'s, and the window closes only when every handler allows it (a handler that throws keeps it open). New `destroy()` closes the window without asking; a guarded close needs the `core:window:allow-destroy` permission. `WindowResizeHandles` has L-shaped corners that reach 16 pixels along each side, as in oito2_ui, so the content in a corner keeps its clicks.
