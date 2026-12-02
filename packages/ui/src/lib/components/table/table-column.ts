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

import type { Snippet } from 'svelte';

/** A column that keeps `width` pixels. */
export interface FixedColumnWidth {
	readonly kind: 'fixed';
	/** The width in pixels. */
	readonly width: number;
}

/** A column that shares the free width with the other flexible columns. */
export interface FlexColumnWidth {
	readonly kind: 'flex';
	/** The share of the free width, relative to the other flexible columns. */
	readonly flex: number;
	/** The smallest width in pixels. */
	readonly min: number;
}

/** How wide a table column is: fixed, or a share of the width left by the fixed columns. */
export type ColumnWidth = FixedColumnWidth | FlexColumnWidth;

/** Builds the column widths. */
export const ColumnWidth = {
	/** A column `width` pixels wide. */
	fixed(width: number): FixedColumnWidth {
		return { kind: 'fixed', width };
	},
	/** A column taking `flex` shares of the free width, at least `min` pixels. */
	flex(flex = 1, options: { min?: number } = {}): FlexColumnWidth {
		return { kind: 'flex', flex, min: options.min ?? 0 };
	}
};

/** The narrowest a resize makes any column, in pixels. */
export const minColumnResizeWidth = 32;

/** Returns the narrowest a resize can make a column of `width`: its minimum when flexible, and never less than `minColumnResizeWidth`. */
export function columnResizeMin(width: ColumnWidth | undefined): number {
	return width?.kind === 'flex'
		? Math.max(width.min, minColumnResizeWidth)
		: minColumnResizeWidth;
}

/** What `resolveColumnWidths` reads of a column: its id and its width (one flex share by default). */
export interface SizedColumn {
	readonly id: string;
	readonly width?: ColumnWidth;
}

/**
 * Returns the width of each of `columns` that fits in `available` pixels: fixed columns
 * keep their width, or the one in `overrides` by column id, and flexible ones share what is
 * left, each at least its minimum.
 */
export function resolveColumnWidths(
	columns: readonly SizedColumn[],
	available: number,
	overrides: Readonly<Record<string, number>> = {}
): number[] {
	const overrideOf = (id: string) => (Object.hasOwn(overrides, id) ? overrides[id] : undefined);
	let fixed = 0;
	let flex = 0;
	for (const column of columns) {
		const width = column.width ?? ColumnWidth.flex();
		const override = overrideOf(column.id);
		if (override !== undefined) fixed += override;
		else if (width.kind === 'fixed') fixed += width.width;
		else flex += width.flex;
	}
	const free = Math.max(0, available - fixed);
	return columns.map((column) => {
		const width = column.width ?? ColumnWidth.flex();
		const override = overrideOf(column.id);
		if (override !== undefined) return override;
		if (width.kind === 'fixed') return width.width;
		return Math.max(width.min, (free * width.flex) / flex);
	});
}

/**
 * A column of a `DataTable`, or of a `TreeView` shown as a tree grid, over rows of type `R`.
 */
export interface TableColumn<R> extends SizedColumn {
	/** The column's identifier, reported when it is sorted or resized. */
	readonly id: string;
	/** The text of the column header. */
	readonly label: string;
	/** The width of the column; one flex share by default. */
	readonly width?: ColumnWidth;
	/** How the header label and the cells are aligned. Defaults to `start`. */
	readonly align?: 'start' | 'center' | 'end';
	/** Whether the header has a handle that resizes the column. Defaults to false. */
	readonly resizable?: boolean;
	/** Whether activating the header sorts by this column, in a widget that sorts. Defaults to false. */
	readonly sortable?: boolean;
	/**
	 * The content of the cell of a row; it takes precedence over `text`. Without both the
	 * cell is empty, except where the widget showing the column documents a default.
	 */
	readonly cell?: Snippet<[R]>;
	/** Returns the text of the cell of a row, shown when there is no `cell`. */
	readonly text?: (row: R) => string;
	/** The tooltip of the column header. */
	readonly tooltip?: string;
	/** Whether the user can hide the column, in a widget that lets the user choose the columns. Defaults to true. */
	readonly hideable?: boolean;
}
