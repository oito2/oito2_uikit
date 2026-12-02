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

import { getContext, hasContext, setContext, untrack } from 'svelte';

/** Asked before the user leaves a part of the app; resolves to whether the user may leave. */
export type LeaveHandler = () => Promise<boolean>;

/**
 * Collects the `UnsavedChangesGuard`s with unsaved changes below an `UnsavedChangesScope`, so
 * a shell that switches pages can ask them first. `MasterDetail.Root` and
 * `NavigationPage.Root` ask the closest scope before they switch to another item; call
 * `confirmLeave` before other switches, such as from a command or an address change.
 */
export class UnsavedChangesController {
	#handlers: readonly LeaveHandler[] = $state.raw([]);

	/** Whether a guard with unsaved changes is registered. */
	get hasChanges(): boolean {
		return this.#handlers.length > 0;
	}

	/** Adds `handler`, asked by `confirmLeave`; returns a function that removes it. */
	addHandler(handler: LeaveHandler): () => void {
		// Untracked, so an effect that adds a handler doesn't depend on the list it changes.
		untrack(() => (this.#handlers = [...this.#handlers, handler]));
		return () => {
			untrack(() => (this.#handlers = this.#handlers.filter((held) => held !== handler)));
		};
	}

	/**
	 * Asks every handler, the last added first, until one refuses; resolves to true when
	 * there are none or all of them let the user leave.
	 */
	async confirmLeave(): Promise<boolean> {
		for (const handler of [...this.#handlers].reverse()) if (!(await handler())) return false;
		return true;
	}
}

const key = Symbol('oito2.unsaved-changes');

/** Publishes `controller` to the guards and page switchers below the calling component. */
export function setUnsavedChanges(get: () => UnsavedChangesController): void {
	setContext(key, {
		get current() {
			return get();
		}
	});
}

/** Returns the controller of the closest `UnsavedChangesScope`, or `null` outside one. */
export function useUnsavedChanges(): { readonly current: UnsavedChangesController } | null {
	return hasContext(key) ? getContext<{ readonly current: UnsavedChangesController }>(key) : null;
}
