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

import { describe, expect, it } from 'vitest';
import {
	moveColumn,
	moveColumnTo,
	orderColumns,
	pinnedColumnCount,
	shownColumns,
	toggleColumn
} from './table-columns.js';

const columns = [{ id: 'name', hideable: false }, { id: 'size' }, { id: 'kind' }, { id: 'date' }];
const ids = (list: readonly { id: string }[]) => list.map((column) => column.id);

describe('table columns', () => {
	it('orders by id, then the rest as declared, ignoring unknown ids and repeats', () => {
		expect(ids(orderColumns(columns, ['date', 'x', 'size', 'date']))).toEqual([
			'date',
			'size',
			'name',
			'kind'
		]);
		expect(ids(orderColumns(columns, ['date'], { firstFixed: true }))).toEqual([
			'name',
			'date',
			'size',
			'kind'
		]);
	});

	it('shows the unhidden columns, and one when every column is hidden', () => {
		expect(ids(shownColumns(columns, ['size'], null))).toEqual(['name', 'kind', 'date']);
		expect(ids(shownColumns(columns, ['name', 'size', 'kind', 'date'], ['kind']))).toEqual([
			'kind'
		]);
		expect(ids(shownColumns(columns, ['name', 'size'], null, { firstFixed: true }))).toEqual([
			'name',
			'kind',
			'date'
		]);
	});

	it('pins at most all but the last shown column', () => {
		expect(pinnedColumnCount(2, 4)).toBe(2);
		expect(pinnedColumnCount(9, 3)).toBe(2);
		expect(pinnedColumnCount(-1, 3)).toBe(0);
	});

	it('moves shown columns among themselves, keeping pinned ones apart', () => {
		expect(moveColumn(columns, ['kind'], null, 'size', 1, 0)).toEqual([
			'name',
			'date',
			'kind',
			'size'
		]);
		expect(moveColumn(columns, [], null, 'name', -1, 0)).toBeNull();
		expect(moveColumn(columns, [], null, 'size', 1, 2)).toBeNull();
		expect(moveColumn(columns, [], null, 'size', -1, 2)).toEqual([
			'size',
			'name',
			'kind',
			'date'
		]);
		expect(moveColumn(columns, [], null, 'size', -1, 0, { firstFixed: true })).toBeNull();
		expect(moveColumnTo(columns, [], null, 'date', 1, 0)).toEqual([
			'name',
			'date',
			'size',
			'kind'
		]);
		expect(moveColumnTo(columns, [], null, 'date', 3, 0)).toBeNull();
	});

	it('hides and shows columns, never the last shown one nor an unhideable one', () => {
		expect([...(toggleColumn(columns, [], null, 'size', false) ?? [])]).toEqual(['size']);
		expect(toggleColumn(columns, [], null, 'name', false)).toBeNull();
		expect(toggleColumn([{ id: 'a' }, { id: 'b' }], ['a'], null, 'b', false)).toBeNull();
		expect([...(toggleColumn(columns, ['size'], null, 'size', true) ?? ['x'])]).toEqual([]);
	});
});
