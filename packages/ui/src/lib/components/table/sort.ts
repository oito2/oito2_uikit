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

import type { SortDescriptor } from '../../collections/async-list-controller.svelte.js';

/**
 * Returns the sort after activating the header of the column `id` in a table sorted by
 * `current`: ascending, then descending, then none.
 */
export function nextSort(current: SortDescriptor | null, id: string): SortDescriptor | null {
	if (!current || current.column !== id) return { column: id, direction: 'ascending' };
	return current.direction === 'ascending' ? { column: id, direction: 'descending' } : null;
}
