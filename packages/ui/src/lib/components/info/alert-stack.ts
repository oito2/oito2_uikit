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

import { infoTypeSeverity, type InfoType } from './info-type.js';

/** Which alerts an alert stack shows. */
export interface AlertArrangement {
	/** The indexes of the alerts that show, in display order. */
	readonly visible: number[];
	/** How many alerts the button below the stack reveals; 0 when it doesn't show. */
	readonly hidden: number;
}

/**
 * Returns which alerts a stack shows, for alerts of `types` given in the order they were
 * added.
 *
 * The alerts are sorted by the `infoTypeSeverity` of their type, the most urgent first,
 * and then by the order they were added. The first `maxVisible` show, or all of them when
 * `expanded`. The alerts at the indexes in `leaving` are shrinking out: one before the
 * cut still shows but takes no place, and none counts as hidden.
 */
export function arrangeAlerts(
	types: readonly InfoType[],
	options: { maxVisible: number; expanded?: boolean; leaving?: ReadonlySet<number> }
): AlertArrangement {
	const { maxVisible, expanded = false, leaving = new Set<number>() } = options;
	const sorted = types
		.map((_, index) => index)
		.sort((a, b) => {
			const bySeverity =
				infoTypeSeverity(types[b] as InfoType) - infoTypeSeverity(types[a] as InfoType);
			return bySeverity !== 0 ? bySeverity : a - b;
		});
	const visible: number[] = [];
	let count = 0;
	for (const index of sorted) {
		const fits = expanded || count < maxVisible;
		if (!leaving.has(index)) count++;
		if (fits) visible.push(index);
	}
	return { visible, hidden: Math.max(0, count - maxVisible) };
}
