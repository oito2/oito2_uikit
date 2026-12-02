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

<!-- Test helper: a week schedule grid or a password field with a strength meter, one at a time. -->
<script lang="ts">
	import '../lib/styles/styles.css';
	import ThemeProvider from '../lib/theme/ThemeProvider.svelte';
	import LocaleProvider from '../lib/l10n/LocaleProvider.svelte';
	import WeekScheduleGrid from '../lib/components/schedule/WeekScheduleGrid.svelte';
	import PasswordField from '../lib/components/text/PasswordField.svelte';

	interface Props {
		show: 'grid' | 'password';
		locale?: string;
		/** The grid's schedule; the grid is uncontrolled when undefined. */
		schedule?: readonly string[];
		/** The schedule of an uncontrolled grid at first. */
		defaultSchedule?: readonly string[];
		slotsPerDay?: number;
		readonly?: boolean;
		/** The password. */
		password?: string;
		showStrength?: boolean;
		strengthUserInputs?: readonly string[];
		/** What the components report, in order. */
		log?: string[];
	}

	let {
		show,
		locale = 'en',
		schedule = $bindable(),
		defaultSchedule,
		slotsPerDay = 24,
		readonly = false,
		password = $bindable(''),
		showStrength = false,
		strengthUserInputs = [],
		log = []
	}: Props = $props();

	const values = [
		{ value: 'on', label: 'Unlimited', type: 'success' as const },
		{ value: 'limited', label: 'Limited', type: 'warning' as const },
		{ value: 'off', label: 'Paused', type: 'danger' as const }
	];
</script>

<ThemeProvider mode="light" highContrast={false} accent="blue">
	<LocaleProvider {locale}>
		<div data-testid="gallery">
			{#if show === 'grid'}
				<WeekScheduleGrid
					{values}
					bind:value={schedule}
					defaultValue={defaultSchedule}
					{slotsPerDay}
					{readonly}
					minCellWidth={8}
					use24Hour
					onValueChange={(next) => log.push(`value ${next.length}`)}
					onPaintValueChange={(next) => log.push(`brush ${next}`)}
				/>
			{:else}
				<PasswordField
					bind:value={password}
					{showStrength}
					{strengthUserInputs}
					aria-label="Password"
				/>
			{/if}
		</div>
	</LocaleProvider>
</ThemeProvider>
