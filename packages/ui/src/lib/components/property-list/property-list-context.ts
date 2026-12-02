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

import { getContext, hasContext, setContext } from 'svelte';

const rootKey = Symbol('oito2.property-list');
const groupKey = Symbol('oito2.property-list.group');

/** The state a `PropertyList.Root` shares with its groups and items. */
export interface PropertyListContext {
	/** Whether labels sit above their values instead of beside them. */
	readonly stacked: boolean;
}

/** Publishes the list state to its parts. */
export function setPropertyList(context: PropertyListContext): PropertyListContext {
	return setContext(rootKey, context);
}

/** Returns the state of the enclosing `PropertyList.Root`; throws outside one. */
export function usePropertyList(): PropertyListContext {
	if (!hasContext(rootKey))
		throw new Error('PropertyList parts must be inside a PropertyList.Root');
	return getContext<PropertyListContext>(rootKey);
}

/** Marks the parts below as inside a `PropertyList.Group`. */
export function setPropertyListGroup(): void {
	setContext(groupKey, true);
}

/** Throws unless the caller is inside a `PropertyList.Group`. */
export function requirePropertyListGroup(): void {
	if (!hasContext(groupKey))
		throw new Error('A PropertyList.Item must be inside a PropertyList.Group');
}
