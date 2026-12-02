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
  A path bar: the `items` from the root to the current location, with chevrons that point
  toward the end of the reading direction.

  Every segment but the last is a button that calls `onSelect` with its index; the last one
  is the current location. When the segments don't fit the width, the ones after the first
  collapse into a "…" button, as few as needed, so the last segments stay visible; the
  button opens a menu with the hidden segments. When even the first and the last don't fit,
  the first collapses too and the last one is cut short. Left and Right move the focus
  between the buttons.

  With `onSubmit`, the bar turns into a text field through the edit button at its end or a
  click on its empty area. The field starts with `path`; Enter submits its text to
  `onSubmit`, and Escape or moving the focus away cancels. Bind `value` to follow the text,
  or listen to `onValueChange`.
-->
<script lang="ts">
	import Ellipsis from '@lucide/svelte/icons/ellipsis';
	import Folder from '@lucide/svelte/icons/folder';
	import Pencil from '@lucide/svelte/icons/pencil';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import type { HTMLAttributes } from 'svelte/elements';
	import { Controllable } from '../../internal/controllable.svelte.js';
	import { directionOf, navigationIntent } from '../../internal/keyboard.js';
	import { mergeProps } from '../../internal/merge-props.js';
	import { useLocale } from '../../l10n/locale.js';
	import IconButton from '../button/IconButton.svelte';
	import TextField from '../field/TextField.svelte';
	import type { IconComponent } from '../icon.js';
	import * as Menu from '../menu/menu/index.js';
	import * as Tooltip from '../tooltip/index.js';
	import { breadcrumbPath, type BreadcrumbItem } from './breadcrumb.js';
	import {
		breadcrumbButtonWidth,
		breadcrumbSeparatorWidth,
		collapseBreadcrumb
	} from './breadcrumb-collapse.js';

	interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onSubmit'> {
		/** The segments, from the root to the current location. */
		items: readonly BreadcrumbItem[];
		/** Called with the index of an activated segment; leave it out to make the segments plain text. */
		onSelect?: (index: number) => void;
		/** Called with the text submitted in the edit mode; leave it out to turn the edit mode off. */
		onSubmit?: (text: string) => void;
		/** The text the edit field starts with; defaults to the labels joined by `pathSeparator`. */
		path?: string;
		/** The separator that joins the labels into the default `path`. Defaults to `/`. */
		pathSeparator?: string;
		/** The text of the edit field. */
		value?: string;
		/** The text of an uncontrolled edit field before the first edit. */
		defaultValue?: string;
		/** Called with each new text of the edit field. */
		onValueChange?: (value: string) => void;
		/** The element. */
		ref?: HTMLElement | null;
	}

	let {
		items,
		onSelect,
		onSubmit,
		path,
		pathSeparator = '/',
		value = $bindable(),
		defaultValue = '',
		onValueChange,
		ref = $bindable(null),
		class: className,
		...rest
	}: Props = $props();

	const locale = useLocale();
	const model = new Controllable<string>({
		value: () => value,
		defaultValue: () => defaultValue,
		onChange: (next) => {
			value = next;
			onValueChange?.(next);
		}
	});

	let editing = $state(false);
	let field = $state<HTMLInputElement | null>(null);
	let editButton = $state<HTMLButtonElement | null>(null);
	/** The natural widths of the segments, from the root to the current location. */
	let widths = $state<number[]>([]);
	/** The width of the row of segments. */
	let available = $state(0);

	let collapse = $derived(
		items.length >= 2 && widths.length === items.length && available > 0
			? collapseBreadcrumb(widths, { maxWidth: available })
			: null
	);
	let start = $derived(collapse?.collapsedStart ?? 0);
	let end = $derived(collapse?.collapsedEnd ?? 0);

	/** Measures the natural width of every segment again whenever one changes. */
	const measure: Attachment<HTMLElement> = (node) => {
		const read = () => {
			widths = Array.from(node.children, (child) =>
				Math.ceil(child.getBoundingClientRect().width)
			);
		};
		const resize = new ResizeObserver(read);
		resize.observe(node);
		const mutation = new MutationObserver(read);
		mutation.observe(node, { childList: true, subtree: true, characterData: true });
		read();
		return () => {
			resize.disconnect();
			mutation.disconnect();
		};
	};

	/** Turns the bar into the edit field holding the whole path, selected. */
	async function startEditing() {
		if (!onSubmit || editing) return;
		model.current = path ?? breadcrumbPath(items, pathSeparator);
		editing = true;
		await tick();
		field?.focus();
		field?.select();
	}

	/** Leaves the edit mode, giving the focus back to the edit button when `refocus`. */
	async function stopEditing(refocus: boolean) {
		if (!editing) return;
		editing = false;
		if (!refocus) return;
		await tick();
		editButton?.focus();
	}

	/** Sends the text of the field to `onSubmit` and leaves the edit mode. */
	function submit() {
		const text = model.current;
		void stopEditing(true);
		onSubmit?.(text);
	}

	/** Moves the focus between the buttons with the horizontal arrows, in reading order. */
	function onkeydown(event: KeyboardEvent) {
		if (editing || !ref) return;
		const stops = Array.from(ref.querySelectorAll<HTMLElement>('[data-oito2-breadcrumb-stop]'));
		const index = stops.indexOf(event.target as HTMLElement);
		if (index < 0) return;
		const intent = navigationIntent(event.key, {
			orientation: 'horizontal',
			dir: directionOf(ref)
		});
		if (intent !== 'next' && intent !== 'previous') return;
		const next = stops[index + (intent === 'next' ? 1 : -1)];
		if (!next) return;
		event.preventDefault();
		next.focus();
	}

	/** Starts editing on a click outside the buttons. */
	function onclick(event: MouseEvent) {
		if (!onSubmit || editing) return;
		if ((event.target as Element).closest('button')) return;
		void startEditing();
	}
</script>

{#snippet content(item: BreadcrumbItem)}
	{#if item.icon}<item.icon class="icon" size={16} aria-hidden="true" />{/if}
	<span class="label">{item.label}</span>
{/snippet}

{#snippet separator()}
	<span class="separator" aria-hidden="true"><ChevronRight size={14} /></span>
{/snippet}

<nav
	bind:this={ref}
	aria-label={locale.strings.pathBar}
	class={['oito2-breadcrumb', className]}
	data-editable={onSubmit ? '' : undefined}
	data-editing={editing ? '' : undefined}
	style:--oito2-breadcrumb-separator="{breadcrumbSeparatorWidth}px"
	style:--oito2-breadcrumb-button="{breadcrumbButtonWidth}px"
	{...mergeProps(rest, { onkeydown, onclick })}
>
	{#if editing}
		<TextField
			bind:ref={field}
			bind:value={() => model.current, (next) => (model.current = String(next ?? ''))}
			class="field"
			aria-label={locale.strings.pathBar}
			placeholder={locale.strings.pathBar}
			onkeydown={(event) => {
				if (event.key === 'Enter') {
					event.preventDefault();
					submit();
				} else if (event.key === 'Escape') {
					event.preventDefault();
					event.stopPropagation();
					void stopEditing(true);
				}
			}}
			onblur={() => void stopEditing(false)}
		/>
	{:else}
		<ol class="segments" bind:clientWidth={available}>
			{#each items as item, i (i)}
				{#if collapse && i >= start && i < end}
					{#if i === start}
						<li>
							{#if i > 0}{@render separator()}{/if}
							<Menu.Root>
								<Menu.Trigger>
									{#snippet child({ props: menuProps })}
										<Tooltip.Root>
											<Tooltip.Trigger>
												{#snippet child({ props: tooltipProps })}
													<button
														type="button"
														class="segment overflow"
														data-oito2-touch-target=""
														aria-label={locale.strings.showPathSegments}
														data-oito2-breadcrumb-stop=""
														{...mergeProps(menuProps, tooltipProps)}
													>
														<Ellipsis size={16} aria-hidden="true" />
													</button>
												{/snippet}
											</Tooltip.Trigger>
											<Tooltip.Content
												>{locale.strings.showPathSegments}</Tooltip.Content
											>
										</Tooltip.Root>
									{/snippet}
								</Menu.Trigger>
								<Menu.Content>
									{#each items.slice(start, end) as hidden, j (start + j)}
										<Menu.Item
											icon={hidden.icon ?? (Folder as IconComponent)}
											disabled={!onSelect}
											onSelect={() => onSelect?.(start + j)}
										>
											{hidden.label}
										</Menu.Item>
									{/each}
								</Menu.Content>
							</Menu.Root>
						</li>
					{/if}
				{:else if i === items.length - 1}
					<li class="last">
						{#if i > 0}{@render separator()}{/if}
						<span class="segment current" aria-current="location">
							{@render content(item)}
						</span>
					</li>
				{:else}
					<li>
						{#if i > 0}{@render separator()}{/if}
						{#if onSelect}
							<button
								type="button"
								class="segment"
								data-oito2-touch-target=""
								data-oito2-breadcrumb-stop=""
								onclick={() => onSelect?.(i)}
							>
								{@render content(item)}
							</button>
						{:else}
							<span class="segment">{@render content(item)}</span>
						{/if}
					</li>
				{/if}
			{/each}
		</ol>
		<div class="measure" aria-hidden="true">
			<div class="measure-row" {@attach measure}>
				{#each items as item, i (i)}
					<span class={['segment', i === items.length - 1 && 'current']}>
						{@render content(item)}
					</span>
				{/each}
			</div>
		</div>
		{#if onSubmit}
			<IconButton
				bind:ref={editButton}
				class="edit"
				icon={Pencil as IconComponent}
				label={locale.strings.editPath}
				data-oito2-breadcrumb-stop=""
				onclick={() => void startEditing()}
			/>
		{/if}
	{/if}
</nav>

<style>
	@layer oito2 {
		.oito2-breadcrumb {
			position: relative;
			display: flex;
			align-items: center;
			gap: var(--oito2-space-xs);
			box-sizing: border-box;
			min-width: 0;
			min-height: var(--oito2-control-height);
		}

		[data-editable]:not([data-editing]) {
			cursor: pointer;
		}

		.oito2-breadcrumb :global(.field) {
			flex: 1;
		}

		.segments {
			display: flex;
			flex: 1 1 0;
			align-items: center;
			min-width: 0;
			margin: 0;
			padding: 0;
			list-style: none;
		}

		li {
			display: flex;
			flex: none;
			align-items: center;
		}

		li.last {
			flex: 0 1 auto;
			min-width: 0;
		}

		.separator {
			display: inline-flex;
			flex: none;
			align-items: center;
			justify-content: center;
			width: var(--oito2-breadcrumb-separator);
			color: var(--oito2-color-on-surface-variant);
		}

		/* The chevrons point toward the end of the reading direction. */
		.separator:dir(rtl) {
			transform: scaleX(-1);
		}

		.segment {
			position: relative;
			display: inline-flex;
			flex: none;
			align-items: center;
			gap: var(--oito2-space-xs);
			box-sizing: border-box;
			height: 28px;
			margin: 0;
			padding: 0 var(--oito2-space-sm);
			border: none;
			border-radius: var(--oito2-radius-small);
			outline: none;
			background: transparent;
			color: var(--oito2-color-on-surface-variant);
			font: var(--oito2-type-body-medium);
			letter-spacing: var(--oito2-type-body-medium-tracking);
			white-space: nowrap;
		}

		button.segment {
			cursor: pointer;
			-webkit-tap-highlight-color: transparent;
		}

		button.segment::before {
			content: '';
			position: absolute;
			inset: 0;
			border-radius: inherit;
			background: var(--oito2-color-on-surface);
			opacity: 0;
			pointer-events: none;
		}

		button.segment:hover::before,
		button.segment[aria-expanded='true']::before {
			opacity: 0.08;
		}

		button.segment:active::before {
			opacity: 0.1;
		}

		button.segment:focus-visible {
			outline: var(--oito2-size-focus-border-width) solid var(--oito2-color-primary-text);
			outline-offset: 0;
		}

		.overflow {
			justify-content: center;
			width: var(--oito2-breadcrumb-button);
			padding: 0;
		}

		.current {
			color: var(--oito2-color-on-surface);
			font-weight: 600;
		}

		li.last .segment {
			flex: 0 1 auto;
			min-width: 0;
		}

		.label {
			min-width: 0;
			overflow: hidden;
			text-overflow: ellipsis;
		}

		.segment :global(.icon) {
			flex: none;
		}

		.measure {
			position: absolute;
			inset: 0;
			overflow: hidden;
			visibility: hidden;
			pointer-events: none;
		}

		.measure-row {
			display: flex;
			width: max-content;
		}

		.oito2-breadcrumb :global(.edit) {
			flex: none;
		}
	}
</style>
