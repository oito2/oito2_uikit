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

/** What a `ContextMenu.Trigger` hands its controller: how to open and close its menu. */
export interface ContextMenuRegion {
	/** Opens the menu at `at`, or over the middle of the trigger when `null`. */
	open(at: { x: number; y: number } | null, focusFirstItem: boolean): void;
	/** Closes the menu. */
	close(): void;
	/** Whether the menu is open. */
	readonly isOpen: boolean;
}

/** The options of `ContextMenuController.open`. */
export interface ContextMenuOpenOptions {
	/** Where to open the menu, in viewport (client) coordinates; over the middle of the trigger when left out. */
	at?: { x: number; y: number } | null;
	/**
	 * Whether the focus moves to the first item, as when a key press asked for the menu.
	 * Defaults to whether `at` is left out.
	 */
	focusFirstItem?: boolean;
}

/**
 * Opens and closes the menu of a `ContextMenu.Root` from code, such as at a point a
 * `TreeView`'s `onContextMenu` reports. Pass it to the `controller` prop of the root; it does
 * nothing until the root's `ContextMenu.Trigger` is rendered and enabled.
 */
export class ContextMenuController {
	#region: ContextMenuRegion | null = $state.raw(null);

	/** Whether the menu is open. */
	get isOpen(): boolean {
		return this.#region?.isOpen ?? false;
	}

	/** Opens the menu at `at`, or over the middle of the trigger. */
	open(options: ContextMenuOpenOptions = {}): void {
		const at = options.at ?? null;
		this.#region?.open(at, options.focusFirstItem ?? at === null);
	}

	/** Closes the menu when it is open. */
	close(): void {
		this.#region?.close();
	}

	/** Connects the trigger of the root this controller is given to; returns a function that disconnects it. */
	attach(region: ContextMenuRegion): () => void {
		this.#region = region;
		return () => {
			if (this.#region === region) this.#region = null;
		};
	}
}

const key = Symbol('oito2.context-menu-controller');

/** Publishes the controller of a `ContextMenu.Root` to its trigger. */
export function setContextMenuController(controller: ContextMenuController | undefined): void {
	setContext(key, controller);
}

/** Returns the controller of the enclosing `ContextMenu.Root`, if it was given one. */
export function useContextMenuController(): ContextMenuController | undefined {
	return hasContext(key) ? getContext<ContextMenuController | undefined>(key) : undefined;
}
