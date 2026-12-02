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
  A week of time slots, one row per day, each holding one of `values`, such as when a sync
  runs at full speed, limited or paused.

  The schedule is a flat array of `7 × slotsPerDay` values, day after day: the value of
  `day` (Monday 0 to Sunday 6) at `slot` is at `scheduleIndexOf(day, slot, slotsPerDay)`.
  The rows start at the first day of the week of the locale.

  The legend below the grid picks the value painted (the brush). A click paints a cell and
  a drag paints the rectangle from the first cell to the current one, previewed while
  dragging. The grid takes the focus as a whole: the arrows move the active cell, Home and
  End to the start and end of the day, Shift with them extends a rectangular selection,
  Space or Enter paints the selection or the active cell, Escape clears the selection, and
  the digits 1 to 9 pick a value of the legend. A `readonly` grid only shows the schedule.

  Cells shrink with the width down to `minCellWidth`; below that the grid scrolls sideways.
  Hour labels skip slots when they don't fit. Assistive technologies read each cell as its
  day, time range and value, such as "Monday 14:00–15:00, Limited". Bind `value`, or set
  `defaultValue` and listen to `onValueChange`; likewise `paintValue`, `defaultPaintValue`
  and `onPaintValueChange`.
-->
<script lang="ts" module>
	import type { InfoType } from '../info/info-type.js';

	/** A value a `WeekScheduleGrid` can paint, with its legend `label` and its color. */
	export interface ScheduleValue<T> {
		/** The value the schedule holds. */
		readonly value: T;
		/** The name shown in the legend and read for each cell, such as "Limited". */
		readonly label: string;
		/** The cell and legend color, any CSS color; defaults to the color of `type`. */
		readonly color?: string;
		/** The semantic tone used when `color` is not set; defaults to a color of the scheme. */
		readonly type?: InfoType;
	}
</script>

<script lang="ts" generics="T">
	import { tick, untrack } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { Controllable } from '../../internal/controllable.svelte.js';
	import { directionOf } from '../../internal/keyboard.js';
	import { useLocale } from '../../l10n/locale.js';
	import { firstDayOfWeek, weekdayNames } from '../calendar/calendar-math.js';
	import { formatTime, uses12HourClock } from '../entries/date-time.js';
	import { scheduleDayOfRow, scheduleIndexOf } from './week-schedule.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'defaultValue'> {
		/** The values cells can hold, in legend order. */
		values: readonly ScheduleValue<T>[];
		/** The value of every cell, `7 × slotsPerDay` values from Monday's first slot to Sunday's last. */
		value?: readonly T[];
		/** The schedule of an uncontrolled grid at first. Defaults to empty cells. */
		defaultValue?: readonly T[];
		/** Called with the new schedule after painting. */
		onValueChange?: (value: readonly T[]) => void;
		/** The value painted. */
		paintValue?: T;
		/** The value an uncontrolled grid paints at first. Defaults to the first of `values`. */
		defaultPaintValue?: T;
		/** Called when the legend or a digit key picks another value to paint. */
		onPaintValueChange?: (value: T) => void;
		/**
		 * The number of slots in a day. Defaults to 24. When it changes, the active cell moves
		 * to the last slot of the new day if it is beyond it, and the selection is dropped.
		 */
		slotsPerDay?: number;
		/**
		 * Returns the header text of `slot`, or `null` for none; defaults to the start time of
		 * the slots that start on the hour, such as "14" or "2 PM".
		 */
		slotLabel?: (slot: number) => string | null | undefined;
		/** Whether times use a 24-hour clock. Defaults to the locale's clock. */
		use24Hour?: boolean;
		/** The narrowest cell, in pixels, before the grid scrolls sideways. Defaults to 16. */
		minCellWidth?: number;
		/** The height of a day row, in pixels. Defaults to 28. */
		cellHeight?: number;
		/** Whether the legend shows below the grid. Defaults to true. */
		showLegend?: boolean;
		/** Whether the grid only shows the schedule and can't be painted. */
		readonly?: boolean;
		/** Whether the grid takes the focus when shown. */
		autofocus?: boolean;
		/** The accessibility label of the grid. Defaults to the localized "Weekly schedule". */
		'aria-label'?: string;
		/** The root element. */
		ref?: HTMLDivElement | null;
	}

	let {
		values,
		value = $bindable(),
		defaultValue = [],
		onValueChange,
		paintValue = $bindable(),
		defaultPaintValue,
		onPaintValueChange,
		slotsPerDay = 24,
		slotLabel,
		use24Hour,
		minCellWidth = 16,
		cellHeight = 28,
		showLegend = true,
		readonly = false,
		autofocus = false,
		'aria-label': ariaLabel,
		ref = $bindable(null),
		class: className,
		...rest
	}: Props = $props();

	const schedule = new Controllable<readonly T[]>({
		value: () => value,
		defaultValue: () => defaultValue,
		onChange: (next) => {
			value = next;
			onValueChange?.(next);
		}
	});
	const ownBrush = new Controllable<T | undefined>({
		value: () => paintValue,
		defaultValue: () => defaultPaintValue,
		onChange: (next) => {
			paintValue = next;
			if (next !== undefined) onPaintValueChange?.(next);
		}
	});

	/** A cell, as a row on screen and a slot. */
	interface Cell {
		row: number;
		slot: number;
	}

	/** The rows and slots from one corner of a rectangle to the other. */
	interface Rect {
		top: number;
		bottom: number;
		start: number;
		end: number;
	}

	const id = $props.id();
	const locale = useLocale();
	let strings = $derived(locale.strings);
	let intl = $derived(locale.locale.replace('_', '-'));
	let weekStart = $derived(firstDayOfWeek(locale.locale));
	let twentyFour = $derived(use24Hour ?? !uses12HourClock(locale.locale));
	let slots = $derived(Math.max(1, Math.floor(slotsPerDay)));

	let grid = $state<HTMLDivElement | null>(null);
	let header = $state<HTMLDivElement | null>(null);
	let headerWidth = $state(0);
	let focused = $state(false);
	let keyboard = $state(false);
	let active = $state<Cell>({ row: 0, slot: 0 });
	let anchor = $state<Cell | null>(null);
	let dragStart = $state<Cell | null>(null);
	let dragEnd = $state<Cell | null>(null);

	// A new slot count keeps the active cell inside the day and drops the selection and the
	// drag, whose slots belong to the old day.
	let lastSlots = untrack(() => slots);
	$effect.pre(() => {
		const next = slots;
		if (next === lastSlots) return;
		lastSlots = next;
		untrack(() => {
			active = { row: active.row, slot: Math.min(active.slot, next - 1) };
			anchor = null;
			dragStart = null;
			dragEnd = null;
		});
	});

	let brush = $derived(ownBrush.current ?? values[0]?.value);

	/** The legend entry and its index of each value. */
	let byValue = $derived(
		new Map(values.map((entry, index) => [entry.value, { entry, index }] as const))
	);

	/** The day, Monday 0, of each row. */
	let days = $derived(Array.from({ length: 7 }, (_, row) => scheduleDayOfRow(row, weekStart)));
	let longNames = $derived(weekdayNames(intl, weekStart, 'long'));
	let shortNames = $derived.by(() => {
		const format = new Intl.DateTimeFormat(intl, { weekday: 'short' });
		// 2024-01-01 was a Monday.
		return days.map((day) => format.format(new Date(2024, 0, 1 + day)));
	});

	/** Returns the minute of the day `slot` starts at. */
	function minuteOf(slot: number): number {
		return Math.round((slot * 1440) / slots);
	}

	/** The time at every slot boundary, from the start of the first slot to the end of the last. */
	let times = $derived(
		Array.from({ length: slots + 1 }, (_, slot) => {
			const minute = minuteOf(slot);
			return formatTime(
				{ hour: Math.floor(minute / 60) % 24, minute: minute % 60 },
				{ use24Hour: twentyFour, am: strings.am, pm: strings.pm }
			);
		})
	);

	/** The header text of every slot, `null` where there is none. */
	let labels = $derived(
		Array.from({ length: slots }, (_, slot) => {
			if (slotLabel) return slotLabel(slot) ?? null;
			if (minuteOf(slot) % 60 !== 0) return null;
			return (times[slot] ?? '').replace(/[:.]00/, '');
		})
	);

	/** The width of the widest header label in the header's font. */
	let labelWidth = $derived.by(() => {
		if (!header) return 0;
		const context = document.createElement('canvas').getContext('2d');
		if (!context) return 0;
		const style = getComputedStyle(header);
		context.font = style.font || `${style.fontSize} ${style.fontFamily}`;
		return labels.reduce(
			(widest, label) =>
				label ? Math.max(widest, context.measureText(label).width) : widest,
			0
		);
	});

	/**
	 * How many slots apart header labels show so that each fits in the slots up to the next
	 * one: the smallest divisor of the slot count that fits the widest label and, for the
	 * default labels, lands on whole hours.
	 */
	let labelStep = $derived.by(() => {
		const cellWidth = headerWidth / slots;
		if (cellWidth <= 0) return slots;
		for (let step = 1; step <= slots; step++) {
			if (slots % step !== 0) continue;
			if (step * cellWidth < labelWidth + 6) continue;
			if (!slotLabel && step < slots && labels[step] === null) continue;
			return step;
		}
		return slots;
	});

	/** Returns the rectangle between `a` and `b`. */
	function rectOf(a: Cell, b: Cell): Rect {
		return {
			top: Math.min(a.row, b.row),
			bottom: Math.max(a.row, b.row),
			start: Math.min(a.slot, b.slot),
			end: Math.max(a.slot, b.slot)
		};
	}

	function contains(rect: Rect | null, row: number, slot: number): boolean {
		return (
			rect !== null &&
			row >= rect.top &&
			row <= rect.bottom &&
			slot >= rect.start &&
			slot <= rect.end
		);
	}

	/** The keyboard selection, shown while the grid has focus. */
	let selection = $derived(anchor && focused ? rectOf(anchor, active) : null);
	/** The rectangle a drag would paint, while dragging. */
	let preview = $derived(dragStart && dragEnd ? rectOf(dragStart, dragEnd) : null);

	/** Sets every cell of `rect` to the brush and reports the new schedule when it differs. */
	function paint(rect: Rect) {
		if (readonly || brush === undefined) return;
		const current = schedule.current;
		const next = Array.from({ length: 7 * slots }, (_, index) => current[index]) as T[];
		let changed = false;
		for (let row = rect.top; row <= rect.bottom; row++) {
			const day = days[row] ?? 0;
			for (let slot = rect.start; slot <= rect.end; slot++) {
				const index = scheduleIndexOf(day, slot, slots);
				if (!Object.is(next[index], brush)) {
					next[index] = brush;
					changed = true;
				}
			}
		}
		if (changed) schedule.current = next;
	}

	/** Picks `next` as the brush. */
	function pickBrush(next: T) {
		ownBrush.current = next;
	}

	/** Returns the id of the cell at `row` and `slot`. */
	function cellId(row: number, slot: number): string {
		return `${id}-cell-${row}-${slot}`;
	}

	/** Makes `cell` active, kept inside the grid, clearing the selection unless `extend`. */
	async function moveTo(cell: Cell, extend: boolean) {
		if (extend) anchor ??= active;
		else anchor = null;
		active = {
			row: Math.min(6, Math.max(0, cell.row)),
			slot: Math.min(slots - 1, Math.max(0, cell.slot))
		};
		await tick();
		document
			.getElementById(cellId(active.row, active.slot))
			?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
		const rtl = grid ? directionOf(grid) === 'rtl' : false;
		const { row, slot } = active;
		const extend = event.shiftKey;
		switch (event.key) {
			case 'ArrowLeft':
				void moveTo({ row, slot: slot + (rtl ? 1 : -1) }, extend);
				break;
			case 'ArrowRight':
				void moveTo({ row, slot: slot + (rtl ? -1 : 1) }, extend);
				break;
			case 'ArrowUp':
				void moveTo({ row: row - 1, slot }, extend);
				break;
			case 'ArrowDown':
				void moveTo({ row: row + 1, slot }, extend);
				break;
			case 'Home':
				void moveTo({ row, slot: 0 }, extend);
				break;
			case 'End':
				void moveTo({ row, slot: slots - 1 }, extend);
				break;
			case 'Escape':
				if (!anchor) return;
				anchor = null;
				break;
			case 'Enter':
			case ' ':
				if (readonly) return;
				paint(selection ?? rectOf(active, active));
				break;
			default: {
				const digit = /^[1-9]$/.test(event.key) ? Number(event.key) : 0;
				const picked = values[digit - 1];
				if (readonly || !picked) return;
				pickBrush(picked.value);
			}
		}
		event.preventDefault();
		keyboard = true;
	}

	/** Returns the cell under the point at `x` and `y` in the viewport, kept inside the grid. */
	function cellAt(x: number, y: number): Cell {
		const rows = [...(grid?.querySelectorAll<HTMLElement>('[data-cells]') ?? [])];
		const first = rows[0]?.getBoundingClientRect();
		if (!first) return active;
		const width = first.width / slots;
		let slot = Math.min(slots - 1, Math.max(0, Math.floor((x - first.left) / width)));
		if (grid && directionOf(grid) === 'rtl') slot = slots - 1 - slot;
		let row = rows.findIndex((each) => y < each.getBoundingClientRect().bottom);
		if (row < 0) row = rows.length - 1;
		return { row, slot };
	}

	function onpointerdown(event: PointerEvent) {
		if (event.button !== 0 || !(event.target as Element).closest('[data-cells]')) return;
		event.preventDefault();
		grid?.focus({ preventScroll: true });
		keyboard = false;
		if (readonly) return;
		try {
			grid?.setPointerCapture(event.pointerId);
		} catch {
			// A pointer the browser doesn't track can't be captured; the drag still works over the grid.
		}
		const cell = cellAt(event.clientX, event.clientY);
		anchor = null;
		dragStart = cell;
		dragEnd = cell;
	}

	function onpointermove(event: PointerEvent) {
		if (!dragStart) return;
		const cell = cellAt(event.clientX, event.clientY);
		if (cell.row !== dragEnd?.row || cell.slot !== dragEnd.slot) dragEnd = cell;
	}

	function onpointerup(event: PointerEvent) {
		if (!dragStart) return;
		const end = cellAt(event.clientX, event.clientY);
		const rect = rectOf(dragStart, end);
		dragStart = null;
		dragEnd = null;
		active = end;
		paint(rect);
	}

	function cancelDrag() {
		dragStart = null;
		dragEnd = null;
	}

	/** The base color of each tone of a value. */
	const toneColors: Record<InfoType, string> = {
		information: 'var(--oito2-color-info)',
		success: 'var(--oito2-color-success)',
		warning: 'var(--oito2-color-warning)',
		danger: 'var(--oito2-color-error-text)',
		important: 'var(--oito2-color-primary-text)'
	};

	/** The colors of the scheme given in turn to values without a color or a tone. */
	const schemeColors = [
		'var(--oito2-color-primary)',
		'var(--oito2-color-tertiary)',
		'var(--oito2-color-secondary)',
		'var(--oito2-color-error)'
	];

	/** Returns the color of `entry` over the surface; an empty cell when there is none. */
	function colorOf(entry: ScheduleValue<T> | undefined, index: number): string {
		if (!entry) return 'var(--oito2-color-surface-container-highest)';
		const base =
			entry.color ??
			(entry.type ? toneColors[entry.type] : schemeColors[index % schemeColors.length]);
		return `color-mix(in srgb, ${base} 75%, var(--oito2-color-surface))`;
	}

	$effect(() => {
		if (autofocus) untrack(() => grid?.focus());
	});
</script>

<div bind:this={ref} class={['oito2-week-schedule-grid', className]} {...rest}>
	<div class="scroller">
		<div
			bind:this={grid}
			role="grid"
			tabindex="0"
			class="grid"
			aria-label={ariaLabel ?? strings.weekSchedule}
			aria-readonly={readonly || undefined}
			aria-activedescendant={focused ? cellId(active.row, active.slot) : undefined}
			data-keyboard={keyboard ? '' : undefined}
			data-readonly={readonly ? '' : undefined}
			style:--oito2-schedule-slots={slots}
			style:--oito2-schedule-min-cell="{minCellWidth}px"
			style:--oito2-schedule-cell-height="{cellHeight}px"
			{onkeydown}
			onfocus={(event) => {
				focused = true;
				keyboard = (event.currentTarget as HTMLElement).matches(':focus-visible');
			}}
			onblur={() => {
				focused = false;
				cancelDrag();
			}}
			{onpointerdown}
			{onpointermove}
			{onpointerup}
			onpointercancel={cancelDrag}
		>
			<div
				class="header"
				aria-hidden="true"
				bind:this={header}
				bind:clientWidth={headerWidth}
			>
				{#each labels as label, slot (slot)}
					{#if label !== null && slot % labelStep === 0}
						<span class="label" style:--oito2-schedule-slot={slot}>{label}</span>
					{/if}
				{/each}
			</div>
			{#each days as day, row (row)}
				<div role="row" class="row">
					<span role="rowheader" class="day" aria-label={longNames[row]}
						>{shortNames[row]}</span
					>
					<div class="cells" data-cells>
						{#each { length: slots }, slot (slot)}
							{@const held = byValue.get(
								schedule.current[scheduleIndexOf(day, slot, slots)] as T
							)}
							{@const previewed = contains(preview, row, slot)}
							{@const shown =
								previewed && brush !== undefined ? byValue.get(brush) : held}
							{@const selected = contains(selection, row, slot)}
							<div
								id={cellId(row, slot)}
								role="gridcell"
								class="cell"
								aria-label={strings.scheduleSlot(
									longNames[row] ?? '',
									times[slot] ?? '',
									times[slot + 1] ?? '',
									held?.entry.label ?? ''
								)}
								aria-selected={selected || undefined}
								data-active={active.row === row && active.slot === slot
									? ''
									: undefined}
								data-marked={selected || previewed ? '' : undefined}
							>
								<span
									class="swatch"
									style:background={colorOf(shown?.entry, shown?.index ?? 0)}
								></span>
							</div>
						{/each}
					</div>
				</div>
			{/each}
		</div>
	</div>
	{#if showLegend}
		<div class="legend">
			{#each values as entry, index (index)}
				{#if readonly}
					<span class="legend-item">
						<span class="legend-swatch" style:background={colorOf(entry, index)}></span>
						{entry.label}
					</span>
				{:else}
					<button
						type="button"
						class="legend-item"
						data-oito2-touch-target
						aria-pressed={Object.is(entry.value, brush)}
						onclick={() => pickBrush(entry.value)}
					>
						<span class="legend-swatch" style:background={colorOf(entry, index)}></span>
						{entry.label}
					</button>
				{/if}
			{/each}
		</div>
	{/if}
</div>

<style>
	@layer oito2 {
		.oito2-week-schedule-grid {
			display: flex;
			flex-direction: column;
			gap: var(--oito2-space-sm);
			min-width: 0;
			color: var(--oito2-color-on-surface);
		}

		.scroller {
			overflow-x: auto;
		}

		.grid {
			display: grid;
			grid-template-columns:
				max-content
				minmax(calc(var(--oito2-schedule-slots) * var(--oito2-schedule-min-cell)), 1fr);
			border-radius: var(--oito2-radius-small);
			outline: none;
		}

		.header {
			position: relative;
			grid-column: 2;
			height: 1.6em;
			color: var(--oito2-color-on-surface-variant);
			font: var(--oito2-type-label-small);
			letter-spacing: var(--oito2-type-label-small-tracking);
		}

		.label {
			position: absolute;
			inset-block-start: 0;
			inset-inline-start: calc(
				var(--oito2-schedule-slot) * 100% / var(--oito2-schedule-slots)
			);
			white-space: nowrap;
		}

		.row {
			display: grid;
			grid-column: 1 / -1;
			grid-template-columns: subgrid;
		}

		.day {
			align-self: center;
			padding-inline-end: var(--oito2-space-md);
			color: var(--oito2-color-on-surface-variant);
			font: var(--oito2-type-label-medium);
			letter-spacing: var(--oito2-type-label-medium-tracking);
			white-space: nowrap;
		}

		.cells {
			display: grid;
			grid-template-columns: repeat(var(--oito2-schedule-slots), minmax(0, 1fr));
			touch-action: none;
			user-select: none;
		}

		.grid:not([data-readonly]) .cells {
			cursor: pointer;
		}

		.cell {
			display: flex;
			height: var(--oito2-schedule-cell-height);
			padding: 1px;
		}

		.swatch {
			flex: 1;
			border-radius: 3px;
		}

		.cell[data-marked] .swatch {
			box-shadow: inset 0 0 0 1.5px var(--oito2-color-on-surface);
		}

		.grid[data-keyboard]:focus .cell[data-active] .swatch {
			box-shadow: inset 0 0 0 var(--oito2-size-focus-border-width)
				var(--oito2-color-primary-text);
		}

		.legend {
			display: flex;
			flex-wrap: wrap;
			gap: var(--oito2-space-xs) var(--oito2-space-sm);
		}

		.legend-item {
			display: inline-flex;
			align-items: center;
			gap: 6px;
			padding: var(--oito2-space-xs) var(--oito2-space-sm);
			border: 1px solid transparent;
			border-radius: 999px;
			background: none;
			color: var(--oito2-color-on-surface);
			font: var(--oito2-type-label-medium);
			letter-spacing: var(--oito2-type-label-medium-tracking);
		}

		button.legend-item {
			min-height: var(--oito2-control-height);
			border-color: var(--oito2-color-outline-variant);
			cursor: pointer;
		}

		button.legend-item:hover {
			background: color-mix(in srgb, var(--oito2-color-on-surface) 8%, transparent);
		}

		button.legend-item[aria-pressed='true'] {
			border-color: var(--oito2-color-primary-text);
			box-shadow: inset 0 0 0 1px var(--oito2-color-primary-text);
		}

		.legend-swatch {
			width: 14px;
			height: 14px;
			border-radius: 3px;
		}
	}
</style>
