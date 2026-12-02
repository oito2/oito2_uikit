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

import { tick } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { plainMap, snapshotMap } from './sets.js';

/** The options of a `Virtualizer`, read through functions so they can be reactive. */
export interface VirtualizerOptions {
	/** The number of rows. */
	count: () => number;
	/**
	 * The height of every row in pixels, or, with `variable`, the estimated height of the
	 * rows not measured yet.
	 */
	rowHeight: () => number;
	/** Whether each row is as tall as its content, measured once rendered. Defaults to false. */
	variable?: () => boolean;
	/** Returns the key of the row at an index, which keeps its measured height when rows move. */
	keyOf?: (index: number) => string;
	/** The rows rendered beyond each edge of the view. Defaults to 8. */
	overscan?: () => number;
	/** The distance from the top of the scrolled content to the first row, in pixels. */
	start?: () => number;
	/** The height of a header that stays at the top of the view over the rows, in pixels. */
	stickyTop?: () => number;
}

/** The first and last index of the rows to render; `last` is below `first` when there are none. */
export interface VirtualRange {
	readonly first: number;
	readonly last: number;
}

/**
 * The geometry of a scrolling list that renders only the rows in view: their offsets, the
 * total height, the range in view and scrolling a row into view.
 *
 * Rows are all `rowHeight` tall, or, with `variable`, as tall as measured through `measure`,
 * with `rowHeight` standing in for the rows not measured yet. Offsets count from the first
 * row; `start` is the space above it inside the scrolled element.
 */
export class Virtualizer {
	/** The scroll position of the scrolled element. */
	scrollTop = $state(0);
	/** The height of the scrolled element's view. */
	viewport = $state(0);

	readonly #options: VirtualizerOptions;
	#element: HTMLElement | null = null;
	/** The measured heights of variable rows, by key. */
	#measured: ReadonlyMap<string, number> = $state.raw(snapshotMap());
	/** Measurements made since the last update of `#measured`. */
	readonly #pending = plainMap<string, number>();
	/** Whether a frame is going to apply `#pending`. */
	#flushing = false;
	#rows: ResizeObserver | null = null;
	readonly #observed = plainMap<Element, string>();

	/** The offset of every row and of the end of the last one, for variable rows. */
	readonly #offsets: Float64Array | null = $derived.by(() => {
		if (!this.#variable) return null;
		const count = this.#options.count();
		const estimate = this.#options.rowHeight();
		const measured = this.#measured;
		const offsets = new Float64Array(count + 1);
		for (let i = 0; i < count; i++) {
			const key = this.#keyOf(i);
			offsets[i + 1] = (offsets[i] as number) + (measured.get(key) ?? estimate);
		}
		return offsets;
	});

	constructor(options: VirtualizerOptions) {
		this.#options = options;
	}

	get #variable(): boolean {
		return this.#options.variable?.() ?? false;
	}

	#keyOf(index: number): string {
		return this.#options.keyOf?.(index) ?? String(index);
	}

	/** The distance from the top of the scrolled content to the first row. */
	get start(): number {
		return this.#options.start?.() ?? 0;
	}

	/** The height of every row together. */
	get total(): number {
		const offsets = this.#offsets;
		return offsets
			? (offsets[offsets.length - 1] as number)
			: this.#options.count() * this.#options.rowHeight();
	}

	/** Returns the offset of the row at `index` from the first row. */
	offsetOf(index: number): number {
		const offsets = this.#offsets;
		return offsets ? (offsets[index] ?? 0) : index * this.#options.rowHeight();
	}

	/** Returns the height of the row at `index`. */
	sizeOf(index: number): number {
		const offsets = this.#offsets;
		if (!offsets) return this.#options.rowHeight();
		return (offsets[index + 1] ?? 0) - (offsets[index] ?? 0);
	}

	/** Returns the index of the row at `offset` from the first row, clamped to the rows. */
	indexAt(offset: number): number {
		const count = this.#options.count();
		if (count === 0) return 0;
		const offsets = this.#offsets;
		if (!offsets)
			return Math.min(count - 1, Math.max(0, Math.floor(offset / this.#options.rowHeight())));
		let low = 0;
		let high = count - 1;
		while (low < high) {
			const middle = (low + high + 1) >> 1;
			if ((offsets[middle] as number) <= offset) low = middle;
			else high = middle - 1;
		}
		return low;
	}

	/** The rows in view, plus the overscan on each side. */
	get range(): VirtualRange {
		const count = this.#options.count();
		if (count === 0) return { first: 0, last: -1 };
		const overscan = this.#options.overscan?.() ?? 8;
		const top = this.scrollTop - this.start;
		const first = Math.max(0, this.indexAt(top) - overscan);
		const last = Math.min(count - 1, this.indexAt(top + this.viewport) + overscan);
		return { first, last };
	}

	/** The number of whole rows that fit in the view, at least 1. */
	get pageRows(): number {
		const offsets = this.#offsets;
		const row = offsets
			? this.total / Math.max(1, this.#options.count())
			: this.#options.rowHeight();
		return Math.max(1, Math.floor(this.viewport / Math.max(1, row)) - 1);
	}

	/**
	 * Follows the scroll position and view height of `element`, the scrolled element that
	 * holds the rows; returns a function that stops.
	 */
	observe(element: HTMLElement): () => void {
		this.#element = element;
		const update = () => {
			this.scrollTop = element.scrollTop;
			this.viewport = element.clientHeight;
		};
		update();
		element.addEventListener('scroll', update, { passive: true });
		const observer = new ResizeObserver(update);
		observer.observe(element);
		return () => {
			element.removeEventListener('scroll', update);
			observer.disconnect();
			if (this.#element === element) this.#element = null;
		};
	}

	/**
	 * Returns an attachment that measures the row element of `key`, for variable rows; its
	 * height counts once the next frame applies the measurements.
	 */
	measure(key: string): Attachment<HTMLElement> {
		return (element) => {
			this.#rows ??= new ResizeObserver((entries) => {
				for (const entry of entries) {
					const measured = this.#observed.get(entry.target);
					const height = entry.borderBoxSize?.[0]?.blockSize ?? entry.contentRect.height;
					if (measured !== undefined && height > 0) this.#record(measured, height);
				}
			});
			this.#observed.set(element, key);
			this.#rows.observe(element);
			return () => {
				this.#observed.delete(element);
				this.#rows?.unobserve(element);
			};
		};
	}

	/** Keeps the height of the row of `key`, applying the measurements together. */
	#record(key: string, height: number): void {
		if (this.#measured.get(key) === height && !this.#pending.has(key)) return;
		this.#pending.set(key, height);
		if (this.#flushing) return;
		this.#flushing = true;
		requestAnimationFrame(() => {
			this.#flushing = false;
			this.#measured = snapshotMap([...this.#measured, ...this.#pending]);
			this.#pending.clear();
		});
	}

	/** Forgets the measured heights, as when every row changes. */
	reset(): void {
		this.#pending.clear();
		this.#measured = snapshotMap();
	}

	/**
	 * Scrolls the row at `index` fully into view, keeping `margin` pixels around it. Variable
	 * rows not measured yet are revealed again once rendered and measured, at most `attempts`
	 * more times.
	 */
	reveal(index: number, margin = 0, attempts = 2): void {
		const element = this.#element;
		if (!element || index < 0 || index >= this.#options.count()) return;
		const top = this.start + this.offsetOf(index);
		const bottom = top + this.sizeOf(index);
		const view = element.clientHeight;
		const covered = this.#options.stickyTop?.() ?? 0;
		if (top - margin - covered < element.scrollTop)
			element.scrollTop = Math.max(0, top - margin - covered);
		else if (bottom + margin > element.scrollTop + view)
			element.scrollTop = bottom + margin - view;
		this.scrollTop = element.scrollTop;
		if (this.#variable && attempts > 0) {
			const key = this.#keyOf(index);
			if (!this.#measured.has(key))
				void tick().then(() =>
					requestAnimationFrame(() =>
						requestAnimationFrame(() => this.reveal(index, margin, attempts - 1))
					)
				);
		}
	}
}
