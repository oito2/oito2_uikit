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

import { EditorSelection, RangeSetBuilder, type Extension } from '@codemirror/state';
import {
	Decoration,
	EditorView,
	GutterMarker,
	gutter,
	highlightActiveLineGutter,
	lineNumbers
} from '@codemirror/view';
import { mount, unmount } from 'svelte';
import LineMarkerIcon from './LineMarkerIcon.svelte';
import type { LineMarker } from './line-marker.js';

/** The fonts of the code: JetBrains Mono when the app loads it, then the system monospace fonts. */
const codeFonts =
	"'JetBrains Mono', 'Cascadia Code', 'Fira Code', 'Ubuntu Mono', 'DejaVu Sans Mono', 'Noto Sans Mono', 'Liberation Mono', Consolas, Menlo, monospace";

/** The look of the editor inside its frame, in the colors of the enclosing theme. */
export const editorTheme: Extension = EditorView.theme({
	'&': {
		height: 'var(--oito2-code-editor-height, 100%)',
		backgroundColor: 'transparent',
		color: 'var(--oito2-syntax-foreground)',
		fontSize: 'var(--oito2-code-editor-font-size)'
	},
	'&.cm-focused': { outline: 'none' },
	'.cm-scroller': {
		fontFamily: codeFonts,
		lineHeight: 'var(--oito2-code-editor-line-height)',
		minHeight: 'var(--oito2-code-editor-min-height, auto)',
		maxHeight: 'var(--oito2-code-editor-max-height, none)'
	},
	'.cm-content': {
		padding: 'var(--oito2-space-sm) 0',
		caretColor: 'var(--oito2-color-primary-text)',
		tabSize: '4'
	},
	'.cm-line': { padding: '0 var(--oito2-space-md)' },
	'.cm-content ::selection, .cm-line::selection': {
		backgroundColor: 'color-mix(in srgb, var(--oito2-color-primary) 35%, transparent)'
	},
	'.cm-gutters': {
		backgroundColor: 'transparent',
		color: 'var(--oito2-syntax-comment)',
		border: 'none',
		paddingInlineStart: 'var(--oito2-space-sm)'
	},
	'.cm-lineNumbers .cm-gutterElement': {
		minWidth: '2ch',
		padding: '0 0 0 var(--oito2-space-xs)',
		cursor: 'pointer'
	},
	'.cm-activeLineGutter': {
		backgroundColor: 'transparent',
		color: 'var(--oito2-syntax-foreground)'
	},
	'.oito2-code-editor-markers': { width: '18px' },
	'.oito2-code-editor-markers .cm-gutterElement': {
		display: 'flex',
		justifyContent: 'center'
	},
	// The primary color at highlightedLineOpacity (14%), which themes keep syntax colors readable on.
	'.oito2-code-editor-highlighted': {
		backgroundColor: 'color-mix(in srgb, var(--oito2-color-primary) 14%, transparent)',
		boxShadow: 'inset 3px 0 0 var(--oito2-color-primary-text)'
	}
});

/** Hides the caret of a read-only editor, whose text can still be selected. */
export const hiddenCaret: Extension = EditorView.theme({
	'.cm-content': { caretColor: 'transparent' }
});

/** Line numbers in the gutter; a press on a number selects its line. */
export function lineNumberGutter(): Extension {
	return [
		lineNumbers({
			domEventHandlers: {
				mousedown(view, line, event) {
					if ((event as MouseEvent).button !== 0) return false;
					const end = Math.min(line.to + 1, view.state.doc.length);
					view.dispatch({ selection: EditorSelection.single(line.from, end) });
					view.focus();
					return true;
				}
			}
		}),
		highlightActiveLineGutter()
	];
}

/** Returns the lines `lines`, counted from 1, drawn on a tint of the primary color with a bar. */
export function highlightedLinesOf(lines: readonly number[]): Extension {
	if (lines.length === 0) return [];
	const decoration = Decoration.line({ class: 'oito2-code-editor-highlighted' });
	const sorted = [...new Set(lines)].filter((line) => Number.isInteger(line) && line >= 1);
	sorted.sort((a, b) => a - b);
	return EditorView.decorations.compute(['doc'], (state) => {
		const builder = new RangeSetBuilder<Decoration>();
		for (const line of sorted) {
			if (line > state.doc.lines) break;
			const from = state.doc.line(line).from;
			builder.add(from, from, decoration);
		}
		return builder.finish();
	});
}

/** The Svelte apps mounted into marker elements, so they can be unmounted with them. */
const mounted = new WeakMap<Node, ReturnType<typeof mount>>();

/** A marker icon in the gutter, rendered by `LineMarkerIcon` with the contexts of the editor. */
class MarkerView extends GutterMarker {
	constructor(
		readonly marker: LineMarker,
		readonly context: Map<unknown, unknown>
	) {
		super();
	}

	override eq(other: GutterMarker): boolean {
		return (
			other instanceof MarkerView &&
			other.marker.type === this.marker.type &&
			other.marker.message === this.marker.message
		);
	}

	override toDOM(): Node {
		const dom = document.createElement('span');
		dom.className = 'oito2-code-editor-marker';
		mounted.set(
			dom,
			mount(LineMarkerIcon, {
				target: dom,
				props: { marker: this.marker },
				context: this.context
			})
		);
		return dom;
	}

	override destroy(dom: Node): void {
		const app = mounted.get(dom);
		if (!app) return;
		mounted.delete(dom);
		void unmount(app);
	}
}

/**
 * Returns a gutter with the icon of every marker of `markers` beside its line, each
 * rendered with the Svelte contexts `context`, or nothing when there are no markers.
 */
export function markerGutterOf(
	markers: readonly [line: number, marker: LineMarker][],
	context: Map<unknown, unknown>
): Extension {
	if (markers.length === 0) return [];
	const views = markers.map(([line, marker]) => [line, new MarkerView(marker, context)] as const);
	return gutter({
		class: 'oito2-code-editor-markers',
		markers: (view) => {
			const builder = new RangeSetBuilder<GutterMarker>();
			for (const [line, marker] of views) {
				if (line > view.state.doc.lines) break;
				const from = view.state.doc.line(line).from;
				builder.add(from, from, marker);
			}
			return builder.finish();
		}
	});
}

/** The elements that the Tab key reaches, in document order. */
const tabbableSelector =
	'a[href], button, input, select, textarea, [tabindex], [contenteditable="true"]';

/**
 * Moves the keyboard focus from the editor of `view` to the next (`step` 1) or previous
 * (`step` -1) element the Tab key reaches outside it. Returns true, so the key does nothing
 * else even when there is no such element.
 */
export function moveFocusOut(view: EditorView, step: 1 | -1): boolean {
	const all = [...document.querySelectorAll<HTMLElement>(tabbableSelector)].filter(
		(element) =>
			element === view.contentDOM ||
			(!view.dom.contains(element) &&
				element.tabIndex >= 0 &&
				!(element as HTMLButtonElement).disabled &&
				!element.closest('[inert]') &&
				element.getClientRects().length > 0)
	);
	all[all.indexOf(view.contentDOM) + step]?.focus();
	return true;
}
