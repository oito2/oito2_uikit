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
  Internal: the scrolling, virtualized list that `VirtualList` and `DataTable` are built on.
  It renders only the rows in view, keeps the selection in a `SelectionController` and
  answers the keyboard as a `ListBox.Root` does, with Page Up and Page Down too.

  `class` and `style` go to the scrolling frame, which needs a height; the other attributes
  go to the focusable list inside it. With `grid`, the list is a grid: its header stays at
  the top while the rows scroll, and each row renders the cells the grid gives.
-->
<script lang="ts" generics="T">
	import Check from '@lucide/svelte/icons/check';
	import GripVertical from '@lucide/svelte/icons/grip-vertical';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import { untrack, type Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { ListCollection } from '../../collections/list-collection.js';
	import {
		SelectionController,
		type SelectionMode
	} from '../../collections/selection-controller.svelte.js';
	import { ListReorder, reorderValueAttribute } from '../../internal/list-reorder.svelte.js';
	import { mergeProps } from '../../internal/merge-props.js';
	import { Virtualizer } from '../../internal/virtualizer.svelte.js';
	import { useLocale } from '../../l10n/locale.js';
	import Button from '../button/Button.svelte';
	import { ListBoxState } from '../list-box/list-box-state.svelte.js';
	import CircularProgress from '../progress/CircularProgress.svelte';
	import type { VirtualListLoader } from './virtual-list.js';

	/** What a grid adds to the list: its header, the width of its rows and the cells of a row. */
	interface Grid<T> {
		/** The header row, kept at the top of the frame. */
		header?: Snippet;
		/** The width of the rows in pixels, wider than the frame to scroll sideways. */
		width: number;
		/** The number of columns. */
		columnCount: number;
		/** The cells of the row of an item. */
		cells: Snippet<[T, boolean]>;
	}

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		collection: ListCollection<T>;
		controller?: SelectionController<T>;
		mode?: SelectionMode;
		defaultValues?: Iterable<string>;
		onValuesChange?: (values: readonly string[]) => void;
		onActivate?: (item: T) => void;
		item?: Snippet<[T, boolean]>;
		rowHeight?: number;
		variableHeight?: boolean;
		overscan?: number;
		onReachEnd?: () => void;
		reachEndThreshold?: number;
		loader?: VirtualListLoader;
		header?: Snippet;
		footer?: Snippet;
		empty?: Snippet;
		showCheckmarks?: boolean;
		grid?: Grid<T> | null;
		onReorder?: (from: number, to: number) => void;
		dragHandle?: boolean;
		ref?: HTMLDivElement | null;
		listRef?: HTMLDivElement | null;
	}

	let {
		collection,
		controller: controllerProp,
		mode = 'single',
		defaultValues,
		onValuesChange,
		onActivate,
		item,
		rowHeight,
		variableHeight = false,
		overscan = 8,
		onReachEnd,
		reachEndThreshold = 200,
		loader,
		header,
		footer,
		empty,
		showCheckmarks = true,
		grid = null,
		onReorder,
		dragHandle = false,
		ref = $bindable(null),
		listRef = $bindable(null),
		class: className,
		style,
		...rest
	}: Props = $props();

	const id = $props.id();
	const locale = useLocale();

	/** The space between the frame and the rows. */
	const padding = 4;

	// The list's own controller starts from the first collection and follows it below.
	const ownController = untrack(
		() => new SelectionController<T>(collection, { mode, initialValues: defaultValues })
	);
	let controller = $derived(controllerProp ?? ownController);

	// Keeps the list's own controller on the current collection.
	$effect(() => {
		if (!controllerProp && ownController.collection !== collection)
			ownController.collection = collection;
	});

	// Reports selection changes after the first render.
	let reported: readonly string[] | null = null;
	$effect(() => {
		const values = controller.selectedValues;
		if (reported !== null && reported !== values) onValuesChange?.(values);
		reported = values;
	});

	let measuredRow = $state(34);
	let headerHeight = $state(0);
	let gridHeaderHeight = $state(0);
	let row = $derived(rowHeight ?? measuredRow);

	const virtualizer = new Virtualizer({
		count: () => collection.length,
		rowHeight: () => row,
		variable: () => variableHeight,
		keyOf: (index) => collection.values[index] ?? String(index),
		overscan: () => overscan,
		start: () => headerHeight + gridHeaderHeight + padding,
		stickyTop: () => gridHeaderHeight
	});

	const list = new ListBoxState<T>({
		id,
		collection: () => collection,
		controller: () => controller,
		onActivate: () => onActivate,
		reveal: (value) => virtualizer.reveal(collection.indexOf(value), padding),
		pageSize: () => virtualizer.pageRows
	});

	let rowsElement: HTMLDivElement | null = $state(null);
	const reorder = new ListReorder<T>({
		collection: () => collection,
		onReorder: () => onReorder,
		rows: () => rowsElement,
		scroller: () => ref,
		activate: (value) => {
			list.active = value;
			listRef?.focus({ preventScroll: true });
		},
		reveal: (value) => virtualizer.reveal(collection.indexOf(value), padding),
		locale
	});

	/** The rows to render: those in view plus the overscan, and the active row. */
	let rendered = $derived.by(() => {
		const { first, last } = virtualizer.range;
		const result: number[] = [];
		const activeIndex = collection.indexOf(list.active);
		if (activeIndex >= 0 && activeIndex < first) result.push(activeIndex);
		for (let i = first; i <= last; i++) result.push(i);
		if (activeIndex > last) result.push(activeIndex);
		return result;
	});

	let busy = $derived((loader?.isLoading ?? false) || (loader?.isLoadingMore ?? false));
	let failed = $derived(loader != null && loader.error != null);
	let isEmpty = $derived(collection.isEmpty && !busy && !failed);

	// Forgets the active row once its item is gone.
	$effect(() => {
		if (list.active !== null && !collection.has(list.active)) list.active = null;
	});

	// Forgets the measured heights when the rows stop being measured.
	$effect(() => {
		if (!variableHeight) untrack(() => virtualizer.reset());
	});

	// Follows the scroll position and view height of the frame.
	$effect(() => {
		const frame = ref;
		if (frame) return virtualizer.observe(frame);
	});

	// Reads the control height of the density, which can change with the size of the frame.
	$effect(() => {
		const frame = ref;
		if (!frame) return;
		const measure = () => {
			const style = getComputedStyle(frame);
			const control = parseFloat(style.getPropertyValue('--oito2-control-height'));
			// A row is at least a touch target tall, plus its 1-pixel gaps, in the touch density.
			const target = parseFloat(style.getPropertyValue('--oito2-target-min')) || 0;
			if (control > 0) measuredRow = Math.max(control, target + 2);
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(frame);
		return () => observer.disconnect();
	});

	/** Whether `onReachEnd` and the next page can run the next time the end comes near. */
	let armed = true;
	let seenLength = -1;
	let wasBusy = false;

	// Arms the reach-end callbacks again when the items change or a load ends, then runs
	// them when the end is within the threshold; they stay off until it is farther again.
	$effect(() => {
		const frame = ref;
		const length = collection.length;
		const loading = busy;
		void virtualizer.scrollTop;
		void virtualizer.viewport;
		void virtualizer.total;
		void failed;
		if (!frame) return;
		untrack(() => {
			if (length !== seenLength || (wasBusy && !loading)) armed = true;
			seenLength = length;
			wasBusy = loading;
			if (loading) return;
			const after = frame.scrollHeight - frame.scrollTop - frame.clientHeight;
			if (after > reachEndThreshold) {
				armed = true;
				return;
			}
			if (!armed) return;
			armed = false;
			onReachEnd?.();
			if (loader && loader.error == null && loader.hasMore) loader.loadMore().catch(() => {});
		});
	});

	/** Retries the failed load: the next page when there is one, or else the whole list. */
	function retry(): void {
		if (!loader) return;
		(loader.hasMore ? loader.loadMore() : loader.reload()).catch(() => {});
	}
</script>

<div
	bind:this={ref}
	class={['oito2-virtual-list', className]}
	data-grid={grid ? '' : undefined}
	data-variable={variableHeight ? '' : undefined}
	{style}
	style:--oito2-virtual-list-row-height="{row}px"
>
	{#if header}
		<div class="oito2-virtual-list-header" bind:offsetHeight={headerHeight}>
			{@render header()}
		</div>
	{/if}
	<!-- The list is a listbox or a grid, both widgets that take the focus. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		bind:this={listRef}
		role={grid ? 'grid' : 'listbox'}
		tabindex="0"
		aria-multiselectable={list.multiple || undefined}
		aria-rowcount={grid ? collection.length + (grid.header ? 1 : 0) : undefined}
		aria-colcount={grid ? grid.columnCount : undefined}
		aria-busy={busy || undefined}
		aria-activedescendant={list.focused && list.active !== null && collection.has(list.active)
			? list.optionId(list.active)
			: undefined}
		class="oito2-virtual-list-list"
		data-keyboard={list.keyboard ? '' : undefined}
		data-reordering={reorder.dragging !== null ? '' : undefined}
		style:min-width={grid ? `${grid.width}px` : undefined}
		{...mergeProps(rest, {
			onkeydown: (event: KeyboardEvent) => {
				if (event.target !== event.currentTarget) return;
				if (reorder.keydown(event, list.active) || list.keydown(event))
					event.preventDefault();
			},
			onfocus: (event: FocusEvent) => {
				if (event.target !== event.currentTarget) return;
				list.focus((event.currentTarget as HTMLElement).matches(':focus-visible'));
			},
			onblur: (event: FocusEvent) => {
				if (event.target === event.currentTarget) list.focused = false;
			},
			onpointerdown: () => (list.keyboard = false)
		})}
	>
		{#if grid?.header}
			<div
				role="rowgroup"
				class="oito2-virtual-list-grid-header"
				bind:offsetHeight={gridHeaderHeight}
			>
				{@render grid.header()}
			</div>
		{/if}
		<div
			bind:this={rowsElement}
			role={grid ? 'rowgroup' : 'presentation'}
			class="oito2-virtual-list-rows"
			style:height="{virtualizer.total}px"
		>
			{#each rendered as index (collection.values[index])}
				{@const entry = collection.items[index] as T}
				{@const value = collection.getValue(entry)}
				{@const disabled = collection.isDisabled(entry)}
				{@const selected = controller.isSelected(value)}
				<div
					id={list.optionId(value)}
					role={grid ? 'row' : 'option'}
					aria-selected={grid && controller.mode === 'none' ? undefined : selected}
					aria-disabled={disabled || undefined}
					aria-setsize={grid ? undefined : collection.length}
					aria-posinset={grid ? undefined : index + 1}
					aria-rowindex={grid ? index + (grid.header ? 2 : 1) : undefined}
					class="oito2-virtual-list-row"
					data-selected={selected ? '' : undefined}
					data-active={list.focused && list.active === value ? '' : undefined}
					data-disabled={disabled ? '' : undefined}
					data-drop={reorder.dropSide(value)}
					data-dragging={reorder.dragging === value ? '' : undefined}
					{...{ [reorderValueAttribute]: onReorder ? value : undefined }}
					style:top="{virtualizer.offsetOf(index)}px"
					style:height={variableHeight ? undefined : `${row}px`}
					onclick={(event) => {
						listRef?.focus({ preventScroll: true });
						list.click(value, event);
					}}
					ondblclick={() => list.activateItem(value)}
					{@attach variableHeight ? virtualizer.measure(value) : undefined}
					{@attach dragHandle ? undefined : reorder.rowDrag(value)}
				>
					<div class="oito2-virtual-list-item">
						{#if onReorder && dragHandle && !grid}
							<span
								class="oito2-virtual-list-grip"
								data-oito2-touch-target=""
								aria-hidden="true"
								data-disabled={disabled ? '' : undefined}
								{@attach reorder.rowDrag(value, true)}><GripVertical /></span
							>
						{/if}
						{#if grid}
							{@render grid.cells(entry, selected)}
						{:else}
							<span class="oito2-virtual-list-content">
								{#if item}{@render item(
										entry,
										selected
									)}{:else}{collection.getLabel(entry)}{/if}
							</span>
							{#if list.multiple && showCheckmarks}
								<span class="oito2-virtual-list-check" aria-hidden="true"
									><Check /></span
								>
							{/if}
						{/if}
					</div>
				</div>
			{/each}
		</div>
	</div>
	{#if failed}
		<div class="oito2-virtual-list-status" data-state="error">
			<span class="oito2-virtual-list-error-icon" aria-hidden="true"><CircleX /></span>
			<span class="oito2-virtual-list-status-text" role="status"
				>{locale.strings.loadFailed}</span
			>
			<Button variant="text" onclick={retry}>{locale.strings.retry}</Button>
		</div>
	{:else if busy}
		<div class="oito2-virtual-list-status" data-state="loading" style:min-height="{row}px">
			<CircularProgress size={14} strokeWidth={2} aria-hidden="true" />
			<span class="oito2-virtual-list-status-text" role="status"
				>{loader?.isLoading ? locale.strings.loading : locale.strings.loadingMore}</span
			>
		</div>
	{:else if isEmpty}
		<div class="oito2-virtual-list-empty">
			{#if empty}{@render empty()}{:else}{locale.strings.noItems}{/if}
		</div>
	{/if}
	{#if footer}
		<div class="oito2-virtual-list-footer">{@render footer()}</div>
	{/if}
</div>

<style>
	@layer oito2 {
		.oito2-virtual-list {
			position: relative;
			display: flex;
			flex-direction: column;
			box-sizing: border-box;
			overflow: auto;
			color: var(--oito2-color-on-surface);
			font: var(--oito2-type-body-medium);
			letter-spacing: var(--oito2-type-body-medium-tracking);
		}

		.oito2-virtual-list-list {
			flex: none;
			outline: none;
		}

		.oito2-virtual-list-grid-header {
			position: sticky;
			top: 0;
			z-index: 1;
			display: block;
			background: inherit;
		}

		.oito2-virtual-list-rows {
			position: relative;
			display: block;
			box-sizing: content-box;
			margin: 4px;
		}

		.oito2-virtual-list-row {
			position: absolute;
			inset-inline: 0;
			box-sizing: border-box;
			display: flex;
			padding-block: 1px;
		}

		.oito2-virtual-list[data-variable] .oito2-virtual-list-row {
			min-height: max(32px, calc(var(--oito2-target-min) + 2px));
		}

		.oito2-virtual-list-item {
			display: flex;
			flex: 1;
			align-items: center;
			gap: var(--oito2-space-sm);
			box-sizing: border-box;
			min-width: 0;
			padding: 2px var(--oito2-space-sm);
			border-radius: var(--oito2-radius-small);
			cursor: pointer;
			user-select: none;
			--oito2-icon-size: 16px;
		}

		.oito2-virtual-list[data-grid] .oito2-virtual-list-item {
			gap: 0;
			padding: 0;
		}

		.oito2-virtual-list-row:hover:not([data-selected], [data-disabled])
			.oito2-virtual-list-item {
			background: color-mix(in srgb, var(--oito2-color-on-surface) 6%, transparent);
		}

		.oito2-virtual-list-row[data-selected] .oito2-virtual-list-item {
			background: var(--oito2-color-selected-fill);
			color: var(--oito2-color-on-selected-fill);
		}

		.oito2-virtual-list-row[data-disabled] .oito2-virtual-list-item {
			color: color-mix(in srgb, var(--oito2-color-on-surface) 38%, transparent);
			cursor: default;
		}

		.oito2-virtual-list-list[data-keyboard]
			.oito2-virtual-list-row[data-active]
			.oito2-virtual-list-item {
			outline: 2px solid var(--oito2-color-primary-text);
			outline-offset: -2px;
		}

		.oito2-virtual-list-list[data-reordering] {
			cursor: grabbing;
		}

		.oito2-virtual-list-list[data-reordering] .oito2-virtual-list-item {
			cursor: grabbing;
		}

		.oito2-virtual-list-row[data-dragging] .oito2-virtual-list-item {
			opacity: 0.6;
		}

		/* The drop line, on the edge of the row where the dragged item would go. */
		.oito2-virtual-list-row[data-drop]::after {
			content: '';
			position: absolute;
			inset-inline: 0;
			height: 2px;
			border-radius: 1px;
			background: var(--oito2-color-primary-text);
			pointer-events: none;
		}

		.oito2-virtual-list-row[data-drop='before']::after {
			top: -1px;
		}

		.oito2-virtual-list-row[data-drop='after']::after {
			bottom: -1px;
		}

		.oito2-virtual-list-grip {
			display: inline-flex;
			flex: none;
			color: var(--oito2-color-on-surface-variant);
			cursor: grab;
			touch-action: none;
		}

		.oito2-virtual-list-grip[data-disabled] {
			cursor: default;
			opacity: 0.38;
		}

		.oito2-virtual-list-grip :global(svg) {
			width: 16px;
			height: 16px;
		}

		.oito2-virtual-list-content {
			flex: 1;
			min-width: 0;
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}

		.oito2-virtual-list[data-variable] .oito2-virtual-list-content {
			white-space: normal;
		}

		.oito2-virtual-list-check {
			display: inline-flex;
			flex: none;
			opacity: 0;
		}

		.oito2-virtual-list-check :global(svg) {
			width: 16px;
			height: 16px;
		}

		[data-selected] .oito2-virtual-list-check {
			opacity: 1;
		}

		.oito2-virtual-list-status {
			display: flex;
			flex: none;
			align-items: center;
			justify-content: center;
			gap: var(--oito2-space-sm);
			padding: var(--oito2-space-xs) var(--oito2-space-sm);
			color: var(--oito2-color-on-surface-variant);
		}

		.oito2-virtual-list-status[data-state='error'] {
			justify-content: flex-start;
		}

		.oito2-virtual-list-status[data-state='error'] .oito2-virtual-list-status-text {
			flex: 1;
		}

		.oito2-virtual-list-error-icon {
			display: inline-flex;
			color: var(--oito2-color-error);
		}

		.oito2-virtual-list-error-icon :global(svg) {
			width: 16px;
			height: 16px;
		}

		.oito2-virtual-list-empty {
			display: flex;
			flex: 1;
			align-items: center;
			justify-content: center;
			padding: var(--oito2-space-lg);
			color: var(--oito2-color-on-surface-variant);
		}
	}
</style>
