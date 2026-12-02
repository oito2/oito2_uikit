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

<!-- Test helper: the virtual list and the data table in a theme, at a fixed size. -->
<script lang="ts">
	import '../lib/styles/styles.css';
	import type { ComponentProps } from 'svelte';
	import ThemeProvider from '../lib/theme/ThemeProvider.svelte';
	import DataTable from '../lib/components/data-table/DataTable.svelte';
	import VirtualList from '../lib/components/virtual-list/VirtualList.svelte';

	type ListProps = ComponentProps<typeof VirtualList<unknown>>;
	type TableProps = ComponentProps<typeof DataTable<unknown>>;

	interface Props {
		/** The props of a virtual list; the tests build items of any type. */
		list?: Record<string, unknown>;
		/** The props of a data table, shown instead of the list. */
		table?: Record<string, unknown>;
		height?: number;
		mode?: 'light' | 'dark';
		highContrast?: boolean;
	}

	let { list, table, height = 240, mode = 'light', highContrast = false }: Props = $props();
</script>

<ThemeProvider {mode} {highContrast} accent="blue" data-testid="gallery">
	<main class="stage">
		{#if table}
			<DataTable {...table as unknown as TableProps} style="height: {height}px" />
		{:else}
			<VirtualList {...list as unknown as ListProps} style="height: {height}px" />
		{/if}
	</main>
</ThemeProvider>

<style>
	.stage {
		display: grid;
		width: 360px;
		padding: 16px;
		background: var(--oito2-color-background);
	}
</style>
