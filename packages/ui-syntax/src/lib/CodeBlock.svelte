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
  A read-only block of highlighted code on the container surface, with optional line
  numbers, highlighted lines and a copy button. The text can be selected; long lines scroll
  horizontally instead of wrapping, and the scrolling area takes the keyboard focus so the
  arrow keys scroll it.

  Highlighting depends on the length of the code, in UTF-16 code units: up to
  `backgroundHighlightLength` (5 000) it is highlighted right away; longer code, up to
  `maxHighlightLength` (20 000), shows first as plain text with an "Applying syntax
  highlighting…" notice, announced once, while a Web Worker tokenizes it; longer code still
  stays plain text. The worker serves the shared `Highlighter.instance`; another highlighter
  tokenizes on the UI thread once the plain text has painted.

  The colors come from the `--oito2-syntax-*` roles of the enclosing `ThemeProvider`, so a
  theme change recolors the code without tokenizing it again. The code uses JetBrains Mono
  when the app imports `@oito2/ui-syntax/fonts.css`, and the system monospace fonts
  otherwise.
-->
<script lang="ts">
	import { CircularProgress, CopyButton, useLocale } from '@oito2/ui';
	import type { HTMLAttributes } from 'svelte/elements';
	import { tokenizeInBackground } from './background-highlight.js';
	import {
		defaultBackgroundHighlightLength,
		defaultMaxHighlightLength
	} from './code-block-limits.js';
	import {
		Highlighter,
		highlightedCodeOf,
		type HighlightedCode,
		type HighlightTokens
	} from './highlighter.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** The source code. */
		code: string;
		/** The language name or alias, such as `ts`; missing or unregistered shows plain text. */
		language?: string | null;
		/** Whether a missing `language` is guessed among the registered ones. */
		autoDetect?: boolean;
		/**
		 * Called with the language `autoDetect` picked for the code, or `null` when none
		 * matched, each time the code is highlighted.
		 */
		onLanguageDetected?: (language: string | null) => void;
		/** The highlighter; defaults to `Highlighter.instance`. */
		highlighter?: Highlighter;
		/** Whether line numbers show. */
		showLineNumbers?: boolean;
		/**
		 * The lines drawn on a tint of the primary color with a bar along their leading
		 * edge, counted from 1; numbers outside the code are ignored. The tint is decoration
		 * only, so assistive technologies read the code unchanged.
		 */
		highlightedLines?: Iterable<number>;
		/** Whether the copy button shows. Defaults to true. */
		showCopyButton?: boolean;
		/**
		 * The longest code, in UTF-16 code units, that is highlighted; longer code shows as
		 * plain text in the foreground color. Defaults to `defaultMaxHighlightLength` (20 000).
		 */
		maxHighlightLength?: number;
		/**
		 * The longest code, in UTF-16 code units, that is highlighted on the UI thread;
		 * longer code, up to `maxHighlightLength`, shows as plain text with a notice while it
		 * is highlighted in the background. Defaults to `defaultBackgroundHighlightLength`
		 * (5 000); a value of `maxHighlightLength` or more highlights everything right away.
		 */
		backgroundHighlightLength?: number;
		/**
		 * The accessible name of the code area, such as the file name. Defaults to the
		 * localized "Code".
		 */
		label?: string;
		/** The element. */
		ref?: HTMLDivElement | null;
	}

	let {
		code,
		language = null,
		autoDetect = false,
		onLanguageDetected,
		highlighter = Highlighter.instance,
		showLineNumbers = false,
		highlightedLines = [],
		showCopyButton = true,
		maxHighlightLength = defaultMaxHighlightLength,
		backgroundHighlightLength = defaultBackgroundHighlightLength,
		label,
		ref = $bindable(null),
		class: className,
		...rest
	}: Props = $props();

	const locale = useLocale();

	/** The code as one plain run, shown while it is too long or its tokens are pending. */
	let plain: HighlightedCode = $derived({
		language: null,
		runs:
			code === ''
				? []
				: [{ text: code, scope: null, role: 'foreground', italic: false, bold: false }]
	});
	/** Whether the code is too long to be highlighted at all. */
	let tooLong = $derived(code.length > maxHighlightLength);
	/** Whether the code is highlighted off the UI thread: long, but not too long, with a language to use. */
	let inBackground = $derived(
		!tooLong &&
			code.length > backgroundHighlightLength &&
			(language != null ? highlighter.supports(language) : autoDetect)
	);
	/** The inputs of the background tokens; a new object whenever one of them changes. */
	let job = $derived({ code, language, autoDetect, highlighter });
	/** The tokens the background returned for `job`, or `null` when it failed. */
	let finished = $state.raw<{ job: object; tokens: HighlightTokens | null } | null>(null);
	/** Whether the background tokens of the current code are still pending. */
	let pending = $derived(inBackground && finished?.job !== job);

	// Asks for the background tokens of the code; a result that arrives after the code,
	// language or highlighter changed, or after the block is gone, is dropped.
	$effect(() => {
		if (!inBackground) return;
		const current = job;
		let dropped = false;
		tokenizeInBackground(current.highlighter, current.code, {
			language: current.language,
			autoDetect: current.autoDetect
		}).then(
			(tokens) => {
				if (!dropped) finished = { job: current, tokens };
			},
			(error) => {
				if (dropped) return;
				console.error('oito2: could not highlight the code in the background', error);
				finished = { job: current, tokens: null };
			}
		);
		return () => {
			dropped = true;
		};
	});

	let highlighted: HighlightedCode = $derived.by(() => {
		if (tooLong) return plain;
		if (inBackground) {
			const tokens = finished?.job === job ? finished.tokens : null;
			return tokens === null ? plain : highlightedCodeOf(tokens);
		}
		return highlighter.highlight(code, { language, autoDetect });
	});
	// Reports the language the detection picked after each highlight of code without a language.
	$effect(() => {
		if (autoDetect && language == null && !pending) onLanguageDetected?.(highlighted.language);
	});
	/** The number of lines, not counting the empty one after a final line break. */
	let lineCount = $derived(code.replace(/\r?\n$/, '').split('\n').length);
	/** The highlighted line numbers inside the code, without repeats, in order. */
	let lines = $derived(
		[...new Set(highlightedLines)]
			.filter((line) => Number.isInteger(line) && line >= 1 && line <= lineCount)
			.sort((a, b) => a - b)
	);
</script>

<div
	bind:this={ref}
	class={['oito2-code-block', className]}
	data-language={highlighted.language ?? undefined}
	{...rest}
>
	{#if lines.length > 0}
		<div class="oito2-code-block-highlights" aria-hidden="true">
			{#each lines as line (line)}
				<div
					class="oito2-code-block-highlight"
					data-line={line}
					style:top="calc({line - 1} * var(--oito2-code-block-line-height))"
				></div>
			{/each}
		</div>
	{/if}
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		class="oito2-code-block-scroll"
		tabindex="0"
		role="region"
		aria-label={label ?? locale.strings.code}
		data-copy-button={showCopyButton ? '' : undefined}
	>
		{#if showLineNumbers}
			<pre class="oito2-code-block-lines" aria-hidden="true">{Array.from(
					{ length: lineCount },
					(_, i) => i + 1
				).join('\n')}</pre>
		{/if}
		<pre class="oito2-code-block-code"><code
				>{#each highlighted.runs as run, index (index)}{#if run.role === 'foreground' && !run.italic && !run.bold}{run.text}{:else}<span
							style:color="var(--oito2-syntax-{run.role})"
							style:font-style={run.italic ? 'italic' : undefined}
							style:font-weight={run.bold ? 700 : undefined}>{run.text}</span
						>{/if}{/each}</code
			></pre>
	</div>
	{#if showCopyButton}
		<CopyButton text={code} class="oito2-code-block-copy" />
	{/if}
	<!-- Always present, so the notice is announced when it fills in; it ignores the pointer, so the code under it can still be selected. -->
	<div
		class="oito2-code-block-status"
		role="status"
		data-copy-button={showCopyButton ? '' : undefined}
	>
		{#if pending}
			<span class="oito2-code-block-notice">
				<CircularProgress size={12} strokeWidth={2} aria-hidden="true" />
				<span>{locale.strings.applyingSyntaxHighlighting}</span>
			</span>
		{/if}
	</div>
</div>

<style>
	@layer oito2 {
		.oito2-code-block {
			position: relative;
			box-sizing: border-box;
			min-width: 0;
			border: 1px solid var(--oito2-color-outline-variant);
			border-radius: var(--oito2-radius-medium);
			background: var(--oito2-color-surface-container);
			color: var(--oito2-syntax-foreground);
			--oito2-code-block-line-height: calc(13px * 1.45);
		}

		/* The highlighted lines sit under the code, aligned with its first line, across the
		   whole width of the block. */
		.oito2-code-block-highlights {
			position: absolute;
			inset: var(--oito2-space-lg) 0 0;
			overflow: hidden;
			pointer-events: none;
		}

		.oito2-code-block-highlight {
			position: absolute;
			inset-inline: 0;
			box-sizing: border-box;
			height: var(--oito2-code-block-line-height);
			border-inline-start: 3px solid var(--oito2-color-primary-text);
			/* The primary color at highlightedLineOpacity (14%), which themes keep syntax colors readable on. */
			background: color-mix(in srgb, var(--oito2-color-primary) 14%, transparent);
		}

		.oito2-code-block-scroll {
			position: relative;
			display: flex;
			gap: var(--oito2-space-lg);
			overflow-x: auto;
			padding: var(--oito2-space-lg);
			border-radius: inherit;
			outline: none;
		}

		.oito2-code-block-scroll:focus-visible {
			outline: 2px solid var(--oito2-color-primary-text);
			outline-offset: -2px;
		}

		.oito2-code-block-scroll[data-copy-button] {
			padding-inline-end: calc(var(--oito2-space-lg) + var(--oito2-control-height));
		}

		pre {
			margin: 0;
			font-family:
				'JetBrains Mono', 'Cascadia Code', 'Fira Code', 'Ubuntu Mono', 'DejaVu Sans Mono',
				'Noto Sans Mono', 'Liberation Mono', Consolas, Menlo, monospace;
			font-size: 13px;
			line-height: var(--oito2-code-block-line-height);
			tab-size: 4;
			white-space: pre;
		}

		.oito2-code-block-lines {
			flex: none;
			color: var(--oito2-syntax-comment);
			text-align: end;
			user-select: none;
		}

		.oito2-code-block-code {
			flex: 1;
		}

		code {
			font: inherit;
		}

		.oito2-code-block :global(.oito2-code-block-copy) {
			position: absolute;
			top: var(--oito2-space-xs);
			inset-inline-end: var(--oito2-space-xs);
		}

		/* The notice sits in the top end corner, before the copy button when there is one. */
		.oito2-code-block-status {
			position: absolute;
			top: var(--oito2-space-xs);
			inset-inline-end: var(--oito2-space-xs);
			display: flex;
			align-items: center;
			height: var(--oito2-control-height);
			pointer-events: none;
		}

		.oito2-code-block-status[data-copy-button] {
			inset-inline-end: calc(var(--oito2-space-xs) * 2 + var(--oito2-control-height));
		}

		.oito2-code-block-notice {
			display: inline-flex;
			align-items: center;
			gap: var(--oito2-space-xs);
			padding: var(--oito2-space-xs) var(--oito2-space-sm);
			border: 1px solid var(--oito2-color-outline-variant);
			border-radius: 999px;
			background: var(--oito2-color-surface-container-highest);
			color: var(--oito2-color-on-surface-variant);
			font: var(--oito2-type-body-small);
			letter-spacing: var(--oito2-type-body-small-tracking);
			white-space: nowrap;
		}
	}
</style>
