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

<script lang="ts">
	import { WeekScheduleGrid, scheduleIndexOf, type ScheduleValue } from '@oito2/ui';

	type Bandwidth = 'unlimited' | 'limited' | 'paused';

	const bandwidth: ScheduleValue<Bandwidth>[] = [
		{ value: 'unlimited', label: 'Unlimited', type: 'success' },
		{ value: 'limited', label: 'Limited', type: 'warning' },
		{ value: 'paused', label: 'Paused', type: 'danger' }
	];

	// Monday is day 0; working hours are limited.
	let schedule = $state<readonly Bandwidth[]>(
		Array.from({ length: 7 * 24 }, (_, index) => {
			const day = Math.floor(index / 24);
			const hour = index % 24;
			return day < 5 && hour >= 9 && hour < 18 ? 'limited' : 'unlimited';
		})
	);
	let brush = $state<Bandwidth>('unlimited');
	let halfHours = $state<readonly Bandwidth[]>(Array(7 * 48).fill('unlimited'));

	let limitedHours = $derived(schedule.filter((value) => value === 'limited').length);
</script>

<main class="showcase-page">
	<p>
		<code>WeekScheduleGrid</code> shows a week of time slots, one row per day, painted with values
		the app defines, such as when a sync runs at full speed, limited or paused.
	</p>

	<section aria-labelledby="week-schedule-grid-basic">
		<h2 id="week-schedule-grid-basic">Bandwidth schedule</h2>
		<p>
			Give the grid its <code>values</code>, each with the app value, a legend
			<code>label</code> and a <code>color</code> or a semantic <code>type</code>, and bind
			<code>value</code>, a flat array of <code>7 × slotsPerDay</code> values from Monday (day
			0) to Sunday; <code>scheduleIndexOf(day, slot)</code> finds a cell. Rows start at the first
			day of the week of the locale. The legend picks the value to paint; a click paints a cell
			and a drag paints a rectangle.
		</p>
		<WeekScheduleGrid values={bandwidth} bind:value={schedule} bind:paintValue={brush} />
		<p class="note">
			Painting: {brush} · Limited hours: {limitedHours} · Monday 9:00: {schedule[
				scheduleIndexOf(0, 9)
			]}
		</p>
	</section>

	<section aria-labelledby="week-schedule-grid-half-hours">
		<h2 id="week-schedule-grid-half-hours">Half-hour slots</h2>
		<p>
			<code>slotsPerDay</code> divides the day into other slots, 48 half hours here. Cells
			shrink with the width down to <code>minCellWidth</code>, 16 pixels by default, and then
			the grid scrolls sideways; hour labels skip slots when they don't fit.
			<code>defaultPaintValue</code> starts this one painting pauses.
		</p>
		<WeekScheduleGrid
			values={bandwidth}
			bind:value={halfHours}
			slotsPerDay={48}
			defaultPaintValue="paused"
			aria-label="Half-hour schedule"
		/>
	</section>

	<section aria-labelledby="week-schedule-grid-readonly">
		<h2 id="week-schedule-grid-readonly">Read-only</h2>
		<p>
			A <code>readonly</code> grid only shows the schedule and its legend; it still takes the focus
			so the cells can be read with the arrows.
		</p>
		<WeekScheduleGrid
			values={bandwidth}
			value={schedule}
			readonly
			cellHeight={20}
			aria-label="Current schedule"
		/>
	</section>

	<section aria-labelledby="week-schedule-grid-keyboard">
		<h2 id="week-schedule-grid-keyboard">Keyboard</h2>
		<p>
			The grid is one Tab stop. The arrows move the active cell, Home and End go to the start
			and end of the day, Shift with them extends a rectangular selection, Space or Enter
			paints the selection or the active cell, Escape clears the selection, and 1 to 9 pick a
			value of the legend. Each cell reads its day, time range and value, so colors are never
			the only cue.
		</p>
	</section>
</main>
