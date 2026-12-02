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
  A table of the items of `collection` in `columns`, built on a `VirtualList`: only the
  rows in view are rendered, and it selects and answers the keyboard as the list does, with
  the selection kept in `controller` (or in a controller of its own). Give it a height.

  A header row with the column labels stays above the rows. A resizable column has a
  handle at the end of its header, and `onColumnResize` reports its width when a resize
  ends; the table keeps the new width meanwhile. A click, Enter or Space on the header of a
  sortable column calls `onSortChange` with the next sort: ascending, then descending, then
  none. The header of the `sort` column shows an arrow. The table doesn't sort: the app
  sorts the items, or an `AsyncListController` reloads them, and passes them back with the
  new `sort`.

  Columns wider in total than the table scroll sideways, with the header; the first
  `pinnedColumns` stay in place, with a divider after them once the table has scrolled.

  The user chooses the columns when the app handles the changes: with
  `onHiddenColumnsChange`, a secondary click or a long press on the header, or the Menu key
  or Shift+F10 on a focused header, opens a menu that shows or hides each column (one always
  shows, and a column whose `hideable` is false stays); with `onColumnsReorder`, the user
  moves a column by dragging its header with a mouse, with Alt and Left or Right on its
  focused header, or with "Move column left" and "Move column right" in the menu (pinned
  columns move only among themselves, and the others only after them); with
  `onResetColumns`, the menu has "Reset columns". The table doesn't change `hiddenColumns`
  or `columnOrder`: the app keeps the values it is called with and passes them back.

  Assistive
  technologies read it as a grid: the header labels as column headers, with the sort state
  of sortable ones, and each row with its cells.

  `class` and `style` apply to the scrolling frame; the other attributes, such as
  `aria-label`, to the grid inside it.
-->
<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { SortDescriptor } from '../../collections/async-list-controller.svelte.js';
	import type { ListCollection } from '../../collections/list-collection.js';
	import type {
		SelectionController,
		SelectionMode
	} from '../../collections/selection-controller.svelte.js';
	import { announce } from '../../internal/live-region.js';
	import { useLocale } from '../../l10n/locale.js';
	import { nextSort } from '../table/sort.js';
	import {
		moveColumn,
		moveColumnTo,
		pinnedColumnCount,
		shownColumns,
		toggleColumn
	} from '../table/table-columns.js';
	import {
		columnResizeMin,
		resolveColumnWidths,
		type TableColumn
	} from '../table/table-column.js';
	import TableHeader from '../table/TableHeader.svelte';
	import type { VirtualListLoader } from '../virtual-list/virtual-list.js';
	import VirtualListBase from '../virtual-list/VirtualListBase.svelte';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** The rows. */
		collection: ListCollection<T>;
		/**
		 * The columns. The first column shows the item label when it has neither `cell` nor
		 * `text`; other columns without them show empty cells.
		 */
		columns: readonly TableColumn<T>[];
		/** The selection over `collection`; the table keeps its own when left out. */
		controller?: SelectionController<T>;
		/** How many rows the table's own controller selects. Defaults to `single`. */
		mode?: SelectionMode;
		/** The values the table's own controller selects at first. */
		defaultValues?: Iterable<string>;
		/** Called with the selected values, in collection order, whenever they change. */
		onValuesChange?: (values: readonly string[]) => void;
		/** The current sort, by column id, or `null`. */
		sort?: SortDescriptor | null;
		/**
		 * Called with the next sort when the header of a sortable column is activated:
		 * ascending for a column the table isn't sorted by, descending for an ascending one
		 * and `null` for a descending one. The headers don't sort when left out.
		 */
		onSortChange?: (sort: SortDescriptor | null) => void;
		/**
		 * Called with a column id and its new width when a resize of that column ends; the app
		 * can keep the width and pass it back as a `ColumnWidth.fixed` width.
		 */
		onColumnResize?: (id: string, width: number) => void;
		/** Called on Enter or a double click on an enabled row. */
		onActivate?: (item: T) => void;
		/**
		 * The height of the rows and the header in pixels. By default the header is the control
		 * height of the density and the rows too, or a touch target tall in the touch density.
		 */
		rowHeight?: number;
		/** The rows rendered beyond each edge of the view. Defaults to 8. */
		overscan?: number;
		/** Called when the last rows come near the view, as `VirtualList.onReachEnd`. */
		onReachEnd?: () => void;
		/** How close to the end, in pixels, `onReachEnd` runs. Defaults to 200. */
		reachEndThreshold?: number;
		/** The controller the rows load through, as `VirtualList.loader`. */
		loader?: VirtualListLoader;
		/** Whether the header row shows. Defaults to true. */
		showHeader?: boolean;
		/** The ids of the columns the table doesn't show; when every column is hidden, the first one in order shows. */
		hiddenColumns?: Iterable<string>;
		/** Called with the ids of the columns to hide when the user shows or hides one; the columns can't be hidden when left out. */
		onHiddenColumnsChange?: (hidden: Set<string>) => void;
		/** The order of the columns, by id; the columns it doesn't list follow in declared order. */
		columnOrder?: readonly string[] | null;
		/** Called with the ids of all the columns, hidden ones included, in their new order when the user moves one; they can't move when left out. */
		onColumnsReorder?: (order: string[]) => void;
		/** Called when the user picks "Reset columns" in the header menu, which shows the item only when this is set. */
		onResetColumns?: () => void;
		/** How many of the shown columns, from the start, stay in place while the others scroll sideways; at most all but the last. Defaults to 0. */
		pinnedColumns?: number;
		/**
		 * Called when the user moves an item, with its index in `collection.items` and the
		 * index it ends at once taken out of its place: moving the first of three items to the
		 * end reports `(0, 2)`. Whole rows can be dragged, moved one place with Alt+Up and
		 * Alt+Down, and each move is announced; disabled items don't move. The table doesn't
		 * change `collection`: the app moves the row, and usually clears `sort`, as the new order no longer follows it. The items can't be reordered when left out.
		 */
		onReorder?: (from: number, to: number) => void;
		/** Shown when there are no rows and nothing is loading; a "No items" text by default. */
		empty?: Snippet;
		/** The scrolling frame. */
		ref?: HTMLDivElement | null;
		/** The grid inside the frame, which takes the focus. */
		listRef?: HTMLDivElement | null;
	}

	let {
		collection,
		columns,
		sort = null,
		onSortChange,
		onColumnResize,
		rowHeight,
		showHeader = true,
		hiddenColumns = [],
		onHiddenColumnsChange,
		columnOrder = null,
		onColumnsReorder,
		onResetColumns,
		pinnedColumns = 0,
		ref = $bindable(null),
		listRef = $bindable(null),
		...rest
	}: Props = $props();

	/** The space on each side of the rows, in pixels. */
	const margin = 4;

	const locale = useLocale();
	let hidden = $derived(new Set(hiddenColumns));
	/** The columns that show, in order. */
	let shown = $derived(shownColumns(columns, hidden, columnOrder));
	let pinned = $derived(pinnedColumnCount(pinnedColumns, shown.length));
	let scrolled = $state(false);
	let frameWidth = $state(0);
	let measuredRow = $state(34);
	let row = $derived(rowHeight ?? measuredRow);
	/** The widths the user gave columns by resizing them, by column id. */
	let overrides: Record<string, number> = $state({});
	let widths = $derived(
		resolveColumnWidths(shown, Math.max(0, frameWidth - 2 * margin), overrides)
	);
	/** The offset of each pinned column from the start of the row. */
	let offsets = $derived(
		widths.reduce<number[]>(
			(list, width, i) => [...list, (list[i] ?? margin) + width],
			[margin]
		)
	);
	let totalWidth = $derived(widths.reduce((sum, width) => sum + width, 0) + 2 * margin);

	// Forgets the widths of columns that are gone.
	$effect(() => {
		const ids = new Set(columns.map((column) => column.id));
		const stale = Object.keys(overrides).filter((id) => !ids.has(id));
		if (stale.length === 0) return;
		const next = { ...overrides };
		for (const id of stale) delete next[id];
		overrides = next;
	});

	// Follows the width of the frame and the control height of the density.
	$effect(() => {
		const frame = ref;
		if (!frame) return;
		const onScroll = () => (scrolled = frame.scrollLeft !== 0);
		frame.addEventListener('scroll', onScroll, { passive: true });
		const measure = () => {
			frameWidth = frame.clientWidth;
			const control = parseFloat(
				getComputedStyle(frame).getPropertyValue('--oito2-control-height')
			);
			if (control > 0) measuredRow = control;
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(frame);
		return () => {
			observer.disconnect();
			frame.removeEventListener('scroll', onScroll);
		};
	});

	/** Reports the new order of the columns and announces the moved column's place. */
	function reorder(id: string, order: string[] | null): void {
		if (!order) return;
		onColumnsReorder?.(order);
		const next = shownColumns(columns, hidden, order);
		const position = next.findIndex((column) => column.id === id);
		const column = next[position];
		if (column)
			announce(locale.strings.movedColumn(column.label, position + 1, next.length), 'polite');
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

	/** Returns the text of the cell of `item` in `column`, or `null` for an empty cell. */
	function textOf(column: TableColumn<T>, item: T): string | null {
		if (column.text) return column.text(item);
		return column === columns[0] ? collection.getLabel(item) : null;
	}
</script>

{#snippet header()}
	<TableHeader
		columns={shown}
		{widths}
		{sort}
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
							!shown.includes(column)
						) !== null
				}))
			: undefined}
		onToggleColumn={onHiddenColumnsChange
			? (id, show) => {
					const next = toggleColumn(columns, hidden, columnOrder, id, show);
					if (next) onHiddenColumnsChange(next);
				}
			: undefined}
		canMoveColumn={(id, delta) =>
			moveColumn(columns, hidden, columnOrder, id, delta, pinned) !== null}
		onMoveColumn={onColumnsReorder
			? (id, delta) =>
					reorder(id, moveColumn(columns, hidden, columnOrder, id, delta, pinned))
			: undefined}
		onDropColumn={onColumnsReorder
			? (id, to) => reorder(id, moveColumnTo(columns, hidden, columnOrder, id, to, pinned))
			: undefined}
		{onResetColumns}
		onSort={onSortChange ? (id) => onSortChange(nextSort(sort, id)) : undefined}
		onResize={resize}
		onResizeEnd={endResize}
		height={row}
		inset={margin}
	/>
{/snippet}

{#snippet cells(item: T)}
	{#each shown as column, index (column.id)}
		<div
			role="gridcell"
			class="oito2-data-table-cell"
			data-align={column.align ?? 'start'}
			data-pinned={index < pinned ? '' : undefined}
			data-pinned-last={index === pinned - 1 && scrolled ? '' : undefined}
			style:width="{widths[index] ?? 0}px"
			style:inset-inline-start={index < pinned ? `${offsets[index] ?? 0}px` : undefined}
		>
			{#if column.cell}
				{@render column.cell(item)}
			{:else}
				{textOf(column, item) ?? ''}
			{/if}
		</div>
	{/each}
{/snippet}

<VirtualListBase
	bind:ref
	bind:listRef
	{collection}
	{rowHeight}
	showCheckmarks={false}
	grid={{
		header: showHeader ? header : undefined,
		width: totalWidth,
		columnCount: shown.length,
		cells
	}}
	{...rest}
	class={['oito2-data-table', rest.class]}
/>

<style>
	@layer oito2 {
		.oito2-data-table-cell {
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
		.oito2-data-table-cell[data-pinned] {
			position: sticky;
			z-index: 1;
			background: var(--oito2-data-table-header-background, var(--oito2-color-surface));
		}

		:global([data-selected]) .oito2-data-table-cell[data-pinned] {
			background: var(--oito2-color-selected-fill);
		}

		.oito2-data-table-cell[data-pinned-last] {
			border-inline-end: 1px solid var(--oito2-color-outline-variant);
		}

		.oito2-data-table-cell[data-align='center'] {
			justify-content: center;
		}

		.oito2-data-table-cell[data-align='end'] {
			justify-content: flex-end;
		}

		:global(.oito2-data-table) :global(.oito2-virtual-list-grid-header) {
			background: var(--oito2-data-table-header-background, var(--oito2-color-surface));
		}
	}
</style>
