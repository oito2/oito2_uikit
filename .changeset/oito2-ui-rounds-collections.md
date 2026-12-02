---
'@oito2/ui': minor
---

New `VirtualList`: a list box for thousands of items that renders only the rows in view, with fixed or variable row heights, Page Up and Page Down, `onReachEnd`, a `loader` (such as an `AsyncListController`) with loading and error rows and a "Retry" button, a header, a footer and an empty state. New `DataTable` on top of it: columns (`TableColumn`, fixed or flexible widths) with a header that stays at the top, resizable columns (`onColumnResize`), sorting (`sort`, `onSortChange`, through `nextSort`) and sideways scrolling.

`TreeView` gains controlled check states (`checkState`, `onCheckChange`), pending marks (`isPending`), `onContextMenu` for a secondary click, a long press, the Menu key or Shift+F10, and `columns` that show it as a tree grid with a fixed header and resizable columns (`onColumnResize`, `showHeader`). It loads the children of an empty branch opened from code, and `TreeController.reloadChildren` makes a branch load its children again. New `ContextMenuController` opens a `ContextMenu.Root` from code at a point.

**Changed:** a `ListCollection` with `getGroup` keeps the items of each group together, the groups in the order they first appear, so `items`, `values` and indexes follow the order the groups are shown in; lists with interleaved groups change order. A disabled `ContextMenu.Trigger` no longer swallows Shift+F10 and the Menu key.
