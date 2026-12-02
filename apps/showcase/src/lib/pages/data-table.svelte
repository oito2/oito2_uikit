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
	import {
		ColumnWidth,
		DataTable,
		ListCollection,
		StatusPill,
		type SortDescriptor,
		type TableColumn
	} from '@oito2/ui';

	interface Package {
		id: string;
		name: string;
		version: string;
		downloads: number;
		license: string;
		deprecated: boolean;
	}

	const licenses = ['MIT', 'GPL-3.0', 'Apache-2.0', 'BSD-3-Clause'];
	const all: Package[] = Array.from({ length: 5_000 }, (_, i) => ({
		id: `pkg-${i + 1}`,
		name: `package-${String(i + 1).padStart(4, '0')}`,
		version: `${1 + (i % 7)}.${i % 13}.${i % 5}`,
		downloads: (i * 7919) % 100_000,
		license: licenses[i % licenses.length] ?? 'MIT',
		deprecated: i % 17 === 0
	}));

	let sort = $state<SortDescriptor | null>({ column: 'downloads', direction: 'descending' });
	let hiddenColumns = $state(new Set<string>(['status']));
	let columnOrder = $state<string[] | null>(null);
	let resized = $state('none');
	let activated = $state('none');

	/** Returns the packages in the order of `sort`. */
	function sorted(sort: SortDescriptor | null): Package[] {
		if (!sort) return all;
		const key = sort.column as keyof Package;
		const sign = sort.direction === 'ascending' ? 1 : -1;
		return [...all].sort((a, b) => (a[key] < b[key] ? -sign : a[key] > b[key] ? sign : 0));
	}

	let rows = $derived(
		new ListCollection(sorted(sort), {
			getValue: (pkg) => pkg.id,
			getLabel: (pkg) => pkg.name
		})
	);
	const numbers = new Intl.NumberFormat('en');
</script>

{#snippet status(pkg: Package)}
	{#if pkg.deprecated}<StatusPill type="warning" label="Deprecated" />{/if}
{/snippet}

<main class="showcase-page">
	<p>
		<code>DataTable</code> shows the items of a <code>ListCollection</code> in columns, built on
		<code>VirtualList</code>: only the rows in view are rendered, with a header that stays at
		the top. Columns are fixed or share the free width, resizable and sortable; the table asks
		for the next sort and the app sorts. Columns wider than the table scroll sideways.
	</p>

	<section aria-labelledby="data-table-packages">
		<h2 id="data-table-packages">Five thousand packages</h2>
		<p>
			Click a header to sort: ascending, descending, then unsorted. Drag the handle at the end
			of the Name header, or focus it and use the arrows, to resize the column. A secondary
			click on the header (or Shift+F10 on a focused header) opens the column menu: show the
			hidden Status column, move columns or reset them. Drag a header to move its column, or
			use Alt with Left or Right. The Name column is pinned and stays while the others scroll
			sideways.
		</p>
		<p class="note" role="status">
			Sort: {sort ? `${sort.column}, ${sort.direction}` : 'none'} · resized: {resized} · activated:
			{activated}
		</p>
		<DataTable
			collection={rows}
			columns={[
				{
					id: 'name',
					label: 'Name',
					sortable: true,
					resizable: true,
					width: ColumnWidth.flex(2, { min: 140 })
				},
				{
					id: 'version',
					label: 'Version',
					width: ColumnWidth.fixed(90),
					text: (pkg) => pkg.version
				},
				{
					id: 'downloads',
					label: 'Downloads',
					width: ColumnWidth.fixed(120),
					align: 'end',
					sortable: true,
					text: (pkg) => numbers.format(pkg.downloads)
				},
				{ id: 'license', label: 'License', sortable: true, text: (pkg) => pkg.license },
				{ id: 'status', label: 'Status', width: ColumnWidth.fixed(130), cell: status }
			] satisfies TableColumn<Package>[]}
			{sort}
			onSortChange={(next) => (sort = next)}
			{hiddenColumns}
			onHiddenColumnsChange={(next) => (hiddenColumns = next)}
			{columnOrder}
			onColumnsReorder={(next) => (columnOrder = next)}
			onResetColumns={() => {
				hiddenColumns = new Set(['status']);
				columnOrder = null;
			}}
			pinnedColumns={1}
			onColumnResize={(id, width) => (resized = `${id}, ${Math.round(width)} px`)}
			onActivate={(pkg) => (activated = pkg.name)}
			aria-label="Packages"
			class="data-table-panel"
		/>
	</section>
</main>

<style>
	:global(.data-table-panel) {
		height: 360px;
		border: 1px solid var(--oito2-color-outline-variant);
		border-radius: var(--oito2-radius-large);
		--oito2-data-table-header-background: var(--oito2-color-surface-container-lowest);
		background: var(--oito2-color-surface-container-lowest);
	}
</style>
