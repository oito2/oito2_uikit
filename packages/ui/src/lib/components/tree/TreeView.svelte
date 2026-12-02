<!--
  Copyright (C) 2026  OITO2

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU General Public License for more details.

  You should have received a copy of the GNU General Public License
  along with this program.  If not, see <https://www.gnu.org/licenses/>.
-->

<!--
  @component
  A tree of the nodes of `collection`, with the open, selected and checked nodes kept in
  `controller`.

  Only the rows in view are rendered, so it handles large trees; give it a height. The tree
  takes the focus as a whole and marks its active row:

  - Up, Down, Home and End move the active row; a single-selection tree selects it, and
    Shift extends a multiple selection.
  - Right opens a branch or moves to its first child; Left closes it or moves to the parent
    (swapped in right-to-left layouts). `*` opens every branch at the level of the active row.
  - Space toggles the check box of a `checkable` tree, or else the selection of a
    multiple-selection one; Control+A (Command+A) selects every shown, enabled node of a
    multiple-selection tree.
  - Enter, or a double click, calls `onActivate`, or opens or closes a branch when it is
    not set.
  - F2 starts an inline rename of the active node when `onRename` is set; Enter or leaving
    the field confirms it and Escape cancels it.
  - Typing letters jumps to the next shown label that starts with them.

  A branch with no children yet and an `onLoadChildren` shows a spinner while its children
  load the first time it opens, or is opened from code; `TreeController.reloadChildren`
  makes it load again. A non-empty `query` shows only the matching nodes and their
  ancestors, all open, with the match highlighted; branches can't be opened or closed while
  filtering.

  With `onContextMenu`, a secondary click or a long press on a row, or the Menu key or
  Shift+F10 on the active row, makes the row active, selects it and reports it with a
  point, so a `ContextMenuController` can open a menu there; the browser's own menu doesn't
  open over the rows.

  With `onMove`, the user moves nodes: by dragging a row (or its grip, with `dragHandle`),
  which takes the selection when the row is part of it, or with Alt and the arrows on the
  active row: up and down among its siblings, into the branch before it (indent) and out of
  its parent (outdent). A line between the rows, at the depth the nodes will have, or a frame
  around the target branch shows the drop; a closed branch held under the pointer for 700
  milliseconds opens; the tree scrolls near its top and bottom edges; Escape cancels. A drop
  into a dragged node or a descendant, or one `canDrop` refuses, shows a "no drop" cursor and
  calls nothing. Each move is announced. The tree doesn't change `collection`: the app moves
  the nodes, such as with `TreeCollection.move`. Rows can't move while filtering or renaming.

  With `columns`, the tree is a tree grid: the first column holds the tree's row content,
  the others the cells of each node, under a header row that stays at the top, as in a
  `DataTable`. Columns wider in total than the tree scroll sideways.
-->
<script lang="ts" generics="T">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import GripVertical from '@lucide/svelte/icons/grip-vertical';
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { tick, untrack } from 'svelte';
	import { SvelteMap, SvelteSet } from 'svelte/reactivity';
	import { foldText } from '../../collections/text-folding.js';
	import {
		isTreeBranch,
		treeNodeLabel,
		type TreeCollection,
		type TreeEntry,
		type TreeNode
	} from '../../collections/tree-collection.js';
	import { directionOf } from '../../internal/keyboard.js';
	import { mergeProps } from '../../internal/merge-props.js';
	import { typeaheadTimeout } from '../../internal/typeahead.js';
	import { Virtualizer } from '../../internal/virtualizer.svelte.js';
	import { announce } from '../../internal/live-region.js';
	import { longPress } from '../../internal/long-press.js';
	import { pointerDrag, type DragPoint } from '../../internal/pointer-drag.js';
	import { useLocale } from '../../l10n/locale.js';
	import CircularProgress from '../progress/CircularProgress.svelte';
	import HighlightedText from '../text/HighlightedText.svelte';
	import {
		columnResizeMin,
		resolveColumnWidths,
		type TableColumn
	} from '../table/table-column.js';
	import {
		moveColumn,
		moveColumnTo,
		pinnedColumnCount,
		shownColumns,
		toggleColumn
	} from '../table/table-columns.js';
	import TableHeader from '../table/TableHeader.svelte';
	import CheckboxMark from '../toggles/CheckboxMark.svelte';
	import { treeCheckStates } from './tree-check.js';
	import { TreeController } from './tree-controller.svelte.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** The nodes of the tree. */
		collection: TreeCollection<T>;
		/** The open, selected and checked nodes; the tree keeps its own when left out. */
		controller?: TreeController;
		/** The content of a row after its disclosure, check box and icon; the label by default. */
		item?: Snippet<[TreeNode<T>]>;
		/** The icon before the label, given the node and whether it is open. */
		icon?: Snippet<[TreeNode<T>, boolean]>;
		/** Called on Enter or a double click on a node; when not set, those open or close a branch. */
		onActivate?: (node: TreeNode<T>) => void;
		/**
		 * Loads the children of an empty branch the first time it opens; the app adds them to
		 * `collection`. When the promise rejects, the branch closes, `onLoadError` is called
		 * (the error is logged when it isn't set) and opening the branch again retries.
		 */
		onLoadChildren?: (node: TreeNode<T>) => Promise<void>;
		/** Called when `onLoadChildren` rejects. */
		onLoadError?: (error: unknown, node: TreeNode<T>) => void;
		/**
		 * Called with a node and its new, trimmed label when a rename is confirmed with a
		 * non-empty label that differs from the old one; F2 renames nothing when not set.
		 */
		onRename?: (node: TreeNode<T>, label: string) => void;
		/** Whether the rows have tristate check boxes, tracked in `controller.checked`. */
		checkable?: boolean;
		/**
		 * Returns the check state of a node of a `checkable` tree: true, false or `mixed`.
		 * When set, it replaces the states derived from `controller.checked`, which the tree
		 * then leaves untouched. It is called only for the rows in view, so it must be cheap.
		 */
		checkState?: (node: TreeNode<T>) => boolean | 'mixed';
		/**
		 * Called with a node and its next check state when its check box is clicked or Space
		 * is pressed on it, while `checkState` is set: true when it is unchecked or mixed,
		 * false when it is checked. Nothing else changes; the app updates what `checkState`
		 * returns.
		 */
		onCheckChange?: (node: TreeNode<T>, checked: boolean) => void;
		/**
		 * Whether a node has a change not applied yet; such rows show a small dot after the
		 * label and a "Pending change" description to assistive technologies.
		 */
		isPending?: (node: TreeNode<T>) => boolean;
		/**
		 * Called with a node, a point in viewport coordinates and whether the keyboard asked
		 * for the menu: on a secondary click or a long press on its row, with the pointer
		 * position, and on the Menu key or Shift+F10 for the active row, with the bottom-start
		 * corner of that row. The row becomes active first and is selected: alone in a single
		 * selection, and in a multiple selection unless it is already part of it. Disabled
		 * rows don't call it. The events it handles don't reach the elements around the tree.
		 */
		onContextMenu?: (
			node: TreeNode<T>,
			at: { x: number; y: number },
			byKeyboard: boolean
		) => void;
		/**
		 * The columns of a tree grid; left out or empty shows the plain tree. The first column
		 * shows the tree's own row content, or its `cell` or `text` in place of the label when
		 * `item` isn't set.
		 */
		columns?: readonly TableColumn<TreeNode<T>>[];
		/**
		 * Called with a column id and its new width when a resize of that column ends; the app
		 * can keep the width and pass it back as a `ColumnWidth.fixed` width.
		 */
		onColumnResize?: (id: string, width: number) => void;
		/** Whether a tree with `columns` shows the header row. Defaults to true. */
		showHeader?: boolean;
		/** The ids of the `columns` the tree doesn't show; the first column always shows. */
		hiddenColumns?: Iterable<string>;
		/**
		 * Called with the ids of the columns to hide when the user shows or hides one through
		 * the header menu, as `DataTable.onHiddenColumnsChange`; the first column can't be
		 * hidden. The columns can't be hidden when left out.
		 */
		onHiddenColumnsChange?: (hidden: Set<string>) => void;
		/** The order of the `columns`, by id, as `DataTable.columnOrder`; the first column always comes first. */
		columnOrder?: readonly string[] | null;
		/**
		 * Called with the ids of all the columns in their new order when the user moves one, as
		 * `DataTable.onColumnsReorder`; the first column can't move, and none moves before it.
		 */
		onColumnsReorder?: (order: string[]) => void;
		/** Called when the user picks "Reset columns" in the header menu, which shows the item only when this is set. */
		onResetColumns?: () => void;
		/** How many shown `columns`, from the start, stay in place while the others scroll sideways; at most all but the last. */
		pinnedColumns?: number;
		/**
		 * Called when nodes are dragged to a new place, or the active node is moved with
		 * Alt and the arrows, with the moved nodes in tree order, the value of their new
		 * parent (`null` for the top level) and their index among its children counted after
		 * the moved nodes are taken out, as `TreeCollection.move` takes it. Only the topmost
		 * dragged nodes are given: a node brings its descendants along. Drops that leave the
		 * tree unchanged call nothing. Rows can't be moved when left out.
		 */
		onMove?: (nodes: TreeNode<T>[], parent: string | null, index: number) => void;
		/**
		 * Whether `nodes` may go into `parent` at `index`; every place but a dragged node and its
		 * descendants is allowed when left out. It is called as the pointer moves, so it must be
		 * cheap.
		 */
		canDrop?: (nodes: TreeNode<T>[], parent: string | null, index: number) => boolean;
		/**
		 * Whether only a grip at the end of each row's label drags the row, instead of the whole
		 * row, with `onMove`. Defaults to false: a mouse drags a row once it moves a few pixels,
		 * a touch after a long press.
		 */
		dragHandle?: boolean;
		/**
		 * The value of a node to mark as the target of a drop from outside the tree, such as
		 * files dragged from the desktop, with the frame of a drop into a branch. Each row
		 * carries its node value in `data-oito2-tree-value`, to find the row under a point.
		 */
		dropHighlight?: string | null;
		/** The text that filters the nodes; blank shows the whole tree. */
		query?: string;
		/** The row height in pixels; defaults to the control height of the density. */
		rowHeight?: number;
		/** The indent of each level in pixels. Defaults to 16. */
		indent?: number;
		/** The rows rendered beyond each edge of the view. Defaults to 8. */
		overscan?: number;
		/** The element. */
		ref?: HTMLDivElement | null;
	}

	let {
		collection,
		controller: controllerProp,
		item,
		icon,
		onActivate,
		onLoadChildren,
		onLoadError,
		onRename,
		checkable = false,
		checkState: checkStateProp,
		onCheckChange,
		isPending,
		onContextMenu,
		columns = [],
		onColumnResize,
		showHeader = true,
		hiddenColumns = [],
		onHiddenColumnsChange,
		columnOrder = null,
		onColumnsReorder,
		onResetColumns,
		pinnedColumns = 0,
		onMove,
		canDrop,
		dragHandle = false,
		dropHighlight = null,
		query = '',
		rowHeight,
		indent = 16,
		overscan = 8,
		ref = $bindable(null),
		class: className,
		...rest
	}: Props = $props();

	const id = $props.id();
	const locale = useLocale();
	const ownController = new TreeController();
	let controller = $derived(controllerProp ?? ownController);

	/** The space above the first row and below the last one, in pixels. */
	const padding = 4;

	let active: string | null = $state(null);
	let anchor: string | null = null;
	let renaming: string | null = $state(null);
	let focused = $state(false);
	let keyboard = $state(false);
	let measuredRow = $state(34);
	const loading = new SvelteSet<string>();
	/** The branches whose children loaded, with the reload count of the controller at the time. */
	const loaded = new SvelteMap<string, number>();
	let headerHeight = $state(0);
	let treeWidth = $state(0);
	/** The widths the user gave columns by resizing them, by column id. */
	let overrides: Record<string, number> = $state({});
	let typed = '';
	let typedTimer: ReturnType<typeof setTimeout> | undefined;

	let trimmedQuery = $derived(query.trim());
	let filtering = $derived(trimmedQuery !== '');
	let filtered = $derived(filtering ? collection.search(trimmedQuery) : null);
	let source = $derived(filtered ?? collection);
	let entries: TreeEntry<T>[] = $derived(
		filtered ? filtered.flatten() : collection.visible(controller.expanded)
	);
	let indexes = $derived(new Map(entries.map((entry, i) => [entry.node.value, i])));
	let checkStates = $derived(
		checkable && !checkStateProp ? treeCheckStates(collection, controller.checked) : null
	);
	let grid = $derived(columns.length > 0);
	let hidden = $derived(new Set(hiddenColumns));
	/** The columns that show, in order; the first declared one always first. */
	let shown = $derived(
		grid ? shownColumns(columns, hidden, columnOrder, { firstFixed: true }) : []
	);
	let pinned = $derived(pinnedColumnCount(pinnedColumns, shown.length));
	let scrolled = $state(false);
	/** The space on each side of the rows, in pixels. */
	const inset = 4;
	let widths = $derived(
		grid ? resolveColumnWidths(shown, Math.max(0, treeWidth - 2 * inset), overrides) : []
	);
	let gridWidth = $derived(widths.reduce((sum, width) => sum + width, 0));
	/** The offset of each pinned column from the start of its row. */
	let offsets = $derived(
		widths.reduce<number[]>((list, width, i) => [...list, (list[i] ?? inset) + width], [inset])
	);

	/** Reports the new order of the columns and announces the moved column's place. */
	function reorderColumns(id: string, order: string[] | null): void {
		if (!order) return;
		onColumnsReorder?.(order);
		const next = shownColumns(columns, hidden, order, { firstFixed: true });
		const position = next.findIndex((column) => column.id === id);
		const column = next[position];
		if (column)
			announce(locale.strings.movedColumn(column.label, position + 1, next.length), 'polite');
	}
	let row = $derived(rowHeight ?? measuredRow);
	let multiple = $derived(controller.selectionMode === 'multiple');

	const virtualizer = new Virtualizer({
		count: () => entries.length,
		rowHeight: () => row,
		overscan: () => overscan,
		start: () => (grid && showHeader ? headerHeight : padding),
		stickyTop: () => (grid && showHeader ? headerHeight : 0)
	});

	/** The rows to render: those in view plus the overscan, and the active row. */
	let rendered = $derived.by(() => {
		const { first, last } = virtualizer.range;
		const result: number[] = [];
		const activeIndex = indexOf(active);
		if (activeIndex >= 0 && activeIndex < first) result.push(activeIndex);
		for (let i = first; i <= last; i++) result.push(i);
		if (activeIndex > last) result.push(activeIndex);
		return result;
	});

	// Forgets the active, anchor and renamed rows once they are no longer shown.
	$effect(() => {
		if (active !== null && !indexes.has(active)) active = null;
		if (renaming !== null && !indexes.has(renaming)) renaming = null;
	});

	// Follows the scroll position and view height of the tree.
	$effect(() => {
		const element = ref;
		if (element) return virtualizer.observe(element);
	});

	// Reads the control height of the density and the width of the tree, which can change
	// with its size.
	$effect(() => {
		const element = ref;
		if (!element) return;
		const onScroll = () => (scrolled = element.scrollLeft !== 0);
		element.addEventListener('scroll', onScroll, { passive: true });
		const measure = () => {
			treeWidth = element.clientWidth;
			const control = parseFloat(
				getComputedStyle(element).getPropertyValue('--oito2-control-height')
			);
			if (control > 0) measuredRow = control;
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		return () => {
			observer.disconnect();
			element.removeEventListener('scroll', onScroll);
		};
	});

	function indexOf(value: string | null): number {
		return value === null ? -1 : (indexes.get(value) ?? -1);
	}

	function rowId(index: number): string {
		return `${id}-row-${index}`;
	}

	/** Whether `node` shows as open; every branch is open while filtering. */
	function isOpen(node: TreeNode<T>): boolean {
		return filtering || controller.isExpanded(node.value);
	}

	/** Scrolls the row at `index` fully into view, with the list padding around it. */
	function reveal(index: number): void {
		virtualizer.reveal(index, padding);
	}

	/**
	 * Makes `value` active and reveals it; a single-selection tree selects it, and with
	 * `extend` a multiple-selection tree selects the enabled rows from the anchor to it.
	 */
	function activate(value: string, extend = false): void {
		active = value;
		const mode = controller.selectionMode;
		if (mode === 'single') {
			controller.setSelected([value]);
			anchor = value;
		} else if (mode === 'multiple' && extend) {
			const to = indexOf(value);
			let from = indexOf(anchor);
			// Falls back to the target when the anchor is no longer shown.
			if (from < 0) {
				from = to;
				anchor = value;
			}
			const range = entries.slice(Math.min(from, to), Math.max(from, to) + 1);
			controller.setSelected(range.filter((e) => !e.node.disabled).map((e) => e.node.value));
		} else if (!extend) {
			anchor = value;
		}
		reveal(indexOf(value));
	}

	/** Whether the children of the branch `value` loaded since the last `reloadChildren` of it. */
	function isLoaded(value: string): boolean {
		return loaded.get(value) === (controller.reloads.get(value) ?? 0);
	}

	/** Whether the open branch `node` has no children yet and `onLoadChildren` should load them. */
	function needsLoad(node: TreeNode<T>): boolean {
		return (
			!!onLoadChildren &&
			isTreeBranch(node) &&
			(node.children?.length ?? 0) === 0 &&
			!isLoaded(node.value) &&
			!loading.has(node.value)
		);
	}

	/** Opens or closes the branch `node`, loading its children the first time an empty branch opens. */
	async function setExpanded(node: TreeNode<T>, expanded: boolean): Promise<void> {
		if (!isTreeBranch(node) || filtering) return;
		controller.setExpanded(node.value, expanded);
		if (expanded && needsLoad(node)) await load(node);
	}

	// Loads the children of the open, empty branches in view, such as a branch opened from
	// code or one `reloadChildren` asked to load again.
	$effect(() => {
		if (!onLoadChildren || filtering) return;
		for (const entry of entries) {
			const node = entry.node;
			if (controller.isExpanded(node.value) && needsLoad(node))
				untrack(() => void load(node));
		}
	});

	/** Loads the children of the branch `node` through `onLoadChildren`. */
	async function load(node: TreeNode<T>): Promise<void> {
		const value = node.value;
		const reloads = controller.reloads.get(value) ?? 0;
		loading.add(value);
		try {
			await onLoadChildren?.(node);
			loaded.set(value, reloads);
		} catch (error) {
			controller.setExpanded(value, false);
			if (onLoadError) onLoadError(error, node);
			else console.error('oito2: failed to load tree children', error);
		} finally {
			loading.delete(value);
		}
	}

	/** Runs the primary action of `node`: `onActivate`, or opening or closing a branch. */
	function primary(node: TreeNode<T>): void {
		if (onActivate) onActivate(node);
		else if (isTreeBranch(node)) void setExpanded(node, !controller.isExpanded(node.value));
	}

	/** Toggles the check box of `node`, or else its selection in a multiple-selection tree. */
	function toggleSpace(node: TreeNode<T>): void {
		if (checkable) toggleCheck(node);
		else if (multiple) controller.toggleSelected(node.value);
	}

	/**
	 * Toggles the check box of `node`: through `onCheckChange` when `checkState` is set, or
	 * else in `controller.checked`.
	 */
	function toggleCheck(node: TreeNode<T>): void {
		if (checkStateProp) onCheckChange?.(node, checkStateProp(node) !== true);
		else controller.toggleChecked(collection, node.value);
	}

	/** Makes `node` active, selects it unless it is already part of a multiple selection, and reports it to `onContextMenu`. */
	function contextMenu(
		node: TreeNode<T>,
		at: { x: number; y: number },
		byKeyboard: boolean
	): void {
		if (!onContextMenu || node.disabled) return;
		active = node.value;
		anchor = node.value;
		const mode = controller.selectionMode;
		if (mode === 'single' || (mode === 'multiple' && !controller.isSelected(node.value)))
			controller.setSelected([node.value]);
		onContextMenu(node, at, byKeyboard);
	}

	/** Grows the column at `index` by `delta` pixels, no narrower than its resize minimum. */
	function resize(index: number, delta: number): void {
		const column = shown[index];
		if (!column) return;
		const width = Math.max(columnResizeMin(column.width), (widths[index] ?? 0) + delta);
		overrides = { ...overrides, [column.id]: width };
	}

	/** Reports the width of the column at `index` through `onColumnResize`. */
	function endResize(index: number): void {
		const column = shown[index];
		const width = widths[index];
		if (column && width !== undefined) onColumnResize?.(column.id, width);
	}

	/** Returns the value of the first enabled row from `from` + `delta` on, or `null`. */
	function step(from: number, delta: number): string | null {
		for (let i = from + delta; i >= 0 && i < entries.length; i += delta) {
			const entry = entries[i];
			if (entry && !entry.node.disabled) return entry.node.value;
		}
		return null;
	}

	/**
	 * Adds `character` to the typed prefix, which resets after a pause, and activates the
	 * next enabled row after `index` whose label starts with it; repeating one character
	 * cycles through its matches.
	 */
	function typeAhead(character: string, index: number): void {
		clearTimeout(typedTimer);
		typedTimer = setTimeout(() => (typed = ''), typeaheadTimeout);
		const repeat = typed === character;
		typed = repeat ? character : typed + character;
		const needle = foldText(typed);
		const start = repeat || typed.length === 1 ? index + 1 : Math.max(index, 0);
		for (let n = 0; n < entries.length; n++) {
			const entry = entries[(start + n) % entries.length];
			if (
				entry &&
				!entry.node.disabled &&
				foldText(treeNodeLabel(entry.node)).startsWith(needle)
			) {
				activate(entry.node.value);
				return;
			}
		}
	}

	function onkeydown(event: KeyboardEvent): void {
		// Keys pressed in the header of a tree grid stay with the header.
		if (event.target !== ref) return;
		keyboard = true;
		if (renaming !== null || entries.length === 0) return;
		const command = event.ctrlKey || event.metaKey;
		const index = indexOf(active);
		const current = index < 0 ? undefined : entries[index];
		const rtl = ref ? directionOf(ref) === 'rtl' : false;
		if (event.altKey) {
			if (!onMove || !current || command) return;
			const moves: Record<string, 'up' | 'down' | 'indent' | 'outdent'> = {
				ArrowUp: 'up',
				ArrowDown: 'down',
				[rtl ? 'ArrowLeft' : 'ArrowRight']: 'indent',
				[rtl ? 'ArrowRight' : 'ArrowLeft']: 'outdent'
			};
			const move = moves[event.key];
			if (!move) return;
			event.preventDefault();
			void moveByKey(current.node, move);
			return;
		}
		if (
			onContextMenu &&
			(event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey))
		) {
			event.preventDefault();
			event.stopPropagation();
			if (!current) return;
			const box = document.getElementById(rowId(index))?.getBoundingClientRect();
			if (box)
				contextMenu(current.node, { x: rtl ? box.right : box.left, y: box.bottom }, true);
			return;
		}
		const openKey = rtl ? 'ArrowLeft' : 'ArrowRight';
		const closeKey = rtl ? 'ArrowRight' : 'ArrowLeft';
		const target = (value: string | null) => {
			if (value !== null) activate(value, event.shiftKey);
		};
		switch (event.key) {
			case 'ArrowDown':
				target(current ? step(index, 1) : step(-1, 1));
				break;
			case 'ArrowUp':
				target(current ? step(index, -1) : step(entries.length, -1));
				break;
			case 'Home':
				target(step(-1, 1));
				break;
			case 'End':
				target(step(entries.length, -1));
				break;
			case openKey: {
				if (!current) return;
				const node = current.node;
				if (isTreeBranch(node) && !isOpen(node)) void setExpanded(node, true);
				else if (isTreeBranch(node)) {
					const child = entries[index + 1];
					if (child && child.depth > current.depth) activate(child.node.value);
				}
				break;
			}
			case closeKey: {
				if (!current) return;
				const node = current.node;
				if (isTreeBranch(node) && isOpen(node) && !filtering) void setExpanded(node, false);
				else {
					const parent = collection.parentOf(node.value);
					if (parent !== null && indexOf(parent) >= 0) activate(parent);
				}
				break;
			}
			case '*':
				if (!current) return;
				for (const sibling of collection.siblingsOf(current.node.value))
					if (isTreeBranch(sibling) && !isOpen(sibling)) void setExpanded(sibling, true);
				break;
			case 'Enter':
				if (!current) return;
				primary(current.node);
				break;
			case ' ':
				if (!current) return;
				toggleSpace(current.node);
				break;
			case 'F2':
				if (!current || !onRename || current.node.disabled) return;
				renaming = current.node.value;
				break;
			default:
				if ((event.key === 'a' || event.key === 'A') && command) {
					if (!multiple) return;
					controller.setSelected(
						entries.filter((e) => !e.node.disabled).map((e) => e.node.value)
					);
					break;
				}
				if (event.key.length !== 1 || event.key.trim() === '' || command) return;
				typeAhead(event.key, index);
		}
		event.preventDefault();
	}

	function onfocus(event: FocusEvent): void {
		if (event.target !== ref) return;
		focused = true;
		// Shows the active row when the browser shows a focus ring, as after Tab.
		keyboard = ref?.matches(':focus-visible') ?? false;
		if (active === null && entries.length > 0) {
			const selected = entries.find((e) => controller.isSelected(e.node.value));
			active = (selected ?? entries[0])?.node.value ?? null;
		}
	}

	/**
	 * Focuses the tree and activates `node`, toggling it with Control or Command and
	 * extending the selection with Shift in a multiple-selection tree.
	 */
	function onRowClick(event: MouseEvent, node: TreeNode<T>): void {
		if (node.disabled) return;
		ref?.focus({ preventScroll: true });
		keyboard = false;
		if (multiple && (event.ctrlKey || event.metaKey)) {
			active = node.value;
			controller.toggleSelected(node.value);
			anchor = node.value;
		} else if (multiple && event.shiftKey) {
			activate(node.value, true);
		} else {
			active = node.value;
			anchor = node.value;
			if (controller.selectionMode !== 'none') controller.setSelected([node.value]);
		}
	}

	/** Ends the rename of `node` with `text`, or cancels it when `text` is `null`. */
	function finishRename(node: TreeNode<T>, text: string | null): void {
		if (renaming !== node.value) return;
		renaming = null;
		if (text !== null && text !== '' && text !== treeNodeLabel(node)) onRename?.(node, text);
		ref?.focus({ preventScroll: true });
	}

	/** Focuses the rename field and selects its text. */
	function renameField(input: HTMLInputElement): void {
		input.focus();
		input.select();
	}

	/** A drag of nodes: their values and the topmost nodes, in tree order. */
	interface TreeDrag {
		readonly values: ReadonlySet<string>;
		readonly nodes: TreeNode<T>[];
	}

	/** Where a drag would drop, and whether it may. */
	interface TreeDrop {
		/** The row the pointer is over. */
		readonly row: number;
		/** Before or after the row, or into it. */
		readonly placement: 'before' | 'inside' | 'after';
		readonly parent: string | null;
		readonly index: number;
		/** The depth the nodes would have, for the drop line. */
		readonly depth: number;
		readonly allowed: boolean;
		/** Whether the drop would leave the tree as it is. */
		readonly noop: boolean;
	}

	let drag: TreeDrag | null = $state.raw(null);
	let treeDrop: TreeDrop | null = $state.raw(null);
	let rowsElement: HTMLDivElement | null = $state(null);
	let openTimer: ReturnType<typeof setTimeout> | undefined;
	let openTarget: string | null = null;
	/** Whether rows can be moved now. */
	let canMove = $derived(!!onMove && !filtering && renaming === null);

	/** Returns the nodes a drag of `node` takes: the selection when it holds `node`, the node alone otherwise. */
	function dragOf(node: TreeNode<T>): TreeDrag {
		const values =
			multiple && controller.isSelected(node.value)
				? [...controller.selected].filter(
						(value) => collection.has(value) && !collection.find(value)?.disabled
					)
				: [node.value];
		const set = new Set(values);
		const nodes = collection
			.flatten()
			.filter(
				(entry) =>
					set.has(entry.node.value) &&
					!collection.ancestorsOf(entry.node.value).some((value) => set.has(value))
			)
			.map((entry) => entry.node);
		return { values: set, nodes };
	}

	/** Returns the attachment that drags the row of `node`, from the row or, with `handle`, its grip. */
	function rowDrag(node: TreeNode<T>, handle = false) {
		if (!onMove || node.disabled) return undefined;
		return pointerDrag({
			handle,
			scroller: () => ref ?? null,
			onStart: () => {
				if (!canMove) return false;
				active = node.value;
				ref?.focus({ preventScroll: true });
				drag = dragOf(node);
			},
			onMove: (at) => updateDrop(at),
			onDrop: (at) => {
				const current = drag;
				const target = current ? dropAt(current, at) : null;
				endDrag();
				if (current && target?.allowed && !target.noop) void perform(current.nodes, target);
			},
			onCancel: () => endDrag()
		});
	}

	/** Ends the drag without moving anything. */
	function endDrag(): void {
		drag = null;
		treeDrop = null;
		clearTimeout(openTimer);
		openTarget = null;
	}

	/** Follows the pointer: the drop under it, and the closed branch it holds open after 700 ms. */
	function updateDrop(at: DragPoint): void {
		const current = drag;
		if (!current) return;
		treeDrop = dropAt(current, at);
		const entry = treeDrop?.placement === 'inside' ? entries[treeDrop.row] : undefined;
		const branch = entry && isTreeBranch(entry.node) && !isOpen(entry.node) ? entry.node : null;
		if (branch?.value === openTarget) return;
		clearTimeout(openTimer);
		openTarget = branch?.value ?? null;
		if (branch)
			openTimer = setTimeout(() => {
				if (drag) void setExpanded(branch, true);
			}, 700);
	}

	/**
	 * Returns the drop for `current` at the pointer `at`: the top quarter of a branch drops
	 * before it, the bottom quarter after it and the middle into it, as its last child; a
	 * leaf takes the top or the bottom half; a drop after an open branch with shown children
	 * goes in as its first child. `null` outside the tree.
	 */
	function dropAt(current: TreeDrag, at: DragPoint): TreeDrop | null {
		const element = ref;
		const rows = rowsElement;
		if (!element || !rows || entries.length === 0) return null;
		const view = element.getBoundingClientRect();
		if (at.x < view.left || at.x > view.right || at.y < view.top || at.y > view.bottom)
			return null;
		const y = at.y - rows.getBoundingClientRect().top;
		let index: number;
		let fraction: number;
		if (y < 0) [index, fraction] = [0, 0];
		else if (y >= entries.length * row) [index, fraction] = [entries.length - 1, 1];
		else {
			index = Math.floor(y / row);
			fraction = (y - index * row) / row;
		}
		const entry = entries[index] as TreeEntry<T>;
		const node = entry.node;
		const branch = isTreeBranch(node);
		const placement: TreeDrop['placement'] = branch
			? fraction < 0.25
				? 'before'
				: fraction > 0.75
					? 'after'
					: 'inside'
			: fraction < 0.5
				? 'before'
				: 'after';
		let parent: string | null;
		let gap: number;
		let depth = entry.depth;
		const position = entry.indexPath.at(-1) ?? 0;
		if (placement === 'before') {
			parent = collection.parentOf(node.value);
			gap = position;
		} else if (placement === 'inside') {
			parent = node.value;
			gap = node.children?.length ?? 0;
			depth = entry.depth + 1;
		} else if (branch && (entries[index + 1]?.depth ?? -1) > entry.depth) {
			parent = node.value;
			gap = 0;
			depth = entry.depth + 1;
		} else {
			parent = collection.parentOf(node.value);
			gap = position + 1;
		}
		return resolveDrop(current, { row: index, placement, parent, gap, depth });
	}

	/** Completes a drop at `gap` among the children of `parent`, before the moved nodes are taken out. */
	function resolveDrop(
		current: TreeDrag,
		place: {
			row: number;
			placement: TreeDrop['placement'];
			parent: string | null;
			gap: number;
			depth: number;
		}
	): TreeDrop {
		const { parent, gap } = place;
		const siblings = parent === null ? collection.roots : collection.childrenOf(parent);
		let index = gap;
		for (let k = 0; k < gap && k < siblings.length; k++)
			if (current.values.has(siblings[k]?.value ?? '')) index--;
		const intoMoved =
			parent !== null &&
			(current.values.has(parent) ||
				collection.ancestorsOf(parent).some((value) => current.values.has(value)));
		let noop = false;
		if (!intoMoved) {
			const before = siblings.map((sibling) => sibling.value);
			const after = siblings
				.map((sibling) => sibling.value)
				.filter((value) => !current.values.has(value));
			after.splice(index, 0, ...current.nodes.map((moved) => moved.value));
			noop = before.length === after.length && before.every((value, i) => value === after[i]);
		}
		const allowed = !intoMoved && (canDrop?.(current.nodes, parent, index) ?? true);
		return { ...place, index, allowed, noop };
	}

	/**
	 * Moves `nodes` to the place of `target` through `onMove`, opens the branch they go
	 * into and announces the result. A branch whose children `onLoadChildren` hasn't loaded
	 * yet opens and loads first, and the nodes go after the loaded children.
	 */
	async function perform(
		nodes: TreeNode<T>[],
		target: { parent: string | null; index: number; placement?: TreeDrop['placement'] }
	): Promise<void> {
		let { parent, index } = target;
		const into = parent === null ? undefined : collection.find(parent);
		if (into && isTreeBranch(into) && needsLoad(into)) {
			controller.setExpanded(into.value, true);
			await load(into);
			await tick();
			if (!isLoaded(into.value)) return;
			index = collection.childrenOf(into.value).length;
			if (!(canDrop?.(nodes, parent, index) ?? true)) {
				announce(locale.strings.cantDropHere, 'polite');
				return;
			}
		}
		onMove?.(nodes, parent, index);
		if (parent !== null) controller.setExpanded(parent, true);
		const first = nodes[0];
		if (!first) return;
		const label = treeNodeLabel(first);
		const parentNode = parent === null ? undefined : collection.find(parent);
		announce(
			parentNode
				? locale.strings.movedInto(label, treeNodeLabel(parentNode), index + 1)
				: locale.strings.movedToTopLevel(label, index + 1),
			'polite'
		);
	}

	/**
	 * Moves the active `node` with Alt and an arrow: up or down among its siblings, into the
	 * branch before it as its last child (indent), or after its parent (outdent). A move
	 * `canDrop` refuses is announced; one that can't go that way does nothing.
	 */
	async function moveByKey(
		node: TreeNode<T>,
		move: 'up' | 'down' | 'indent' | 'outdent'
	): Promise<void> {
		if (!onMove || node.disabled || !canMove) return;
		const value = node.value;
		const path = collection.indexPathOf(value);
		if (!path) return;
		const parent = collection.parentOf(value);
		const siblings = collection.siblingsOf(value);
		const i = path.at(-1) ?? 0;
		let target: { parent: string | null; index: number } | null = null;
		if (move === 'up') target = i === 0 ? null : { parent, index: i - 1 };
		else if (move === 'down')
			target = i >= siblings.length - 1 ? null : { parent, index: i + 1 };
		else if (move === 'indent') {
			const into = siblings[i - 1];
			if (into && isTreeBranch(into))
				target = { parent: into.value, index: into.children?.length ?? 0 };
		} else if (parent !== null) {
			target = {
				parent: collection.parentOf(parent),
				index: (collection.indexPathOf(parent)?.at(-1) ?? 0) + 1
			};
		}
		if (!target) return;
		const into = target.parent === null ? undefined : collection.find(target.parent);
		const lazy = !!into && isTreeBranch(into) && needsLoad(into);
		if (!lazy && !(canDrop?.([node], target.parent, target.index) ?? true)) {
			announce(locale.strings.cantDropHere, 'polite');
			return;
		}
		await perform([node], target);
		void tick().then(() => reveal(indexOf(value)));
	}

	function checkState(node: TreeNode<T>): boolean | 'mixed' {
		if (checkStateProp) return checkStateProp(node);
		return checkStates?.get(node.value) ?? false;
	}

	/** Returns the text of the cell of `node` in a column after the first, or an empty one. */
	function cellText(column: TableColumn<TreeNode<T>>, node: TreeNode<T>): string {
		return column.text?.(node) ?? '';
	}
</script>

<!-- The tree is a tree, or a tree grid with columns: both widgets that take the focus. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	bind:this={ref}
	role={grid ? 'treegrid' : 'tree'}
	tabindex="0"
	aria-multiselectable={multiple || undefined}
	aria-colcount={grid ? shown.length : undefined}
	aria-activedescendant={focused && active !== null && renaming === null
		? rowId(indexOf(active))
		: undefined}
	class={['oito2-tree-view', className]}
	data-keyboard={keyboard ? '' : undefined}
	data-grid={grid ? '' : undefined}
	data-header={grid && showHeader ? '' : undefined}
	data-dragging={drag ? '' : undefined}
	data-no-drop={drag && treeDrop && !treeDrop.allowed ? '' : undefined}
	style:--oito2-tree-row-height="{row}px"
	style:--oito2-tree-indent="{indent}px"
	{...mergeProps(rest, {
		onkeydown,
		onfocus,
		onblur: (event: FocusEvent) => {
			if (event.target === ref && !ref?.contains(event.relatedTarget as Node | null))
				focused = false;
		},
		onpointerdown: () => (keyboard = false)
	})}
>
	{#if grid && showHeader}
		<div role="rowgroup" class="oito2-tree-view-header" bind:offsetHeight={headerHeight}>
			<TableHeader
				columns={shown}
				{widths}
				onResize={resize}
				onResizeEnd={endResize}
				height={row}
				{inset}
				{pinned}
				{scrolled}
				menuColumns={onHiddenColumnsChange || onColumnsReorder || onResetColumns
					? columns.map((column) => ({
							id: column.id,
							label: column.label,
							shown: shown.includes(column),
							canToggle:
								toggleColumn(
									columns,
									hidden,
									columnOrder,
									column.id,
									!shown.includes(column),
									{
										firstFixed: true
									}
								) !== null
						}))
					: undefined}
				onToggleColumn={onHiddenColumnsChange
					? (id, show) => {
							const next = toggleColumn(columns, hidden, columnOrder, id, show, {
								firstFixed: true
							});
							if (next) onHiddenColumnsChange(next);
						}
					: undefined}
				canMoveColumn={(id, delta) =>
					moveColumn(columns, hidden, columnOrder, id, delta, pinned, {
						firstFixed: true
					}) !== null}
				onMoveColumn={onColumnsReorder
					? (id, delta) =>
							reorderColumns(
								id,
								moveColumn(columns, hidden, columnOrder, id, delta, pinned, {
									firstFixed: true
								})
							)
					: undefined}
				onDropColumn={onColumnsReorder
					? (id, to) =>
							reorderColumns(
								id,
								moveColumnTo(columns, hidden, columnOrder, id, to, pinned, {
									firstFixed: true
								})
							)
					: undefined}
				{onResetColumns}
			/>
		</div>
	{/if}
	<div
		bind:this={rowsElement}
		class="oito2-tree-view-rows"
		role={grid ? 'rowgroup' : 'presentation'}
		style:height="{entries.length * row}px"
		style:min-width={grid ? `${gridWidth + 2 * inset}px` : undefined}
	>
		{#each rendered as index (entries[index]?.node.value)}
			{@const entry = entries[index] as TreeEntry<T>}
			{@const node = entry.node}
			{@const open = isTreeBranch(node) && isOpen(node)}
			{@const selected = controller.isSelected(node.value)}
			{@const siblings = source.siblingsOf(node.value).length}
			{@const pending = isPending?.(node) ?? false}
			<div
				id={rowId(index)}
				role={grid ? 'row' : 'treeitem'}
				tabindex="-1"
				class="oito2-tree-view-row"
				aria-level={entry.depth + 1}
				aria-setsize={siblings}
				aria-posinset={(entry.indexPath.at(-1) ?? 0) + 1}
				aria-expanded={isTreeBranch(node) ? open : undefined}
				aria-selected={controller.selectionMode === 'none' ? undefined : selected}
				aria-checked={checkable && !grid ? checkState(node) : undefined}
				aria-disabled={node.disabled || undefined}
				aria-busy={loading.has(node.value) || undefined}
				aria-describedby={pending ? `${rowId(index)}-pending` : undefined}
				data-selected={selected ? '' : undefined}
				data-active={focused && active === node.value ? '' : undefined}
				data-disabled={node.disabled ? '' : undefined}
				data-oito2-tree-value={node.value}
				data-moving={drag?.values.has(node.value) ? '' : undefined}
				data-drop-target={(treeDrop?.allowed &&
					treeDrop.placement === 'inside' &&
					treeDrop.row === index) ||
				dropHighlight === node.value
					? ''
					: undefined}
				style:top="{index * row}px"
				style:width={grid ? `${gridWidth}px` : undefined}
				style:padding-inline-start={grid
					? undefined
					: `calc(var(--oito2-space-xs) + ${entry.depth} * var(--oito2-tree-indent))`}
				onmousedown={(event) => event.preventDefault()}
				onclick={(event) => onRowClick(event, node)}
				onkeydown={() => {}}
				ondblclick={() => {
					if (!node.disabled) primary(node);
				}}
				oncontextmenu={(event) => {
					if (!onContextMenu) return;
					event.preventDefault();
					event.stopPropagation();
					ref?.focus({ preventScroll: true });
					keyboard = false;
					contextMenu(node, { x: event.clientX, y: event.clientY }, false);
				}}
				{@attach onContextMenu && !onMove
					? longPress((at) => contextMenu(node, at, false))
					: undefined}
				{@attach dragHandle ? undefined : rowDrag(node)}
			>
				{#if grid}
					<div
						role="gridcell"
						class="oito2-tree-view-cell oito2-tree-view-main"
						data-align={columns[0]?.align ?? 'start'}
						data-pinned={pinned > 0 ? '' : undefined}
						data-pinned-last={pinned === 1 && scrolled ? '' : undefined}
						style:inset-inline-start={pinned > 0 ? `${inset}px` : undefined}
						style:width="{widths[0] ?? 0}px"
						style:padding-inline-start="calc(var(--oito2-space-xs) + {entry.depth} * var(--oito2-tree-indent))"
					>
						{@render main(node, open, pending, rowId(index))}
					</div>
					{#each shown.slice(1) as column, i (column.id)}
						<div
							role="gridcell"
							class="oito2-tree-view-cell"
							data-align={column.align ?? 'start'}
							data-pinned={i + 1 < pinned ? '' : undefined}
							data-pinned-last={i + 2 === pinned && scrolled ? '' : undefined}
							style:inset-inline-start={i + 1 < pinned
								? `${offsets[i + 1] ?? 0}px`
								: undefined}
							style:width="{widths[i + 1] ?? 0}px"
						>
							{#if column.cell}{@render column.cell(node)}{:else}{cellText(
									column,
									node
								)}{/if}
						</div>
					{/each}
				{:else}
					{@render main(node, open, pending, rowId(index))}
				{/if}
			</div>
		{/each}
		{#if treeDrop?.allowed && !treeDrop.noop && treeDrop.placement !== 'inside'}
			<div
				class="oito2-tree-view-drop-line"
				aria-hidden="true"
				style:top="{(treeDrop.row + (treeDrop.placement === 'after' ? 1 : 0)) * row}px"
				style:inset-inline-start="calc(var(--oito2-space-xs) + {treeDrop.depth} * var(--oito2-tree-indent)
				+ 20px)"
			></div>
		{/if}
	</div>
</div>

{#snippet main(node: TreeNode<T>, open: boolean, pending: boolean, id: string)}
	<span class="oito2-tree-view-disclosure">
		{#if isTreeBranch(node)}
			{#if loading.has(node.value)}
				<CircularProgress size={14} strokeWidth={2} label={locale.strings.loading} />
			{:else}
				<span
					class="oito2-tree-view-chevron"
					data-oito2-touch-target=""
					data-state={open ? 'open' : 'closed'}
					data-filtering={filtering ? '' : undefined}
					aria-hidden="true"
					onclick={(event) => {
						event.stopPropagation();
						void setExpanded(node, !open);
					}}
					ondblclick={(event) => event.stopPropagation()}
				>
					<ChevronRight />
				</span>
			{/if}
		{/if}
	</span>
	{#if checkable}
		<!-- In a tree grid the check box carries the check state, which a row can't. -->
		<span
			class="oito2-tree-view-check oito2-toggle-host"
			data-disabled={node.disabled ? '' : undefined}
			role={grid ? 'checkbox' : undefined}
			aria-checked={grid ? checkState(node) : undefined}
			aria-disabled={grid && node.disabled ? true : undefined}
			aria-label={grid ? treeNodeLabel(node) : undefined}
			aria-hidden={grid ? undefined : 'true'}
			onclick={(event) => {
				event.stopPropagation();
				if (!node.disabled) toggleCheck(node);
			}}
			ondblclick={(event) => event.stopPropagation()}
		>
			<CheckboxMark checked={checkState(node)} />
		</span>
	{/if}
	{#if icon}<span class="oito2-tree-view-icon">{@render icon(node, open)}</span>{/if}
	<span class="oito2-tree-view-label">
		{#if renaming === node.value}
			<input
				class="oito2-tree-view-rename"
				value={treeNodeLabel(node)}
				aria-label={treeNodeLabel(node)}
				{@attach renameField}
				onmousedown={(event) => event.stopPropagation()}
				onclick={(event) => event.stopPropagation()}
				ondblclick={(event) => event.stopPropagation()}
				onkeydown={(event) => {
					event.stopPropagation();
					if (event.key === 'Enter') {
						event.preventDefault();
						finishRename(node, event.currentTarget.value.trim());
					} else if (event.key === 'Escape') {
						event.preventDefault();
						finishRename(node, null);
					}
				}}
				onblur={(event) => finishRename(node, event.currentTarget.value.trim())}
			/>
		{:else if item}
			{@render item(node)}
		{:else if grid && columns[0]?.cell}
			{@render columns[0].cell(node)}
		{:else if filtering}
			<HighlightedText text={treeNodeLabel(node)} query={trimmedQuery} />
		{:else if grid && columns[0]?.text}
			{columns[0].text(node)}
		{:else}
			{treeNodeLabel(node)}
		{/if}
	</span>
	{#if onMove && dragHandle && !node.disabled}
		<span
			class="oito2-tree-view-grip"
			aria-hidden="true"
			{@attach rowDrag(node, true)}
			data-oito2-touch-target=""><GripVertical /></span
		>
	{/if}
	{#if pending}
		<span class="oito2-tree-view-pending" aria-hidden="true"></span>
		<!-- Hidden, so it stays out of the row name; the row refers to it as its description. -->
		<span hidden id="{id}-pending">{locale.strings.pendingChange}</span>
	{/if}
{/snippet}

<style>
	@layer oito2 {
		.oito2-tree-view {
			position: relative;
			box-sizing: border-box;
			overflow: auto;
			padding-block: 4px;
			outline: none;
			color: var(--oito2-color-on-surface);
			font: var(--oito2-type-body-medium);
			letter-spacing: var(--oito2-type-body-medium-tracking);
		}

		.oito2-tree-view-rows {
			position: relative;
		}

		/* The header row takes the place of the space above the rows. */
		.oito2-tree-view[data-header] {
			padding-top: 0;
		}

		.oito2-tree-view-header {
			position: sticky;
			top: 0;
			z-index: 1;
			background: var(--oito2-tree-view-header-background, var(--oito2-color-surface));
		}

		.oito2-tree-view[data-grid] .oito2-tree-view-row {
			inset-inline-end: auto;
			gap: 0;
			padding-inline-end: 0;
		}

		.oito2-tree-view-cell {
			display: flex;
			flex: none;
			align-items: center;
			box-sizing: border-box;
			min-width: 0;
			height: 100%;
			padding-inline: var(--oito2-space-sm);
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}

		/* A pinned cell covers the cells that scroll under it, in the row's color. */
		.oito2-tree-view-cell[data-pinned] {
			position: sticky;
			z-index: 1;
			background: var(--oito2-tree-view-header-background, var(--oito2-color-surface));
		}

		.oito2-tree-view-row[data-selected] .oito2-tree-view-cell[data-pinned] {
			background: var(--oito2-color-selected-fill);
		}

		.oito2-tree-view-cell[data-pinned-last] {
			border-inline-end: 1px solid var(--oito2-color-outline-variant);
		}

		.oito2-tree-view-main {
			gap: var(--oito2-space-xs);
			padding-inline-end: var(--oito2-space-sm);
		}

		.oito2-tree-view-cell[data-align='center'] {
			justify-content: center;
		}

		.oito2-tree-view-cell[data-align='end'] {
			justify-content: flex-end;
		}

		.oito2-tree-view[data-dragging],
		.oito2-tree-view[data-dragging] .oito2-tree-view-row {
			cursor: grabbing;
		}

		.oito2-tree-view[data-no-drop],
		.oito2-tree-view[data-no-drop] .oito2-tree-view-row {
			cursor: no-drop;
		}

		.oito2-tree-view-row[data-moving] {
			opacity: 0.6;
		}

		/* The frame of the branch a drop goes into. */
		.oito2-tree-view-row[data-drop-target] {
			box-shadow: inset 0 0 0 2px var(--oito2-color-primary-text);
		}

		/* The line where the dropped nodes go, at the depth they will have. */
		.oito2-tree-view-drop-line {
			position: absolute;
			inset-inline-end: var(--oito2-space-xs);
			height: 2px;
			margin-top: -1px;
			border-radius: 1px;
			background: var(--oito2-color-primary-text);
			pointer-events: none;
		}

		.oito2-tree-view-grip {
			display: inline-flex;
			flex: none;
			color: var(--oito2-color-on-surface-variant);
			cursor: grab;
			touch-action: none;
		}

		.oito2-tree-view-grip :global(svg) {
			width: 16px;
			height: 16px;
		}

		.oito2-tree-view-pending {
			flex: none;
			width: 6px;
			height: 6px;
			border-radius: 50%;
			background: var(--oito2-color-warning);
		}

		.oito2-tree-view-row {
			position: absolute;
			inset-inline: var(--oito2-space-xs);
			box-sizing: border-box;
			display: flex;
			align-items: center;
			gap: var(--oito2-space-xs);
			height: var(--oito2-tree-row-height);
			padding-inline-end: var(--oito2-space-sm);
			border-radius: var(--oito2-radius-small);
			cursor: pointer;
			user-select: none;
			--oito2-icon-size: 16px;
		}

		.oito2-tree-view-row:hover:not([data-selected], [data-disabled]) {
			background: color-mix(in srgb, var(--oito2-color-on-surface) 6%, transparent);
		}

		.oito2-tree-view-row[data-selected] {
			background: var(--oito2-color-selected-fill);
			color: var(--oito2-color-on-selected-fill);
		}

		.oito2-tree-view-row[data-disabled] {
			color: color-mix(in srgb, var(--oito2-color-on-surface) 38%, transparent);
			cursor: default;
		}

		.oito2-tree-view[data-keyboard] .oito2-tree-view-row[data-active] {
			outline: 2px solid var(--oito2-color-primary-text);
			outline-offset: -2px;
		}

		.oito2-tree-view-disclosure {
			display: inline-flex;
			flex: none;
			align-items: center;
			justify-content: center;
			width: 20px;
		}

		/* The spinner follows the row's text, so it shows on the selected fill too. */
		.oito2-tree-view-row[data-selected] .oito2-tree-view-disclosure :global(.arc) {
			stroke: currentColor;
		}

		.oito2-tree-view-row[data-selected] .oito2-tree-view-disclosure :global(.track) {
			stroke: color-mix(in srgb, currentColor 30%, transparent);
		}

		.oito2-tree-view-chevron {
			display: inline-flex;
			cursor: pointer;
			transition: transform 150ms ease;
		}

		.oito2-tree-view-chevron :global(svg) {
			width: 16px;
			height: 16px;
		}

		.oito2-tree-view-chevron[data-state='open'] {
			transform: rotate(90deg);
		}

		.oito2-tree-view-chevron[data-filtering] {
			cursor: default;
		}

		.oito2-tree-view:dir(rtl) .oito2-tree-view-chevron {
			transform: scaleX(-1);
		}

		.oito2-tree-view:dir(rtl) .oito2-tree-view-chevron[data-state='open'] {
			transform: scaleX(-1) rotate(90deg);
		}

		.oito2-tree-view-check {
			display: inline-flex;
			flex: none;
		}

		.oito2-tree-view-icon {
			display: inline-flex;
			flex: none;
		}

		.oito2-tree-view-icon :global(svg) {
			width: 16px;
			height: 16px;
		}

		.oito2-tree-view-label {
			flex: 1;
			min-width: 0;
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}

		.oito2-tree-view-rename {
			box-sizing: border-box;
			width: 100%;
			padding: 2px var(--oito2-space-xs);
			border: 1px solid var(--oito2-color-primary-text);
			border-radius: var(--oito2-radius-small);
			background: var(--oito2-color-surface-container-lowest);
			color: var(--oito2-color-on-surface);
			font: inherit;
			letter-spacing: inherit;
			outline: none;
		}

		@media (prefers-reduced-motion: reduce) {
			.oito2-tree-view-chevron {
				transition: none;
			}
		}

		/* The same, inside a theme whose system settings ask for reduced motion. */
		:global([data-oito2-reduce-motion]) .oito2-tree-view-chevron {
			transition: none;
		}
	}
</style>
