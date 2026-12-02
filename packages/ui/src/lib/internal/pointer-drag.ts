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

/** A point in viewport (client) coordinates. */
export interface DragPoint {
	readonly x: number;
	readonly y: number;
}

/** The options of `pointerDrag`. */
export interface PointerDragOptions {
	/**
	 * Called when a drag starts, with the point where the pointer went down; returning false
	 * keeps it from starting.
	 */
	onStart: (at: DragPoint) => boolean | void;
	/** Called as the dragged pointer moves, and after an edge scroll, with its point. */
	onMove: (at: DragPoint) => void;
	/** Called when the pointer is released during a drag, with its point. */
	onDrop: (at: DragPoint) => void;
	/** Called when the drag ends without a drop: Escape, a cancelled pointer or a lost capture. */
	onCancel: () => void;
	/**
	 * Whether the element is a grip: any pointer drags it once it moves a few pixels. Elsewhere
	 * a mouse starts the drag once it moves `threshold` pixels, and a touch or a pen after a
	 * long press. Defaults to false.
	 */
	handle?: boolean;
	/** Whether only a mouse drags, leaving touches and pens to the element. Defaults to false. */
	mouseOnly?: boolean;
	/** How far a mouse moves before the drag starts, in pixels. Defaults to 4. */
	threshold?: number;
	/** How long a touch or a pen stays down before the drag starts, in milliseconds. Defaults to 500. */
	longPressDelay?: number;
	/** The element that scrolls while the pointer nears its top or bottom edge. */
	scroller?: () => HTMLElement | null;
	/** The distance from an edge of `scroller` where it starts scrolling, in pixels. Defaults to 32. */
	edge?: number;
}

/**
 * Returns an attachment that drags rows or other items with pointer events (never HTML drag
 * and drop, which Tauri and the system take for files): only the primary button, after
 * `threshold` pixels for a mouse or a long press for a touch or a pen (any pointer on a
 * `handle`), with the pointer captured, Escape to cancel, and `scroller` scrolling while the
 * pointer nears its top or bottom edge. A drag in progress keeps the browser's text
 * selection and touch scrolling from starting.
 */
export function pointerDrag(options: PointerDragOptions): Attachment<HTMLElement> {
	const {
		handle = false,
		mouseOnly = false,
		threshold = 4,
		longPressDelay = 500,
		edge = 32
	} = options;
	return (element) => {
		let pointer: number | null = null;
		let start: DragPoint = { x: 0, y: 0 };
		let last: DragPoint = { x: 0, y: 0 };
		let dragging = false;
		let timer: ReturnType<typeof setTimeout> | undefined;
		let frame = 0;
		/** Whether the next click ends a drag and is dropped. */
		let suppressClick = false;

		const reset = () => {
			clearTimeout(timer);
			cancelAnimationFrame(frame);
			frame = 0;
			if (pointer !== null && element.hasPointerCapture(pointer))
				element.releasePointerCapture(pointer);
			pointer = null;
			dragging = false;
			document.removeEventListener('keydown', onKeyDown, true);
			document.removeEventListener('pointermove', onPointerMove, true);
			document.removeEventListener('pointerup', onPointerUp, true);
			document.removeEventListener('pointercancel', onPointerCancel, true);
		};

		const begin = () => {
			if (pointer === null || dragging) return;
			if (options.onStart(start) === false) {
				reset();
				return;
			}
			dragging = true;
			element.setPointerCapture(pointer);
			document.addEventListener('keydown', onKeyDown, true);
			options.onMove(last);
			scrollNearEdges();
		};

		/** Scrolls `scroller` while the pointer is near its top or bottom edge, faster nearer it. */
		const scrollNearEdges = () => {
			cancelAnimationFrame(frame);
			const scroller = options.scroller?.();
			if (!dragging || !scroller) return;
			const box = scroller.getBoundingClientRect();
			const zone = Math.min(edge, box.height / 4);
			let speed = 0;
			if (last.y < box.top + zone) speed = -Math.ceil((box.top + zone - last.y) / 4);
			else if (last.y > box.bottom - zone)
				speed = Math.ceil((last.y - (box.bottom - zone)) / 4);
			if (speed === 0) return;
			const before = scroller.scrollTop;
			scroller.scrollTop += speed;
			if (scroller.scrollTop !== before) options.onMove(last);
			frame = requestAnimationFrame(scrollNearEdges);
		};

		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key !== 'Escape' || !dragging) return;
			event.preventDefault();
			event.stopPropagation();
			reset();
			options.onCancel();
		};

		const onPointerDown = (event: PointerEvent) => {
			if (event.button !== 0 || pointer !== null) return;
			if (mouseOnly && event.pointerType !== 'mouse') return;
			pointer = event.pointerId;
			start = last = { x: event.clientX, y: event.clientY };
			// The pointer can leave the element before the drag starts, so the document follows it.
			document.addEventListener('pointermove', onPointerMove, true);
			document.addEventListener('pointerup', onPointerUp, true);
			document.addEventListener('pointercancel', onPointerCancel, true);
			if (!handle && event.pointerType !== 'mouse') {
				timer = setTimeout(begin, longPressDelay);
			}
		};

		const onPointerMove = (event: PointerEvent) => {
			if (event.pointerId !== pointer) return;
			last = { x: event.clientX, y: event.clientY };
			if (dragging) {
				event.preventDefault();
				options.onMove(last);
				scrollNearEdges();
				return;
			}
			const moved = Math.hypot(last.x - start.x, last.y - start.y);
			if (handle || event.pointerType === 'mouse') {
				if (moved > threshold) begin();
			} else if (moved > 10) {
				// A touch that moves before the long press scrolls instead.
				reset();
			}
		};

		const onPointerUp = (event: PointerEvent) => {
			if (event.pointerId !== pointer) return;
			const dropped = dragging;
			last = { x: event.clientX, y: event.clientY };
			reset();
			if (!dropped) return;
			// The click that ends a drag doesn't activate the element.
			suppressClick = true;
			setTimeout(() => (suppressClick = false), 0);
			options.onDrop(last);
		};

		const onPointerCancel = (event: PointerEvent) => {
			if (event.pointerId !== pointer) return;
			const cancelled = dragging;
			reset();
			if (cancelled) options.onCancel();
		};

		/** Keeps a drag from also selecting text or scrolling a touch screen. */
		const onTouchMove = (event: TouchEvent) => {
			if (dragging) event.preventDefault();
		};
		const onSelectStart = (event: Event) => {
			if (dragging) event.preventDefault();
		};
		/** Drops the click that ends a drag. */
		const onClickCapture = (event: MouseEvent) => {
			if (!suppressClick) return;
			suppressClick = false;
			event.preventDefault();
			event.stopPropagation();
		};

		element.addEventListener('pointerdown', onPointerDown);
		element.addEventListener('lostpointercapture', onPointerCancel);
		element.addEventListener('touchmove', onTouchMove, { passive: false });
		element.addEventListener('selectstart', onSelectStart);
		element.addEventListener('click', onClickCapture, true);
		return () => {
			const cancelled = dragging;
			reset();
			if (cancelled) options.onCancel();
			element.removeEventListener('pointerdown', onPointerDown);
			element.removeEventListener('lostpointercapture', onPointerCancel);
			element.removeEventListener('touchmove', onTouchMove);
			element.removeEventListener('selectstart', onSelectStart);
			element.removeEventListener('click', onClickCapture, true);
		};
	};
}
