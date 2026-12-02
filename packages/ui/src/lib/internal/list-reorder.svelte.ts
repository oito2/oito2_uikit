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

import type { Attachment } from 'svelte/attachments';
import type { ListCollection } from '../collections/list-collection.js';
import type { LocaleRef } from '../l10n/locale.js';
import { announce } from './live-region.js';
import { pointerDrag, type DragPoint } from './pointer-drag.js';

/** The attribute that marks a row of a reorderable list with the value of its item. */
export const reorderValueAttribute = 'data-oito2-reorder-value';

/** The options of a `ListReorder`. */
export interface ListReorderOptions<T> {
	/** The items. */
	collection: () => ListCollection<T>;
	/** Called with the index of a moved item and the index it ends at; nothing moves when it returns `undefined`. */
	onReorder: () => ((from: number, to: number) => void) | undefined;
	/** The element that holds the rows, marked with `reorderValueAttribute`. */
	rows: () => HTMLElement | null;
	/** The element that scrolls the rows, which scrolls near its edges during a drag. */
	scroller: () => HTMLElement | null;
	/** Makes the row of a value the active one, as a drag starts. */
	activate: (value: string) => void;
	/** Scrolls the row of a value into view, after a keyboard move. */
	reveal: (value: string) => void;
	/** The active locale, for the announcements. */
	locale: LocaleRef;
}

/** Where a drag would drop: before or after the row of `value`. */
export interface ListDrop {
	readonly value: string;
	readonly side: 'before' | 'after';
}

/**
 * Reordering for the rows of a list: row drags with a drop line and edge scrolling, and
 * Alt+Up and Alt+Down on the active row, reported through `onReorder` with the item's index
 * and the index it ends at once taken out of its place: moving the first of three items to
 * the end reports `(0, 2)`. Disabled items don't move. Each move is announced.
 */
export class ListReorder<T> {
	/** The value of the item being dragged, or `null`. */
	dragging: string | null = $state(null);
	/** Where the drag would drop now, or `null` when it would leave the item in place. */
	drop: ListDrop | null = $state.raw(null);
	readonly #options: ListReorderOptions<T>;

	constructor(options: ListReorderOptions<T>) {
		this.#options = options;
	}

	/** Whether the items can be reordered. */
	get enabled(): boolean {
		return this.#options.onReorder() !== undefined;
	}

	/** Returns the side of the row of `value` where the drop line shows, if any. */
	dropSide(value: string): 'before' | 'after' | undefined {
		return this.drop?.value === value ? this.drop.side : undefined;
	}

	/**
	 * Returns the attachment that drags the item of `value` from its row, or from its grip
	 * with `handle`; nothing for a disabled item or while reordering is off.
	 */
	rowDrag(value: string, handle = false): Attachment<HTMLElement> | undefined {
		if (!this.enabled || !this.#options.collection().isEnabled(value)) return undefined;
		return pointerDrag({
			handle,
			scroller: this.#options.scroller,
			onStart: () => {
				this.#options.activate(value);
				this.dragging = value;
			},
			onMove: (at) => (this.drop = this.#dropAt(at)),
			onDrop: (at) => {
				const drop = this.#dropAt(at);
				this.#end();
				if (drop) this.#moveTo(value, drop);
			},
			onCancel: () => this.#end()
		});
	}

	/** Ends a drag without moving anything. */
	#end(): void {
		this.dragging = null;
		this.drop = null;
	}

	/**
	 * Returns the drop for the pointer at `at`: before or after the row under it, by which
	 * half it is over, or past the first or last row; `null` outside the rows or when the
	 * item would stay in place.
	 */
	#dropAt(at: DragPoint): ListDrop | null {
		const dragged = this.dragging;
		const container = this.#options.rows();
		const scroller = this.#options.scroller();
		if (!dragged || !container) return null;
		const view = (scroller ?? container).getBoundingClientRect();
		if (at.x < view.left || at.x > view.right || at.y < view.top - 8 || at.y > view.bottom + 8)
			return null;
		const rows = [...container.querySelectorAll<HTMLElement>(`[${reorderValueAttribute}]`)]
			.map((element) => ({ element, box: element.getBoundingClientRect() }))
			.sort((a, b) => a.box.top - b.box.top);
		if (rows.length === 0) return null;
		let target = rows.find(({ box }) => at.y >= box.top && at.y < box.bottom);
		let side: 'before' | 'after';
		if (target) side = at.y < target.box.top + target.box.height / 2 ? 'before' : 'after';
		else if (at.y < (rows[0]?.box.top ?? 0)) {
			target = rows[0];
			side = 'before';
		} else {
			target = rows.at(-1);
			side = 'after';
		}
		const value = target?.element.getAttribute(reorderValueAttribute);
		if (!value) return null;
		const drop: ListDrop = { value, side };
		const { from, to } = this.#indexes(dragged, drop);
		return from < 0 || to === from ? null : drop;
	}

	/** Returns the index of `dragged` and the index it ends at for `drop`. */
	#indexes(dragged: string, drop: ListDrop): { from: number; to: number } {
		const collection = this.#options.collection();
		const from = collection.indexOf(dragged);
		const gap = collection.indexOf(drop.value) + (drop.side === 'after' ? 1 : 0);
		return { from, to: gap > from ? gap - 1 : gap };
	}

	/** Moves the item of `value` to `drop` through `onReorder` and announces it. */
	#moveTo(value: string, drop: ListDrop): void {
		const { from, to } = this.#indexes(value, drop);
		if (from < 0 || from === to) return;
		this.#report(value, from, to);
	}

	/** Calls `onReorder` with `from` and `to` and announces the new position of the item of `value`. */
	#report(value: string, from: number, to: number): void {
		const collection = this.#options.collection();
		const item = collection.find(value);
		this.#options.onReorder()?.(from, to);
		if (item === undefined) return;
		announce(
			this.#options.locale.strings.movedToPosition(
				collection.getLabel(item),
				to + 1,
				collection.length
			),
			'polite'
		);
	}

	/**
	 * Handles Escape during a drag, and Alt+Up and Alt+Down, which move the item of `active`
	 * one place; returns whether it used the key.
	 */
	keydown(event: KeyboardEvent, active: string | null): boolean {
		if (!this.enabled || !event.altKey || event.ctrlKey || event.metaKey || active === null)
			return false;
		if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return false;
		const collection = this.#options.collection();
		if (!collection.isEnabled(active)) return true;
		const from = collection.indexOf(active);
		const to = from + (event.key === 'ArrowUp' ? -1 : 1);
		if (from < 0 || to < 0 || to >= collection.length) return true;
		this.#report(active, from, to);
		queueMicrotask(() => this.#options.reveal(active));
		return true;
	}
}
