// Copyright (C) 2026  OITO2
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

import { el } from '@oito2/ui-test-utils';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import N5Harness from '../../tests/N5Harness.svelte';
import N5TreeHarness from '../../tests/N5TreeHarness.svelte';
import { ListCollection } from '../collections/list-collection.js';
import { TreeCollection, type TreeNode } from '../collections/tree-collection.js';
import { ColumnWidth, type TableColumn } from './table/table-column.js';
import { TreeController } from './tree/tree-controller.svelte.js';

interface City {
	id: string;
	name: string;
	state: string;
	people: number;
}

const cities = new ListCollection<City>(
	[
		{ id: 'rec', name: 'Recife', state: 'PE', people: 1_500_000 },
		{ id: 'nat', name: 'Natal', state: 'RN', people: 900_000 }
	],
	{ getValue: (city) => city.id, getLabel: (city) => city.name }
);

const columns: TableColumn<City>[] = [
	{ id: 'name', label: 'Name', hideable: false },
	{ id: 'state', label: 'State', text: (city) => city.state },
	{ id: 'people', label: 'People', text: (city) => String(city.people) }
];

const headers = () =>
	[...document.querySelectorAll('[role="columnheader"]')].map((cell) => cell.textContent?.trim());
const announced = () =>
	[...document.querySelectorAll('[aria-live]')].map((region) => region.textContent).join(' ');

/** Renders a table whose column choices the props keep, as an app does. */
function table(extra: Record<string, unknown> = {}) {
	const props = $state({
		table: {
			collection: cities,
			columns,
			'aria-label': 'Cities',
			hiddenColumns: new Set<string>(),
			columnOrder: null as string[] | null,
			onHiddenColumnsChange: (hidden: Set<string>) => (props.table.hiddenColumns = hidden),
			onColumnsReorder: (order: string[]) => (props.table.columnOrder = order),
			onResetColumns: () => {
				props.table.hiddenColumns = new Set();
				props.table.columnOrder = null;
			},
			...extra
		}
	});
	render(N5Harness, props);
	return props;
}

/** Opens the header menu from the header of `name`. */
async function openMenu(name: string) {
	const header = el(page.getByRole('columnheader', { name }));
	header.dispatchEvent(
		new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 20, clientY: 20 })
	);
	await expect.element(page.getByRole('menu')).toBeVisible();
}

describe('DataTable columns', () => {
	it('shows and hides columns from the header menu, keeping one and the unhideable', async () => {
		const props = table();
		await openMenu('State');
		await expect
			.element(page.getByRole('menuitemcheckbox', { name: 'Name' }))
			.toHaveAttribute('aria-disabled', 'true');
		await page.getByRole('menuitemcheckbox', { name: 'State' }).click();
		await expect.poll(headers).toEqual(['Name', 'People']);
		expect([...props.table.hiddenColumns]).toEqual(['state']);
		await page.getByRole('menuitemcheckbox', { name: 'People' }).click();
		await expect.poll(headers).toEqual(['Name']);
		await page.getByRole('menuitemcheckbox', { name: 'State' }).click();
		await expect.poll(headers).toEqual(['Name', 'State']);
	});

	it('moves columns with Alt and the arrows, the menu and a header drag, and resets them', async () => {
		const props = table();
		el(page.getByRole('columnheader', { name: 'State' })).focus();
		await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
		await expect.poll(headers).toEqual(['Name', 'People', 'State']);
		await expect.poll(announced).toContain('Moved column State to position 3 of 3');
		await openMenu('People');
		await page.getByRole('menuitem', { name: 'Move column left' }).click();
		await expect.poll(headers).toEqual(['People', 'Name', 'State']);
		const state = el(page.getByRole('columnheader', { name: 'State' }));
		const people = el(page.getByRole('columnheader', { name: 'People' }));
		await userEvent.dragAndDrop(page.elementLocator(state), page.elementLocator(people));
		await expect.poll(headers).toEqual(['State', 'People', 'Name']);
		await openMenu('Name');
		await page.getByRole('menuitem', { name: 'Reset columns' }).click();
		await expect.poll(headers).toEqual(['Name', 'State', 'People']);
		expect(props.table.columnOrder).toBeNull();
	});

	it('keeps the pinned columns in place while the others scroll sideways', async () => {
		table({
			columns: columns.map((column) => ({ ...column, width: ColumnWidth.fixed(260) })),
			pinnedColumns: 1
		});
		const frame = el(page.getByRole('grid')).parentElement as HTMLElement;
		const name = el(page.getByRole('row', { name: /Recife/ })).querySelector(
			'[role="gridcell"]'
		) as HTMLElement;
		const left = name.getBoundingClientRect().left;
		frame.scrollLeft = 200;
		await expect.poll(() => frame.scrollLeft).toBe(200);
		expect(name.getBoundingClientRect().left).toBeCloseTo(left, 0);
		const header = el(page.getByRole('columnheader', { name: 'Name' }));
		expect(header.getBoundingClientRect().left).toBeCloseTo(left, 0);
		await expect.poll(() => name.hasAttribute('data-pinned-last')).toBe(true);
		// A pinned column moves only among the pinned ones.
		el(page.getByRole('columnheader', { name: 'State' })).focus();
		await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
		expect(headers()).toEqual(['Name', 'State', 'People']);
	});
});

describe('TreeView columns', () => {
	it('never hides nor moves the first column', async () => {
		const props = $state({
			tree: {
				collection: new TreeCollection([{ value: 'a', children: [{ value: 'a1' }] }]),
				controller: new TreeController({ expanded: ['a'] }),
				columns: [
					{ id: 'name', label: 'Name' },
					{ id: 'size', label: 'Size', text: () => '1 KB' },
					{
						id: 'kind',
						label: 'Kind',
						text: (node: TreeNode) => (node.children ? 'Folder' : 'File')
					}
				],
				'aria-label': 'Files',
				hiddenColumns: new Set<string>(),
				columnOrder: null as string[] | null,
				onHiddenColumnsChange: (hidden: Set<string>) => (props.tree.hiddenColumns = hidden),
				onColumnsReorder: (order: string[]) => (props.tree.columnOrder = order)
			}
		});
		render(N5TreeHarness, props);
		await openMenu('Kind');
		await expect
			.element(page.getByRole('menuitemcheckbox', { name: 'Name' }))
			.toHaveAttribute('aria-disabled', 'true');
		await page.getByRole('menuitem', { name: 'Move column left' }).click();
		await expect.poll(headers).toEqual(['Name', 'Kind', 'Size']);
		await openMenu('Kind');
		await expect
			.element(page.getByRole('menuitem', { name: 'Move column left' }))
			.toHaveAttribute('aria-disabled', 'true');
		await page.getByRole('menuitemcheckbox', { name: 'Size' }).click();
		await expect.poll(headers).toEqual(['Name', 'Kind']);
		const row = el(page.getByRole('row', { name: /a1/ }));
		expect(
			[...row.querySelectorAll('[role="gridcell"]')].map((cell) => cell.textContent?.trim())
		).toEqual(['a1', 'File']);
	});
});
