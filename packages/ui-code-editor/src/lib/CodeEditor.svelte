<!--
  Copyright (C) 2026  OITO2

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU General Public License for more details.

  You should have received a copy of the GNU General Public License
  along with this program.  If not, see <https://www.gnu.org/licenses/>.
-->

<!--
  @component
  An editable code field built on CodeMirror 6, colored with the `--oito2-syntax-*` roles of
  the enclosing theme through the highlight.js grammars of `@oito2/ui-syntax`, with line
  numbers, highlighted lines and line markers. Bind `value`, or set `defaultValue` and
  listen to `onValueChange`, which is called with the whole text after every edit.

  It brings undo and redo, indentation with Tab and Shift+Tab, moving lines with Alt and the
  arrows and the usual cursor and selection keys. Find, replace and save are left to the
  app, so Ctrl+F and Ctrl+S reach the elements around the editor. Since Tab indents,
  Ctrl+Tab and Ctrl+Shift+Tab move the focus to the next and previous elements.

  The code is laid out left to right in every locale, at 13px times the text scale, in
  JetBrains Mono when the app imports `@oito2/ui-syntax/fonts.css`; long lines scroll
  horizontally. With neither `minLines` nor `maxLines`, the editor fills the height of its
  parent; otherwise it is as tall as its lines, from `minLines` to `maxLines`, and scrolls
  beyond that.

  Code up to `backgroundHighlightLength` (5 000) UTF-16 code units is highlighted on every
  edit; longer code, up to `maxHighlightLength` (20 000), is highlighted off the UI thread
  once the edits pause; longer code still stays plain text. Only the lines near the visible
  area are in the document, so assistive technologies read those, not the whole file.
-->
<script lang="ts">
	import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
	import { Annotation, Compartment, EditorState, type Extension } from '@codemirror/state';
	import { EditorView, keymap } from '@codemirror/view';
	import { infoTypeLabel, useLocale } from '@oito2/ui';
	import {
		Highlighter,
		defaultBackgroundHighlightLength,
		defaultMaxHighlightLength
	} from '@oito2/ui-syntax';
	import { getAllContexts, untrack } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import {
		editorTheme,
		hiddenCaret,
		highlightedLinesOf,
		lineNumberGutter,
		markerGutterOf,
		moveFocusOut
	} from './editor-extensions.js';
	import { lineMarkerInfoType, markersInRange, type LineMarkers } from './line-marker.js';
	import { syntaxHighlighting } from './syntax-highlighting.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'dir'> {
		/** The code. */
		value?: string;
		/** The code of an uncontrolled editor at first. Defaults to an empty string. */
		defaultValue?: string;
		/** Called with the whole code after every edit; selection changes don't call it. */
		onValueChange?: (value: string) => void;
		/** The language name or alias, such as `ts` or `gitignore`; missing or unregistered shows plain text. */
		language?: string | null;
		/** The highlighter whose languages `language` is looked up in; defaults to `Highlighter.instance`. */
		highlighter?: Highlighter;
		/** Whether the code can't be changed; it can still be selected and copied. */
		readOnly?: boolean;
		/** Whether line numbers show in the gutter. Defaults to true. */
		showLineNumbers?: boolean;
		/**
		 * The lines drawn on a tint of the primary color with a bar along their leading edge,
		 * counted from 1; numbers outside the code are ignored.
		 */
		highlightedLines?: Iterable<number>;
		/**
		 * The markers shown in the gutter, by line number counted from 1. Each shows its
		 * message as a tooltip, and assistive technologies read them all as the description
		 * of the editor.
		 */
		lineMarkers?: LineMarkers;
		/** The least number of lines the editor is tall. */
		minLines?: number;
		/** The most number of lines the editor is tall before it scrolls. */
		maxLines?: number;
		/** Whether the editor takes the focus when it is first shown. */
		autofocus?: boolean;
		/** The accessible name, such as the file name. Defaults to the localized "Code editor". */
		label?: string;
		/** The longest code, in UTF-16 code units, that is highlighted. Defaults to 20 000. */
		maxHighlightLength?: number;
		/** The longest code, in UTF-16 code units, that is highlighted on every edit. Defaults to 5 000. */
		backgroundHighlightLength?: number;
		/** More CodeMirror extensions, such as search or autocompletion. */
		extensions?: Extension;
		/** The CodeMirror view, once the editor is shown. */
		view?: EditorView | null;
		/** The element around the editor. */
		ref?: HTMLDivElement | null;
	}

	let {
		value = $bindable(),
		defaultValue = '',
		onValueChange,
		language = null,
		highlighter = Highlighter.instance,
		readOnly = false,
		showLineNumbers = true,
		highlightedLines = [],
		lineMarkers = {},
		minLines,
		maxLines,
		autofocus = false,
		label,
		maxHighlightLength = defaultMaxHighlightLength,
		backgroundHighlightLength = defaultBackgroundHighlightLength,
		extensions = [],
		// Only written here, for the parent that binds it.
		// eslint-disable-next-line no-useless-assignment
		view = $bindable(null),
		ref = $bindable(null),
		class: className,
		style,
		...rest
	}: Props = $props();

	const locale = useLocale();
	const context = getAllContexts();
	const descriptionId = $props.id();
	/** Marks the transactions that put `value` into the editor, which don't call `onValueChange`. */
	const fromValue = Annotation.define<boolean>();

	const highlighting = new Compartment();
	const lineHighlights = new Compartment();
	const numbers = new Compartment();
	const markerGutter = new Compartment();
	const editing = new Compartment();
	const attributes = new Compartment();
	const custom = new Compartment();

	let host = $state<HTMLDivElement | null>(null);
	let editor = $state.raw<EditorView | null>(null);
	/** The code the editor holds as last reported or received. */
	let text = untrack(() => value ?? defaultValue);
	let lineCount = $state(untrack(() => text.split('\n').length));

	let markers = $derived(markersInRange(lineMarkers, lineCount));
	let descriptions = $derived(
		markers.map(([line, marker]) =>
			locale.strings.lineMessage(
				line,
				infoTypeLabel(lineMarkerInfoType(marker.type), locale.strings),
				marker.message
			)
		)
	);

	// Creates the editor once the element is there; the props fill its compartments below.
	$effect(() => {
		const parent = host;
		if (!parent) return;
		const created = untrack(
			() =>
				new EditorView({
					parent,
					state: EditorState.create({
						doc: text,
						extensions: [
							history(),
							keymap.of([
								{ key: 'Ctrl-Tab', run: (target) => moveFocusOut(target, 1) },
								{
									key: 'Ctrl-Shift-Tab',
									run: (target) => moveFocusOut(target, -1)
								},
								...defaultKeymap,
								...historyKeymap,
								indentWithTab
							]),
							editorTheme,
							markerGutter.of([]),
							numbers.of([]),
							highlighting.of([]),
							lineHighlights.of([]),
							editing.of([]),
							attributes.of([]),
							custom.of([]),
							EditorView.updateListener.of((update) => {
								if (!update.docChanged) return;
								lineCount = update.state.doc.lines;
								if (
									update.transactions.some((transaction) =>
										transaction.annotation(fromValue)
									)
								)
									return;
								text = update.state.doc.toString();
								value = text;
								onValueChange?.(text);
							})
						]
					})
				})
		);
		editor = created;
		view = created;
		if (untrack(() => autofocus)) created.focus();
		return () => {
			created.destroy();
			editor = null;
			view = null;
		};
	});

	// Puts a new `value` into the editor, without calling `onValueChange`.
	$effect(() => {
		const next = value;
		const target = editor;
		if (!target || next === undefined || next === text) return;
		text = next;
		untrack(() => {
			if (target.state.doc.toString() === next) return;
			target.dispatch({
				changes: { from: 0, to: target.state.doc.length, insert: next },
				annotations: fromValue.of(true)
			});
		});
	});

	/** Puts `extension` into `compartment` of the editor, once it exists. */
	function configure(compartment: Compartment, extension: Extension) {
		const target = editor;
		if (!target) return;
		untrack(() => target.dispatch({ effects: compartment.reconfigure(extension) }));
	}

	$effect(() => {
		configure(
			highlighting,
			syntaxHighlighting({
				highlighter,
				language,
				maxHighlightLength,
				backgroundHighlightLength
			})
		);
	});
	$effect(() => {
		configure(lineHighlights, highlightedLinesOf([...highlightedLines]));
	});
	$effect(() => {
		configure(numbers, showLineNumbers ? lineNumberGutter() : []);
	});
	$effect(() => {
		configure(markerGutter, markerGutterOf(markers, context));
	});
	$effect(() => {
		configure(
			editing,
			readOnly ? [EditorState.readOnly.of(true), hiddenCaret] : EditorState.readOnly.of(false)
		);
	});
	$effect(() => {
		const contentAttributes: Record<string, string> = {
			role: 'textbox',
			'aria-multiline': 'true',
			'aria-label': label ?? locale.strings.codeEditor
		};
		if (readOnly) contentAttributes['aria-readonly'] = 'true';
		if (descriptions.length > 0) contentAttributes['aria-describedby'] = descriptionId;
		configure(attributes, EditorView.contentAttributes.of(contentAttributes));
	});
	$effect(() => {
		configure(custom, extensions);
	});

	/** The height of `lines` lines of code, with the padding above and below them. */
	const heightOf = (lines: number) =>
		`calc(${lines} * var(--oito2-code-editor-line-height) + 2 * var(--oito2-space-sm))`;
</script>

<div
	bind:this={ref}
	class={['oito2-code-editor', className]}
	dir="ltr"
	data-read-only={readOnly ? '' : undefined}
	style:--oito2-code-editor-height={minLines != null || maxLines != null ? 'auto' : undefined}
	style:--oito2-code-editor-min-height={minLines != null ? heightOf(minLines) : undefined}
	style:--oito2-code-editor-max-height={maxLines != null ? heightOf(maxLines) : undefined}
	{style}
	{...rest}
>
	<div class="oito2-code-editor-host" bind:this={host}></div>
	{#if descriptions.length > 0}
		<ul id={descriptionId} class="oito2-code-editor-descriptions" hidden>
			{#each descriptions as description, index (index)}
				<li>{description}</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	@layer oito2 {
		.oito2-code-editor {
			--oito2-code-editor-font-size: calc(13px * var(--oito2-text-scale, 1));
			--oito2-code-editor-line-height: calc(var(--oito2-code-editor-font-size) * 1.45);
			display: flex;
			flex-direction: column;
			box-sizing: border-box;
			min-width: 0;
			height: var(--oito2-code-editor-height, 100%);
			overflow: hidden;
			border: 1px solid var(--oito2-color-outline);
			border-radius: var(--oito2-radius-medium);
			background: var(--oito2-color-surface-container);
			color: var(--oito2-syntax-foreground);
		}

		/* The focused outline is 2 pixels: the border plus an inner ring of the same color. */
		.oito2-code-editor:focus-within {
			border-color: var(--oito2-color-primary-text);
			box-shadow: inset 0 0 0 1px var(--oito2-color-primary-text);
		}

		.oito2-code-editor-host {
			display: flex;
			flex-direction: column;
			flex: 1;
			min-height: 0;
		}
	}
</style>
