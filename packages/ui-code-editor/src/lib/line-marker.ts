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

import type { InfoType } from '@oito2/ui';

/** The kinds of line marker, from the most to the least urgent. */
export const lineMarkerTypes = ['error', 'warning', 'info'] as const;

/** The kind of a `LineMarker`: an error, a warning or neutral information. */
export type LineMarkerType = (typeof lineMarkerTypes)[number];

/** A mark on a line of a `CodeEditor`: an icon in the gutter with `message` as its tooltip. */
export interface LineMarker {
	/** The kind of the marker. */
	readonly type: LineMarkerType;
	/** The text shown as the tooltip and read by assistive technologies. */
	readonly message: string;
}

/** The markers of a `CodeEditor`, by line number counted from 1. */
export type LineMarkers = ReadonlyMap<number, LineMarker> | Readonly<Record<number, LineMarker>>;

/** Returns the `InfoType` that gives the marker kind `type` its icon, color and name. */
export function lineMarkerInfoType(type: LineMarkerType): InfoType {
	switch (type) {
		case 'error':
			return 'danger';
		case 'warning':
			return 'warning';
		case 'info':
			return 'information';
	}
}

/**
 * Returns the markers of `markers` whose line is a whole number from 1 to `lineCount`,
 * ordered by line.
 */
export function markersInRange(
	markers: LineMarkers,
	lineCount: number
): [line: number, marker: LineMarker][] {
	const entries: [number, LineMarker][] =
		markers instanceof Map
			? [...markers.entries()]
			: Object.entries(markers).map(([line, marker]) => [Number(line), marker]);
	return entries
		.filter(([line]) => Number.isInteger(line) && line >= 1 && line <= lineCount)
		.sort(([a], [b]) => a - b);
}
