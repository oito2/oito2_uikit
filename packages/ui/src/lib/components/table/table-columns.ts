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

/** What the column helpers read of a column: its id and whether the user may hide it. */
export interface ChoosableColumn {
	readonly id: string;
	/** Whether the user can hide the column. Defaults to true. */
	readonly hideable?: boolean;
}

/** The options of the column helpers. */
export interface ColumnOrderOptions {
	/** Whether the first declared column always comes first and always shows, as in a tree grid. */
	firstFixed?: boolean;
}

/**
 * Returns `columns` in `order`, by id: the columns it lists first, then the others in their
 * declared order; ids of no column and repeats are ignored. With `firstFixed`, the first
 * declared column stays first.
 */
export function orderColumns<C extends ChoosableColumn>(
	columns: readonly C[],
	order: readonly string[] | null | undefined,
	options: ColumnOrderOptions = {}
): C[] {
	const byId = new Map(columns.map((column) => [column.id, column]));
	const result: C[] = [];
	const seen = new Set<string>();
	const first = options.firstFixed ? columns[0] : undefined;
	if (first) {
		result.push(first);
		seen.add(first.id);
	}
	for (const id of order ?? []) {
		const column = byId.get(id);
		if (!column || seen.has(id)) continue;
		seen.add(id);
		result.push(column);
	}
	for (const column of columns) if (!seen.has(column.id)) result.push(column);
	return result;
}

/**
 * Returns the columns that show: `columns` in `order` without the `hidden` ones. When every
 * column is hidden the first one in order shows; with `firstFixed` the first declared column
 * always shows.
 */
export function shownColumns<C extends ChoosableColumn>(
	columns: readonly C[],
	hidden: Iterable<string>,
	order: readonly string[] | null | undefined,
	options: ColumnOrderOptions = {}
): C[] {
	const ordered = orderColumns(columns, order, options);
	const off = new Set(hidden);
	if (options.firstFixed && columns[0]) off.delete(columns[0].id);
	const shown = ordered.filter((column) => !off.has(column.id));
	return shown.length > 0 ? shown : ordered.slice(0, 1);
}

/** Returns how many of `shown` columns stay pinned for `requested`: at most all but the last one. */
export function pinnedColumnCount(requested: number, shown: number): number {
	return Math.max(0, Math.min(Math.floor(requested), shown - 1));
}

/**
 * Returns the ids of every column, hidden ones included, in order, with the shown column
 * `id` moved `delta` places (-1 or 1) among the shown columns, or `null` when it can't move
 * that way: the `pinned` first shown columns move only among themselves and the others only
 * after them, and with `firstFixed` nothing moves before the first declared column.
 */
export function moveColumn<C extends ChoosableColumn>(
	columns: readonly C[],
	hidden: Iterable<string>,
	order: readonly string[] | null | undefined,
	id: string,
	delta: number,
	pinned: number,
	options: ColumnOrderOptions = {}
): string[] | null {
	const shown = shownColumns(columns, hidden, order, options).map((column) => column.id);
	const from = shown.indexOf(id);
	const to = from + delta;
	if (from < 0 || to < 0 || to >= shown.length) return null;
	if (options.firstFixed && (from === 0 || to === 0)) return null;
	if (from < pinned !== to < pinned) return null;
	const all = orderColumns(columns, order, options).map((column) => column.id);
	const target = shown[to] as string;
	const a = all.indexOf(id);
	const b = all.indexOf(target);
	all[a] = target;
	all[b] = id;
	return all;
}

/**
 * Returns the ids of every column in order with `id` moved to the place of the shown column
 * at `to`, as a header drag drops it, or `null` when it can't go there or stays in place.
 */
export function moveColumnTo<C extends ChoosableColumn>(
	columns: readonly C[],
	hidden: Iterable<string>,
	order: readonly string[] | null | undefined,
	id: string,
	to: number,
	pinned: number,
	options: ColumnOrderOptions = {}
): string[] | null {
	const shown = shownColumns(columns, hidden, order, options).map((column) => column.id);
	const from = shown.indexOf(id);
	if (from < 0 || to === from || to < 0 || to >= shown.length) return null;
	if (options.firstFixed && (from === 0 || to === 0)) return null;
	if (from < pinned !== to < pinned) return null;
	let result: string[] | null = orderColumns(columns, order, options).map((column) => column.id);
	const step = to > from ? 1 : -1;
	for (let i = from; i !== to && result; i += step)
		result = moveColumn(columns, hidden, result, id, step, pinned, options);
	return result;
}

/**
 * Returns the ids of the columns to hide after the user shows or hides `id`, or `null` when
 * it can't change: a column whose `hideable` is false, or the last column that shows.
 */
export function toggleColumn<C extends ChoosableColumn>(
	columns: readonly C[],
	hidden: Iterable<string>,
	order: readonly string[] | null | undefined,
	id: string,
	show: boolean,
	options: ColumnOrderOptions = {}
): Set<string> | null {
	const next = new Set(hidden);
	const column = columns.find((each) => each.id === id);
	if (!column) return null;
	if (show) {
		if (!next.delete(id)) return null;
		return next;
	}
	if (column.hideable === false || (options.firstFixed && columns[0]?.id === id)) return null;
	const shown = shownColumns(columns, next, order, options);
	if (shown.length <= 1 || !shown.some((each) => each.id === id)) return null;
	next.add(id);
	return next;
}
