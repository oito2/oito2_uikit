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

/** The width of the chevron between two breadcrumb segments. */
export const breadcrumbSeparatorWidth = 20;

/** The width of the "…" and edit buttons of a breadcrumb, before any touch target padding. */
export const breadcrumbButtonWidth = 28;

/** Which segments a breadcrumb collapses into its "…" button. */
export interface BreadcrumbCollapse {
	/** The first collapsed index, inclusive. */
	readonly collapsedStart: number;
	/** The end of the collapsed range, exclusive; equal to `collapsedStart` when none collapses. */
	readonly collapsedEnd: number;
	/** Whether the row is still wider than the space, so the last segment is cut short. */
	readonly lastTruncated: boolean;
}

/**
 * Returns which segments a breadcrumb collapses into its "…" button when its segments,
 * `widths` wide from the root to the current location, are laid out in `maxWidth`.
 *
 * Every segment but the last is at least `minSegmentWidth` wide, the segments are
 * `separatorWidth` apart, the "…" button is `buttonWidth` wide and `editWidth` is kept free
 * at the end for the edit button and its gap. When every segment fits, none collapses.
 * Otherwise the segments after the first collapse, from the second on and as few as needed,
 * so the last ones stay; when even the first and the last don't fit with the button, every
 * segment but the last collapses.
 */
export function collapseBreadcrumb(
	widths: readonly number[],
	options: {
		maxWidth: number;
		separatorWidth?: number;
		buttonWidth?: number;
		minSegmentWidth?: number;
		editWidth?: number;
	}
): BreadcrumbCollapse {
	const {
		maxWidth,
		separatorWidth = breadcrumbSeparatorWidth,
		buttonWidth = breadcrumbButtonWidth,
		minSegmentWidth = 0,
		editWidth = 0
	} = options;
	const n = widths.length;
	const laid = widths.map((width, i) => (i < n - 1 ? Math.max(width, minSegmentWidth) : width));
	const available = maxWidth - editWidth;
	const widthOf = (start: number, end: number) => {
		let total = 0;
		let count = 0;
		for (let i = 0; i < n; i++) {
			if (i >= start && i < end) continue;
			total += laid[i] ?? 0;
			count++;
		}
		if (end > start) {
			total += buttonWidth;
			count++;
		}
		return total + (count - 1) * separatorWidth;
	};
	const result = (start: number, end: number): BreadcrumbCollapse => ({
		collapsedStart: start,
		collapsedEnd: end,
		lastTruncated: n > 0 && widthOf(start, end) > available
	});
	if (n < 2 || widthOf(0, 0) <= available) return result(0, 0);
	for (let end = 2; end < n; end++) {
		if (widthOf(1, end) <= available) return result(1, end);
	}
	return result(0, n - 1);
}
