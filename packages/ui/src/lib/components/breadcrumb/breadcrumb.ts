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

import type { IconComponent } from '../icon.js';

/** A segment of a `Breadcrumb`, such as a folder of a path. */
export interface BreadcrumbItem<T = unknown> {
	/** The segment name. */
	readonly label: string;
	/** An icon before the label, such as a drive or home icon. */
	readonly icon?: IconComponent;
	/** The value the segment stands for, such as a folder path. */
	readonly value?: T;
}

/** Returns the labels of `items` joined by `separator`, the default text of the edit field. */
export function breadcrumbPath(items: readonly BreadcrumbItem[], separator = '/'): string {
	return items.map((item) => item.label).join(separator);
}
