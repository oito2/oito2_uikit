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
  A label and its value in a `PropertyList.Group`, such as "Size" and "2.4 MB": a term
  and its description for assistive technologies. The value is the text `value`, or
  `children` such as a link or a status badge. With `copyable` a copy button copies
  `value`, and with `copyText` it copies that text; it shows while the pointer is over the
  item or the button has the focus, and always on devices without hover.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import CopyButton from '../text/CopyButton.svelte';
	import { requirePropertyListGroup, usePropertyList } from './property-list-context.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** The label, such as "Size". */
		label: string;
		/** The value as text; replaced by `children` when given. */
		value?: string;
		/** Whether a copy button copies `value`. Defaults to false. */
		copyable?: boolean;
		/** The text the copy button copies; setting it shows the button. */
		copyText?: string;
		/** The item element. */
		ref?: HTMLDivElement | null;
		/** Custom value content. */
		children?: Snippet;
	}

	let {
		label,
		value,
		copyable = false,
		copyText,
		ref = $bindable(null),
		class: className,
		children,
		...rest
	}: Props = $props();

	const list = usePropertyList();
	requirePropertyListGroup();
	const id = $props.id();
	let copied = $derived(copyText ?? (copyable ? value : undefined));
</script>

<div
	bind:this={ref}
	class={['oito2-property-list-item', className]}
	data-stacked={list.stacked ? '' : undefined}
	{...rest}
>
	<dt class="label" id="{id}-label">{label}</dt>
	<dd class="value">
		<span class="content">
			{#if children}{@render children()}{:else}{value}{/if}
		</span>
		{#if copied !== undefined}
			<CopyButton
				class="oito2-property-list-copy"
				text={copied}
				aria-describedby="{id}-label"
			/>
		{/if}
	</dd>
</div>

<style>
	@layer oito2 {
		.oito2-property-list-item {
			display: grid;
			grid-column: 1 / -1;
			grid-template-columns: subgrid;
			align-items: baseline;
			box-sizing: border-box;
			min-height: 28px;
			padding-block: var(--oito2-space-xxs);
		}

		.oito2-property-list-item[data-stacked] {
			row-gap: var(--oito2-space-xxs);
		}

		.label {
			color: var(--oito2-color-on-surface-variant);
			text-align: start;
			overflow-wrap: anywhere;
			user-select: none;
		}

		:global(.oito2-property-list[data-label-align='end']) .label {
			text-align: end;
		}

		:global(.oito2-property-list[data-label-align='end']) [data-stacked] .label {
			text-align: start;
		}

		.value {
			display: flex;
			align-items: center;
			gap: var(--oito2-space-xs);
			min-width: 0;
			margin: 0;
		}

		.content {
			flex: 1;
			min-width: 0;
			overflow-wrap: anywhere;
		}

		.value :global(.oito2-property-list-copy) {
			margin-block: calc(-1 * var(--oito2-space-xxs));
			opacity: 0;
			transition: opacity 120ms;
		}

		@media (pointer: fine) {
			.value :global(.oito2-property-list-copy) {
				width: 28px;
				height: 28px;
			}
		}

		.oito2-property-list-item:hover :global(.oito2-property-list-copy),
		.value :global(.oito2-property-list-copy:focus-visible),
		.value :global(.oito2-property-list-copy:not([data-state='idle'])) {
			opacity: 1;
		}

		@media (hover: none) {
			.value :global(.oito2-property-list-copy) {
				opacity: 1;
			}
		}

		@media (prefers-reduced-motion: reduce) {
			.value :global(.oito2-property-list-copy) {
				transition: none;
			}
		}

		/* The same, inside a theme whose system settings ask for reduced motion. */
		:global([data-oito2-reduce-motion]) .value :global(.oito2-property-list-copy) {
			transition: none;
		}
	}
</style>
