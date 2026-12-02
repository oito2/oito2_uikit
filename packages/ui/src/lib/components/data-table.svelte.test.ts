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
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import N5Harness from '../../tests/N5Harness.svelte';
import type { SortDescriptor } from '../collections/async-list-controller.svelte.js';
import { ListCollection } from '../collections/list-collection.js';
import { ColumnWidth, type TableColumn } from './table/table-column.js';

interface Person {
	id: string;
	name: string;
	age: number;
	city: string;
}

const people = (count: number) =>
	new ListCollection<Person>(
		Array.from({ length: count }, (_, i) => ({
			id: `p${i + 1}`,
			name: `Person ${i + 1}`,
			age: 20 + (i % 50),
			city: i % 2 === 0 ? 'Recife' : 'Natal'
		})),
		{ getValue: (person) => person.id, getLabel: (person) => person.name }
	);

const columns: TableColumn<Person>[] = [
	{ id: 'name', label: 'Name', sortable: true, resizable: true },
	{
		id: 'age',
		label: 'Age',
		width: ColumnWidth.fixed(80),
		align: 'end',
		sortable: true,
		text: (person) => String(person.age)
	},
	{ id: 'city', label: 'City', text: (person) => person.city }
];

const grid = () => page.getByRole('grid');
const header = (name: string) => page.getByRole('columnheader', { name });

describe('DataTable', () => {
	it('shows a header and only the rows in view, with a cell per column', async () => {
		render(N5Harness, {
			table: {
				collection: people(5000),
				columns,
				'aria-label': 'People',
				onSortChange: () => {}
			}
		});
		await expect.element(grid()).toHaveAttribute('aria-rowcount', '5001');
		await expect.element(grid()).toHaveAttribute('aria-colcount', '3');
		await expect.element(header('Name')).toHaveAttribute('aria-sort', 'none');
		await expect.element(header('City')).not.toHaveAttribute('aria-sort');
		const first = page.getByRole('row', { name: /Person 1 20 Recife/ });
		await expect.element(first).toBeVisible();
		await expect.element(first).toHaveAttribute('aria-rowindex', '2');
		expect(document.querySelectorAll('[role="row"]').length).toBeLessThan(40);
		const ageCell = el(first).querySelectorAll('[role="gridcell"]')[1] as HTMLElement;
		expect(ageCell.dataset.align).toBe('end');
		expect(ageCell.getBoundingClientRect().width).toBeCloseTo(80, 0);
	});

	it('asks for the next sort and shows the current one', async () => {
		const sorts: (SortDescriptor | null)[] = [];
		const props = $state({
			table: {
				collection: people(20),
				columns,
				'aria-label': 'People',
				sort: null as SortDescriptor | null,
				onSortChange: (sort: SortDescriptor | null) => {
					sorts.push(sort);
					props.table.sort = sort;
				}
			}
		});
		render(N5Harness, props);
		const name = page.getByRole('button', { name: 'Name' });
		await name.click();
		await expect.element(header('Name')).toHaveAttribute('aria-sort', 'ascending');
		await name.click();
		await expect.element(header('Name')).toHaveAttribute('aria-sort', 'descending');
		await name.click();
		await expect.element(header('Name')).toHaveAttribute('aria-sort', 'none');
		el(page.getByRole('button', { name: 'Age' })).focus();
		await userEvent.keyboard('{Enter}');
		expect(sorts).toEqual([
			{ column: 'name', direction: 'ascending' },
			{ column: 'name', direction: 'descending' },
			null,
			{ column: 'age', direction: 'ascending' }
		]);
	});

	it('selects and activates rows from the keyboard, leaving the header keys to the header', async () => {
		const log: string[] = [];
		render(N5Harness, {
			table: {
				collection: people(100),
				columns,
				'aria-label': 'People',
				onSortChange: () => {},
				onActivate: (person: Person) => log.push(person.id)
			}
		});
		el(grid()).focus();
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		const row = page.getByRole('row', { name: /Person 3 22/ });
		await expect.element(row).toHaveAttribute('aria-selected', 'true');
		await expect.element(grid()).toHaveAttribute('aria-activedescendant', el(row).id);
		await userEvent.keyboard('{End}{Enter}');
		expect(log).toEqual(['p100']);
		el(page.getByRole('button', { name: 'Name' })).focus();
		await userEvent.keyboard('{ArrowDown}');
		await expect
			.element(page.getByRole('row', { name: /Person 100 / }))
			.toHaveAttribute('aria-selected', 'true');
	});

	it('resizes a column with its handle and reports the width at the end', async () => {
		const resized: [string, number][] = [];
		render(N5Harness, {
			table: {
				collection: people(10),
				columns,
				'aria-label': 'People',
				onColumnResize: (id: string, width: number) => resized.push([id, width])
			}
		});
		const handle = page.getByRole('separator', { name: 'Resize column Name' });
		const before = el(header('Name')).getBoundingClientRect().width;
		el(handle).focus();
		await userEvent.keyboard('{ArrowRight}{ArrowRight}');
		await expect
			.poll(() => el(header('Name')).getBoundingClientRect().width)
			.toBeCloseTo(before + 16, 0);
		expect(resized.map(([id]) => id)).toEqual(['name', 'name']);
		expect(resized[1]?.[1]).toBeCloseTo(before + 16, 0);
		const cell = el(page.getByRole('row', { name: /Person 1 / })).querySelector(
			'[role="gridcell"]'
		) as HTMLElement;
		expect(cell.getBoundingClientRect().width).toBeCloseTo(before + 16, 0);
	});

	it('scrolls sideways when the columns are wider than the table, with the header', async () => {
		const wide: TableColumn<Person>[] = columns.map((column) => ({
			...column,
			width: ColumnWidth.fixed(300)
		}));
		render(N5Harness, {
			table: { collection: people(30), columns: wide, 'aria-label': 'Wide' }
		});
		const frame = el(grid()).parentElement as HTMLElement;
		await expect.poll(() => frame.scrollWidth).toBeGreaterThan(frame.clientWidth + 400);
		const left = el(header('City')).getBoundingClientRect().left;
		frame.scrollLeft = 200;
		await expect
			.poll(() => el(header('City')).getBoundingClientRect().left)
			.toBeCloseTo(left - 200, 0);
		frame.scrollTop = 300;
		await expect.poll(() => el(header('City')).getBoundingClientRect().top).toBeGreaterThan(0);
		expect(
			el(header('City')).getBoundingClientRect().top - frame.getBoundingClientRect().top
		).toBeLessThan(2);
	});

	it('has no axe violations', async () => {
		render(N5Harness, {
			table: {
				collection: people(30),
				columns,
				'aria-label': 'People',
				sort: { column: 'age', direction: 'descending' },
				onSortChange: () => {}
			}
		});
		el(grid()).focus();
		await userEvent.keyboard('{ArrowDown}');
		const result = await axe.run(page.getByTestId('gallery').element());
		expect(
			result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' ')}`)
		).toEqual([]);
	});
});
