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
  The keyboard shortcuts of `commands`, grouped by `Command.group` ("General" for the
  commands without one) under a search field, in two columns from 600 pixels wide. Only
  commands with a shortcut are listed; disabled ones show dimmed.

  The search matches every typed word, ignoring case and accents, against the label,
  description, group, keywords and shortcuts, key names included, and highlights the
  matches. Up and Down move between the search field and the rows, and Tab goes through
  them too. Escape in the search field clears it, then calls `onEscape`; Escape on a row
  closes an enclosing dialog. Assistive technologies read each row as its label and
  shortcuts, such as "Open, shortcut Ctrl+O", with the description after it.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { foldText } from '../../collections/text-folding.js';
	import { useSystemSettings } from '../../foundation/system-scope.js';
	import { useLocale } from '../../l10n/locale.js';
	import { shortcutsOf, useCommands, type Command } from '../../shortcuts/commands.js';
	import HighlightedText from '../text/HighlightedText.svelte';
	import SearchField from '../text/SearchField.svelte';
	import ShortcutLabel from './ShortcutLabel.svelte';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/**
		 * The commands to list; the commands available where the view is, disabled ones
		 * included, by default. Commands without a shortcut are left out.
		 */
		commands?: readonly Command[];
		/** Whether the search field takes the focus when the view is shown. Defaults to false. */
		autofocus?: boolean;
		/** Called when Escape is pressed in the empty search field. */
		onEscape?: () => void;
		/** The element. */
		ref?: HTMLDivElement | null;
	}

	let {
		commands,
		autofocus = false,
		onEscape,
		ref = $bindable(null),
		class: className,
		...rest
	}: Props = $props();

	/** The width from which the groups split into two columns, in pixels. */
	const wideWidth = 600;

	const id = $props.id();
	const locale = useLocale();
	const system = useSystemSettings();
	const available = useCommands();
	let os = $derived(system.current.platform.os);
	let query = $state('');
	let width = $state(0);
	let search: HTMLInputElement | null = $state(null);

	interface Entry {
		readonly command: Command;
		readonly labels: string[];
		readonly text: string;
	}

	/** The listed commands with their shortcut labels and their folded searchable text. */
	let entries: Entry[] = $derived(
		(commands ?? available.all).flatMap((command) => {
			const shortcuts = shortcutsOf(command);
			if (shortcuts.length === 0) return [];
			const labels = shortcuts.map((shortcut) => shortcut.label(os));
			const text = foldText(
				[
					command.label,
					command.description ?? '',
					command.group ?? '',
					...(command.keywords ?? []),
					...labels,
					...shortcuts.flatMap((shortcut) =>
						shortcut.chords.flatMap((chord) => chord.parts(os))
					)
				].join(' ')
			);
			return [{ command, labels, text }];
		})
	);
	let words = $derived(
		foldText(query)
			.split(/\s+/)
			.filter((word) => word !== '')
	);
	let matches = $derived(
		entries.filter((entry) => words.every((word) => entry.text.includes(word)))
	);

	/** The headings and rows in reading order; a heading has no entry. */
	let items = $derived.by(() => {
		const groups: { group: string | null; list: Entry[] }[] = [];
		for (const entry of matches) {
			const group = entry.command.group ?? null;
			let found = groups.find((each) => each.group === group);
			if (!found) groups.push((found = { group, list: [] }));
			found.list.push(entry);
		}
		return groups.flatMap(({ group, list }) => [
			{ heading: group ?? locale.strings.generalShortcuts, entry: null },
			...list.map((entry) => ({ heading: null, entry }))
		]);
	});

	/**
	 * The items split in two columns when the view is wide: at the group boundary nearest the
	 * middle, or in the middle of the rows of a single group.
	 */
	let columns = $derived.by(() => {
		if (width < wideWidth || items.length < 2) return [items];
		let split = Math.floor((items.length + 1) / 2);
		const boundaries = items.flatMap((item, i) => (i > 0 && item.entry === null ? [i] : []));
		if (boundaries.length > 0)
			split = boundaries.reduce((a, b) =>
				Math.abs(2 * a - items.length) <= Math.abs(2 * b - items.length) ? a : b
			);
		return [items.slice(0, split), items.slice(split)];
	});

	// Focuses the search field when the view first shows, with `autofocus`.
	$effect(() => {
		if (autofocus) search?.focus();
	});

	/** Moves the focus `step` rows down, or up when negative; from the search field to the first row and back. */
	function move(step: number): boolean {
		const rows = [...(ref?.querySelectorAll<HTMLElement>('[data-shortcut-row]') ?? [])];
		const current = rows.findIndex((row) => row === document.activeElement);
		if (current < 0) {
			if (step < 0 || rows.length === 0 || document.activeElement !== search) return false;
			rows[0]?.focus();
			return true;
		}
		const next = current + step;
		if (next < 0) search?.focus();
		else rows[next]?.focus();
		return true;
	}
</script>

<div
	bind:this={ref}
	bind:clientWidth={width}
	class={['oito2-shortcuts-help', className]}
	onkeydown={(event) => {
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
		if (move(event.key === 'ArrowDown' ? 1 : -1)) event.preventDefault();
	}}
	role="presentation"
	{...rest}
>
	<div class="oito2-shortcuts-help-search">
		<SearchField
			bind:value={query}
			bind:ref={search}
			placeholder={locale.strings.searchShortcutsHint}
			aria-label={locale.strings.searchShortcutsHint}
			data-autofocus={autofocus ? '' : undefined}
			{onEscape}
		/>
	</div>
	{#if matches.length === 0}
		<p class="oito2-shortcuts-help-empty" role="status">{locale.strings.noShortcutsFound}</p>
	{:else}
		<div class="oito2-shortcuts-help-columns" data-wide={columns.length > 1 ? '' : undefined}>
			{#each columns as column, c (c)}
				<div class="oito2-shortcuts-help-column">
					{#each column as item, i (item.entry?.command.id ?? `heading-${item.heading}-${i}`)}
						{#if item.entry === null}
							<h3 class="oito2-shortcuts-help-heading">{item.heading}</h3>
						{:else}
							{@const command = item.entry.command}
							{@const enabled = command.enabled ?? true}
							<!-- A row is a stop of the keyboard: it takes the focus so its shortcut is read. -->
							<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
							<div
								class="oito2-shortcuts-help-row"
								tabindex="0"
								role="group"
								aria-label={locale.strings.shortcutEntry(
									command.label,
									item.entry.labels
								)}
								aria-describedby={command.description
									? `${id}-${command.id}-description`
									: undefined}
								aria-disabled={enabled ? undefined : true}
								data-shortcut-row=""
								data-disabled={enabled ? undefined : ''}
								onfocus={(event) =>
									event.currentTarget.scrollIntoView({ block: 'nearest' })}
							>
								<span class="oito2-shortcuts-help-text">
									<span class="oito2-shortcuts-help-label">
										<HighlightedText text={command.label} {query} />
									</span>
									{#if command.description}
										<span
											class="oito2-shortcuts-help-description"
											id="{id}-{command.id}-description"
										>
											<HighlightedText text={command.description} {query} />
										</span>
									{/if}
								</span>
								<span class="oito2-shortcuts-help-keys" aria-hidden="true">
									{#each shortcutsOf(command) as shortcut, k (k)}
										<ShortcutLabel {shortcut} />
									{/each}
								</span>
							</div>
						{/if}
					{/each}
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	@layer oito2 {
		.oito2-shortcuts-help {
			display: flex;
			flex-direction: column;
			min-height: 0;
			color: var(--oito2-color-on-surface);
		}

		.oito2-shortcuts-help-search {
			padding: var(--oito2-space-md);
		}

		.oito2-shortcuts-help-columns {
			display: grid;
			grid-template-columns: minmax(0, 1fr);
			gap: var(--oito2-space-lg);
			min-height: 0;
			overflow-y: auto;
			padding: 0 var(--oito2-space-sm) var(--oito2-space-md);
		}

		.oito2-shortcuts-help-columns[data-wide] {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}

		.oito2-shortcuts-help-heading {
			margin: 0;
			padding: var(--oito2-space-md) var(--oito2-space-md) var(--oito2-space-xs);
			color: var(--oito2-color-on-surface-variant);
			font: var(--oito2-type-title-small);
			letter-spacing: var(--oito2-type-title-small-tracking);
		}

		.oito2-shortcuts-help-row {
			display: flex;
			align-items: center;
			gap: var(--oito2-space-md);
			box-sizing: border-box;
			min-height: var(--oito2-size-min-touch-target);
			padding: var(--oito2-space-xs) var(--oito2-space-md);
			border-radius: var(--oito2-radius-small);
			outline: none;
		}

		.oito2-shortcuts-help-row:focus-visible {
			outline: 2px solid var(--oito2-color-primary-text);
			outline-offset: -2px;
		}

		.oito2-shortcuts-help-row[data-disabled] {
			opacity: 0.5;
		}

		.oito2-shortcuts-help-text {
			display: flex;
			flex: 1;
			flex-direction: column;
			min-width: 0;
		}

		.oito2-shortcuts-help-label {
			font: var(--oito2-type-body-medium);
			letter-spacing: var(--oito2-type-body-medium-tracking);
		}

		.oito2-shortcuts-help-description {
			color: var(--oito2-color-on-surface-variant);
			font: var(--oito2-type-body-small);
			letter-spacing: var(--oito2-type-body-small-tracking);
		}

		.oito2-shortcuts-help-keys {
			display: flex;
			flex-wrap: wrap;
			justify-content: flex-end;
			gap: 2px var(--oito2-space-sm);
			max-width: 220px;
		}

		.oito2-shortcuts-help-empty {
			margin: 0;
			padding: var(--oito2-space-xl);
			color: var(--oito2-color-on-surface-variant);
			text-align: center;
		}
	}
</style>
