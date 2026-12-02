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

import { RangeSetBuilder, StateEffect, type Extension, type Text } from '@codemirror/state';
import {
	Decoration,
	ViewPlugin,
	type DecorationSet,
	type EditorView,
	type ViewUpdate
} from '@codemirror/view';
import {
	highlightedCodeOf,
	tokenizeInBackground,
	type Highlighter,
	type HighlightTokens,
	type SyntaxRun
} from '@oito2/ui-syntax';

/** The options of `syntaxHighlighting`. */
export interface SyntaxHighlightingOptions {
	/** The highlighter that tokenizes the code. */
	readonly highlighter: Highlighter;
	/** The language name or alias; `null` or an unregistered name leaves the code plain. */
	readonly language: string | null;
	/** The longest code, in UTF-16 code units, that is highlighted. */
	readonly maxHighlightLength: number;
	/** The longest code, in UTF-16 code units, that is tokenized on the UI thread. */
	readonly backgroundHighlightLength: number;
	/** The pause after an edit, in milliseconds, before longer code is tokenized again. */
	readonly delay?: number;
}

/** Tells the editor that tokens arrived from the background, so it draws them. */
const tokensArrived = StateEffect.define<null>();

/** The mark of every colored run, by palette role and style. */
const marks = new Map<string, Decoration>();

/** Returns the mark that colors `run`, or `null` for plain foreground text. */
function markOf(run: SyntaxRun): Decoration | null {
	if (run.role === 'foreground' && !run.italic && !run.bold) return null;
	const key = `${run.role}:${run.italic}:${run.bold}`;
	let mark = marks.get(key);
	if (!mark) {
		let style = `color: var(--oito2-syntax-${run.role})`;
		if (run.italic) style += '; font-style: italic';
		if (run.bold) style += '; font-weight: 700';
		mark = Decoration.mark({ attributes: { style } });
		marks.set(key, mark);
	}
	return mark;
}

/** Returns the marks that color the runs of `tokens`. */
function decorationsOf(tokens: HighlightTokens): DecorationSet {
	const builder = new RangeSetBuilder<Decoration>();
	let from = 0;
	for (const run of highlightedCodeOf(tokens).runs) {
		const to = from + run.text.length;
		const mark = markOf(run);
		if (mark && to > from) builder.add(from, to, mark);
		from = to;
	}
	return builder.finish();
}

/**
 * Colors the code of an editor with the `--oito2-syntax-*` roles of the enclosing theme,
 * through the highlight.js grammars of `options.highlighter`.
 *
 * Code up to `backgroundHighlightLength` is tokenized on every edit; longer code, up to
 * `maxHighlightLength`, is tokenized off the UI thread once the edits pause for `delay`
 * milliseconds (150 by default), keeping the earlier colors moved along with the edits
 * meanwhile; longer code still stays plain.
 */
export function syntaxHighlighting(options: SyntaxHighlightingOptions): Extension {
	const { highlighter, language, maxHighlightLength, backgroundHighlightLength } = options;
	const delay = options.delay ?? 150;
	const supported = language != null && highlighter.supports(language);

	return ViewPlugin.fromClass(
		class {
			decorations: DecorationSet = Decoration.none;
			#generation = 0;
			#timer: ReturnType<typeof setTimeout> | undefined;
			#destroyed = false;

			constructor(readonly view: EditorView) {
				this.#highlight(view.state.doc, 0);
			}

			update(update: ViewUpdate) {
				if (!update.docChanged) return;
				this.decorations = this.decorations.map(update.changes);
				this.#highlight(update.state.doc, delay);
			}

			destroy() {
				this.#destroyed = true;
				clearTimeout(this.#timer);
			}

			/** Tokenizes `doc` right away, or after `wait` milliseconds off the UI thread. */
			#highlight(doc: Text, wait: number) {
				const generation = ++this.#generation;
				clearTimeout(this.#timer);
				if (!supported || doc.length > maxHighlightLength) {
					this.decorations = Decoration.none;
					return;
				}
				if (doc.length <= backgroundHighlightLength) {
					const tokens = highlighter.tokenize(doc.toString(), { language });
					this.decorations = tokens ? decorationsOf(tokens) : Decoration.none;
					return;
				}
				this.#timer = setTimeout(() => {
					tokenizeInBackground(highlighter, doc.toString(), { language }).then(
						(tokens) => {
							if (this.#destroyed || generation !== this.#generation) return;
							this.decorations = tokens ? decorationsOf(tokens) : Decoration.none;
							this.view.dispatch({ effects: tokensArrived.of(null) });
						},
						(error: unknown) => {
							if (this.#destroyed || generation !== this.#generation) return;
							console.error(
								'oito2: could not highlight the code in the background',
								error
							);
						}
					);
				}, wait);
			}
		},
		{ decorations: (plugin) => plugin.decorations }
	);
}
