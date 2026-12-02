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

import { MediaQuery } from 'svelte/reactivity';
import { useSystemSettings } from '../foundation/system-scope.js';

/** The attribute a `ThemeProvider` sets on its root when the system asks for reduced motion. */
export const reduceMotionAttribute = 'data-oito2-reduce-motion';

const query = '(prefers-reduced-motion: reduce)';

/**
 * Whether motion should be reduced for `node`: the browser reports
 * `prefers-reduced-motion: reduce`, or `node` is inside a `ThemeProvider` whose system
 * settings ask for reduced motion.
 */
export function prefersReducedMotion(node?: Element | null): boolean {
	if (node?.closest(`[${reduceMotionAttribute}]`)) return true;
	return typeof matchMedia === 'function' && matchMedia(query).matches;
}

/**
 * Returns a reactive view of whether motion should be reduced: the browser's
 * `prefers-reduced-motion`, or the system settings of the closest `SystemScope` asking for
 * it. Must be called during component initialization.
 */
export function useReducedMotion(): { readonly current: boolean } {
	const media = new MediaQuery(query, false);
	const system = useSystemSettings();
	return {
		get current() {
			return media.current || system.current.reduceMotion === true;
		}
	};
}
