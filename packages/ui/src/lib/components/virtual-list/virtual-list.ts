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

/**
 * What a `VirtualList` or `DataTable` reads of the controller its items load through, such
 * as an `AsyncListController`: whether a page is loading, the error of the last load, and
 * how to load the next page or start again.
 */
export interface VirtualListLoader {
	/** Whether the first page is loading. */
	readonly isLoading: boolean;
	/** Whether a next page is loading. */
	readonly isLoadingMore: boolean;
	/** The error of the last load, or `null`. */
	readonly error: unknown;
	/** Whether there are more pages to load. */
	readonly hasMore: boolean;
	/** Loads the next page. */
	loadMore(): Promise<void>;
	/** Loads the first page again. */
	reload(): Promise<void>;
}
