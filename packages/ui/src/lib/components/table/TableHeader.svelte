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
  Internal: the header row of a `DataTable` or of a `TreeView` shown as a tree grid. Each
  column header shows its label; a sortable one is a button that asks for the next sort and
  shows the arrow of the current one, and a resizable one has a handle at its end that
  resizes it by dragging or with the arrow keys.

  With column choices, a secondary click or a long press on the header row, or the Menu key
  or Shift+F10 on a focused header, opens a menu that shows or hides each column, moves the
  header's column left or right and resets the columns. Alt with Left or Right on a focused
  header moves its column that way on screen, and a mouse drags a header to another place.
  The first `pinned` columns stay in place while the others scroll sideways.
-->
<script lang="ts" generics="R">
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import type { SortDescriptor } from '../../collections/async-list-controller.svelte.js';
	import { directionOf } from '../../internal/keyboard.js';
	import { pointerDrag } from '../../internal/pointer-drag.js';
	import ResizeHandle from '../../internal/ResizeHandle.svelte';
	import { useLocale } from '../../l10n/locale.js';
	import * as ContextMenu from '../context-menu/context-menu/index.js';
	import * as Menu from '../menu/menu/index.js';
	import { columnResizeMin, type TableColumn } from './table-column.js';

	/** A column as the header menu lists it. */
	interface MenuColumn {
		readonly id: string;
		readonly label: string;
		readonly shown: boolean;
		/** Whether the user can show or hide it now. */
		readonly canToggle: boolean;
	}

	interface Props {
		/** The columns that show, in order. */
		columns: readonly TableColumn<R>[];
		/** The width of each column, in pixels. */
		widths: readonly number[];
		/** The current sort, or `null`. */
		sort?: SortDescriptor | null;
		/** Called with the id of a sortable column whose header is activated; nothing sorts when left out. */
		onSort?: (id: string) => void;
		/** Called while the column at an index is resized, with how much it grows, in pixels. */
		onResize?: (index: number, delta: number) => void;
		/** Called when a resize of the column at an index ends. */
		onResizeEnd?: (index: number) => void;
		/** The height of the row, in pixels. */
		height: number;
		/** The space before the first column, in pixels. */
		inset?: number;
		/** How many of the first columns stay in place while the others scroll sideways. */
		pinned?: number;
		/** Whether the columns scrolled sideways, which shows a divider after the pinned ones. */
		scrolled?: boolean;
		/** Every column for the header menu, hidden ones included; no menu when left out. */
		menuColumns?: readonly MenuColumn[];
		/** Called when the user shows or hides a column from the menu. */
		onToggleColumn?: (id: string, show: boolean) => void;
		/** Whether the column `id` can move `delta` places (-1 or 1) in the shown order. */
		canMoveColumn?: (id: string, delta: number) => boolean;
		/** Called when the user moves the column `id` `delta` places in the shown order. */
		onMoveColumn?: (id: string, delta: number) => void;
		/** Called when the user drags the column `id` to the place of the shown column at `to`. */
		onDropColumn?: (id: string, to: number) => void;
		/** Called when the user picks "Reset columns", which shows only when this is set. */
		onResetColumns?: () => void;
	}

	let {
		columns,
		widths,
		sort = null,
		onSort,
		onResize,
		onResizeEnd,
		height,
		inset = 0,
		pinned = 0,
		scrolled = false,
		menuColumns,
		onToggleColumn,
		canMoveColumn,
		onMoveColumn,
		onDropColumn,
		onResetColumns
	}: Props = $props();

	const id = $props.id();
	const locale = useLocale();
	let element: HTMLDivElement | null = $state(null);
	/** The column whose header the menu opened on. */
	let menuColumn: string | null = $state(null);
	/** The column being dragged, and the shown index it would go to. */
	let dragged: string | null = $state(null);
	let dropIndex: number | null = $state(null);
	let rtl = $derived(element ? directionOf(element) === 'rtl' : false);
	let hasMenu = $derived(
		!!menuColumns && (!!onToggleColumn || !!onMoveColumn || !!onResetColumns)
	);
	/** The offset of each pinned column from the start of the row. */
	let offsets = $derived(
		widths.reduce<number[]>((list, width, i) => [...list, (list[i] ?? inset) + width], [inset])
	);

	/** The `aria-sort` of `column`: its direction when the table is sorted by it, `none` when it could be. */
	function ariaSort(column: TableColumn<R>): 'ascending' | 'descending' | 'none' | undefined {
		if (sort?.column === column.id) return sort.direction;
		return column.sortable && onSort ? 'none' : undefined;
	}

	/** Returns the move of `delta` on screen as a move in the shown order: right is backward in right-to-left layouts. */
	function screenDelta(delta: number): number {
		return rtl ? -delta : delta;
	}

	/** Moves the column `columnId` toward the screen side of `delta` with Alt and an arrow. */
	function onHeaderKey(event: KeyboardEvent, columnId: string): void {
		if (!event.altKey || !onMoveColumn) return;
		if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
		event.preventDefault();
		event.stopPropagation();
		const delta = screenDelta(event.key === 'ArrowLeft' ? -1 : 1);
		if (canMoveColumn?.(columnId, delta) ?? true) onMoveColumn(columnId, delta);
	}

	/** Remembers the column of the header under an event, for the menu it opens. */
	function track(event: Event): void {
		const cell = (event.target as Element | null)?.closest<HTMLElement>('[data-column-id]');
		menuColumn = cell?.dataset.columnId ?? null;
	}

	/** Returns the shown index of the header under `x`, the first or last past either end. */
	function indexAt(x: number): number {
		const cells = [...(element?.querySelectorAll<HTMLElement>('[data-column-id]') ?? [])];
		let index = cells.findIndex((cell) => {
			const box = cell.getBoundingClientRect();
			return x >= box.left && x < box.right;
		});
		if (index < 0) {
			const first = cells[0]?.getBoundingClientRect();
			index = first && (rtl ? x > first.right : x < first.left) ? 0 : cells.length - 1;
		}
		return index;
	}

	/** Returns the attachment that drags the header of `columnId` with a mouse. */
	function headerDrag(columnId: string) {
		if (!onDropColumn) return undefined;
		return pointerDrag({
			mouseOnly: true,
			onStart: () => {
				dragged = columnId;
			},
			onMove: (at) => (dropIndex = indexAt(at.x)),
			onDrop: (at) => {
				const to = indexAt(at.x);
				dragged = null;
				dropIndex = null;
				onDropColumn(columnId, to);
			},
			onCancel: () => {
				dragged = null;
				dropIndex = null;
			}
		});
	}
</script>

{#snippet row()}
	<div
		bind:this={element}
		role="row"
		aria-rowindex={1}
		class="oito2-table-header"
		style:height="{height}px"
		style:padding-inline-start="{inset}px"
		data-dragging={dragged ? '' : undefined}
		oncontextmenucapture={track}
		onkeydowncapture={track}
		onpointerdowncapture={track}
	>
		{#each columns as column, index (column.id)}
			{@const width = widths[index] ?? 0}
			{@const sorted = sort?.column === column.id ? sort.direction : null}
			{@const focusable = !(column.sortable && onSort) && (hasMenu || !!onMoveColumn)}
			<!-- A header without a sort button takes the focus itself when its column can be moved or chosen. -->
			<div
				role="columnheader"
				aria-labelledby="{id}-label-{index}"
				aria-sort={ariaSort(column)}
				class="oito2-table-header-cell"
				tabindex={focusable ? 0 : undefined}
				data-column-id={column.id}
				data-align={column.align ?? 'start'}
				data-pinned={index < pinned ? '' : undefined}
				data-pinned-last={index === pinned - 1 && scrolled ? '' : undefined}
				data-dragged={dragged === column.id ? '' : undefined}
				data-drop={dragged && dragged !== column.id && dropIndex === index ? '' : undefined}
				title={column.tooltip}
				style:width="{width}px"
				style:inset-inline-start={index < pinned ? `${offsets[index] ?? 0}px` : undefined}
				onkeydown={(event) => onHeaderKey(event, column.id)}
				{@attach headerDrag(column.id)}
			>
				{#if column.sortable && onSort}
					<button
						type="button"
						class="oito2-table-header-sort"
						data-oito2-touch-target=""
						onclick={() => onSort(column.id)}
					>
						<span class="oito2-table-header-label" id="{id}-label-{index}"
							>{column.label}</span
						>
						{#if sorted}
							<span class="oito2-table-header-arrow" aria-hidden="true">
								{#if sorted === 'ascending'}<ArrowUp />{:else}<ArrowDown />{/if}
							</span>
						{/if}
					</button>
				{:else}
					<span class="oito2-table-header-label" id="{id}-label-{index}"
						>{column.label}</span
					>
				{/if}
				{#if column.resizable && onResize}
					<ResizeHandle
						axis="horizontal"
						class="oito2-table-header-resize"
						keyboardStep={8}
						label={locale.strings.resizeColumn(column.label)}
						value={width}
						min={columnResizeMin(column.width)}
						max={Math.max(width, 4096)}
						onMove={(delta) => onResize(index, rtl ? -delta : delta)}
						onMoveEnd={() => onResizeEnd?.(index)}
					/>
				{/if}
			</div>
		{/each}
	</div>
{/snippet}

{#if hasMenu && menuColumns}
	<ContextMenu.Root>
		<ContextMenu.Trigger class="oito2-table-header-menu-area">
			{@render row()}
		</ContextMenu.Trigger>
		<ContextMenu.Content>
			{#if onToggleColumn}
				{#each menuColumns as column (column.id)}
					<Menu.CheckboxItem
						checked={column.shown}
						disabled={!column.canToggle}
						onCheckedChange={(show) => onToggleColumn(column.id, show)}
						>{column.label}</Menu.CheckboxItem
					>
				{/each}
			{/if}
			{#if onMoveColumn && menuColumn}
				{@const target = menuColumn}
				{@const left = screenDelta(-1)}
				{@const right = screenDelta(1)}
				{#if onToggleColumn}<Menu.Separator />{/if}
				<Menu.Item
					disabled={!(canMoveColumn?.(target, left) ?? true)}
					onSelect={() => onMoveColumn(target, left)}
					>{locale.strings.moveColumnLeft}</Menu.Item
				>
				<Menu.Item
					disabled={!(canMoveColumn?.(target, right) ?? true)}
					onSelect={() => onMoveColumn(target, right)}
					>{locale.strings.moveColumnRight}</Menu.Item
				>
			{/if}
			{#if onResetColumns}
				<Menu.Separator />
				<Menu.Item onSelect={onResetColumns}>{locale.strings.resetColumns}</Menu.Item>
			{/if}
		</ContextMenu.Content>
	</ContextMenu.Root>
{:else}
	{@render row()}
{/if}

<style>
	@layer oito2 {
		.oito2-table-header {
			display: flex;
			box-sizing: border-box;
			border-bottom: 1px solid var(--oito2-color-outline-variant);
			color: var(--oito2-color-on-surface-variant);
			font: var(--oito2-type-label-large);
			letter-spacing: var(--oito2-type-label-large-tracking);
		}

		.oito2-table-header[data-dragging] {
			cursor: grabbing;
		}

		.oito2-table-header-cell {
			position: relative;
			display: flex;
			flex: none;
			align-items: center;
			box-sizing: border-box;
			min-width: 0;
			padding-inline: var(--oito2-space-sm);
			outline: none;
			background: inherit;
		}

		.oito2-table-header-cell:focus-visible {
			outline: 2px solid var(--oito2-color-primary-text);
			outline-offset: -2px;
		}

		.oito2-table-header-cell[data-pinned] {
			position: sticky;
			z-index: 1;
		}

		.oito2-table-header-cell[data-pinned-last] {
			border-inline-end: 1px solid var(--oito2-color-outline-variant);
		}

		.oito2-table-header-cell[data-dragged] {
			opacity: 0.6;
		}

		.oito2-table-header-cell[data-drop] {
			box-shadow: inset 0 0 0 2px var(--oito2-color-primary-text);
		}

		.oito2-table-header-cell[data-align='center'] {
			justify-content: center;
		}

		.oito2-table-header-cell[data-align='end'] {
			justify-content: flex-end;
		}

		.oito2-table-header-sort {
			display: inline-flex;
			align-items: center;
			gap: var(--oito2-space-xs);
			min-width: 0;
			max-width: 100%;
			height: 100%;
			padding: 0;
			border: none;
			background: none;
			color: inherit;
			font: inherit;
			letter-spacing: inherit;
			cursor: pointer;
		}

		.oito2-table-header-sort:hover {
			color: var(--oito2-color-on-surface);
		}

		.oito2-table-header-label {
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}

		.oito2-table-header-arrow {
			display: inline-flex;
			flex: none;
		}

		.oito2-table-header-arrow :global(svg) {
			width: 14px;
			height: 14px;
		}

		.oito2-table-header-cell :global(.oito2-table-header-resize) {
			inset-inline-end: calc(var(--oito2-space-sm) / -2);
		}

		:global(.oito2-table-header-menu-area) {
			display: block;
			background: inherit;
		}
	}
</style>
