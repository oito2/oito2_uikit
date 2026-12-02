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
  An inline message about the state of a page or a task, tinted by its `type`, with an
  icon, a `title`, a `message`, `actions` and a dismiss button when `onDismiss` is set.
  The icon carries the localized name of the type for assistive technologies. A `danger`
  alert is announced at once (`role="alert"`) and a `warning` alert politely
  (`role="status"`) when they appear or change; the other types are not announced.
  `compact` puts everything on one row, for narrow toolbars and panes.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { useLocale } from '../../l10n/locale.js';
	import CloseButton from '../button/CloseButton.svelte';
	import { infoTypeIcons, infoTypeLabel, type InfoType } from './info-type.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
		/** The kind of message, which picks the icon, the tint and how it is announced. */
		type: InfoType;
		/** The headline, in the type color. */
		title?: string | Snippet;
		/** The message text. */
		message?: string | Snippet;
		/** Replaces the type icon; unlike it, it carries no name for assistive technologies. */
		icon?: Snippet;
		/**
		 * Buttons that act on the message, usually text `Button`s, which take the type color.
		 * They show below the message with their labels lined up with it, or before the
		 * dismiss button when `compact`.
		 */
		actions?: Snippet;
		/** Called when the dismiss button is pressed; the button shows only when this is set. */
		onDismiss?: () => void;
		/** Whether the alert shows on one row with less padding. Defaults to false. */
		compact?: boolean;
		/** The alert element. */
		ref?: HTMLDivElement | null;
	}

	let {
		type,
		title,
		message,
		icon,
		actions,
		onDismiss,
		compact = false,
		ref = $bindable(null),
		class: className,
		...rest
	}: Props = $props();

	const locale = useLocale();
	let Icon = $derived(infoTypeIcons[type]);
	let role = $derived(type === 'danger' ? 'alert' : type === 'warning' ? 'status' : undefined);
</script>

{#snippet text(content: string | Snippet)}
	{#if typeof content === 'string'}{content}{:else}{@render content()}{/if}
{/snippet}

<div
	bind:this={ref}
	{role}
	class={['oito2-alert', className]}
	data-type={type}
	data-compact={compact ? '' : undefined}
	data-dismissible={onDismiss ? '' : undefined}
	{...rest}
>
	<span class="icon">
		{#if icon}
			{@render icon()}
		{:else}
			<Icon size={20} role="img" aria-label={infoTypeLabel(type, locale.strings)} />
		{/if}
	</span>
	<span class="body">
		<span class="text">
			{#if title}<span class="title">{@render text(title)}</span>{/if}
			{#if message}<span class="message">{@render text(message)}</span>{/if}
		</span>
		{#if actions && !compact}<span class="actions">{@render actions()}</span>{/if}
	</span>
	{#if actions && compact}<span class="actions">{@render actions()}</span>{/if}
	{#if onDismiss}
		<CloseButton
			class="oito2-alert-dismiss"
			label={locale.strings.dismiss}
			onclick={onDismiss}
		/>
	{/if}
</div>

<style>
	@layer oito2 {
		.oito2-alert {
			--oito2-alert-color: var(--oito2-color-info-box-text-information);
			display: flex;
			align-items: flex-start;
			gap: var(--oito2-space-md);
			box-sizing: border-box;
			padding: var(--oito2-space-md);
			border: 1px solid color-mix(in srgb, var(--oito2-alert-color) 50%, transparent);
			border-radius: var(--oito2-radius-medium);
			background: var(--oito2-color-info-box-information);
			color: var(--oito2-color-on-surface);
		}

		.oito2-alert[data-dismissible] {
			padding-inline-end: var(--oito2-space-sm);
		}

		.oito2-alert[data-compact] {
			align-items: center;
			gap: var(--oito2-space-sm);
			min-height: 40px;
			padding: var(--oito2-space-xs) var(--oito2-space-xs) var(--oito2-space-xs)
				var(--oito2-space-md);
		}

		[data-type='success'] {
			--oito2-alert-color: var(--oito2-color-info-box-text-success);
			background: var(--oito2-color-info-box-success);
		}

		[data-type='warning'] {
			--oito2-alert-color: var(--oito2-color-info-box-text-warning);
			background: var(--oito2-color-info-box-warning);
		}

		[data-type='danger'] {
			--oito2-alert-color: var(--oito2-color-info-box-text-danger);
			background: var(--oito2-color-info-box-danger);
		}

		[data-type='important'] {
			--oito2-alert-color: var(--oito2-color-info-box-text-important);
			background: var(--oito2-color-info-box-important);
		}

		.icon {
			display: inline-flex;
			flex: none;
			margin-top: 1px;
			color: var(--oito2-alert-color);
		}

		[data-compact] .icon {
			margin-top: 0;
		}

		.icon :global(svg) {
			width: var(--oito2-icon-size);
			height: var(--oito2-icon-size);
		}

		.body {
			display: flex;
			flex: 1;
			flex-direction: column;
			gap: var(--oito2-space-sm);
			min-width: 0;
		}

		.text {
			display: flex;
			flex-direction: column;
			gap: var(--oito2-space-xs);
		}

		[data-compact] .text {
			flex-flow: row wrap;
			align-items: center;
			column-gap: var(--oito2-space-sm);
		}

		.title {
			color: var(--oito2-alert-color);
			font: var(--oito2-type-title-small);
			letter-spacing: var(--oito2-type-title-small-tracking);
		}

		.message {
			font: var(--oito2-type-body-medium);
			letter-spacing: var(--oito2-type-body-medium-tracking);
		}

		.actions {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: var(--oito2-space-xs);
		}

		/* Below the message the buttons shift by their start padding, so their labels line up with it. */
		.body > .actions {
			margin-inline-start: calc(-1 * var(--oito2-space-md));
		}

		[data-compact] > .actions {
			flex: none;
		}

		.actions :global(.oito2-button) {
			color: var(--oito2-alert-color);
		}

		.oito2-alert :global(.oito2-alert-dismiss) {
			flex: none;
		}

		.oito2-alert:not([data-compact]) :global(.oito2-alert-dismiss) {
			margin-block: calc(-1 * var(--oito2-space-xs));
		}
	}
</style>
