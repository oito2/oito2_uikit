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
  A group of `PropertyList.Item`s in a `PropertyList.Root`, under an optional `heading`.
  A list without groups uses one group without a heading. The items form a description
  list, and the heading is a heading for assistive technologies.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { setPropertyListGroup, usePropertyList } from './property-list-context.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** The group heading, such as "General". */
		heading?: string;
		/** The level of the heading for assistive technologies. Defaults to 3. */
		headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
		/** The group element. */
		ref?: HTMLDivElement | null;
		/** The `PropertyList.Item`s. */
		children?: Snippet;
	}

	let {
		heading,
		headingLevel = 3,
		ref = $bindable(null),
		class: className,
		children,
		...rest
	}: Props = $props();

	usePropertyList();
	setPropertyListGroup();
	const id = $props.id();
</script>

<div bind:this={ref} class={['oito2-property-list-group', className]} {...rest}>
	{#if heading}
		<div class="heading" id="{id}-heading" role="heading" aria-level={headingLevel}>
			{heading}
		</div>
	{/if}
	<dl class="items" aria-labelledby={heading ? `${id}-heading` : undefined}>
		{@render children?.()}
	</dl>
</div>

<style>
	@layer oito2 {
		.oito2-property-list-group,
		.items {
			display: grid;
			grid-column: 1 / -1;
			grid-template-columns: subgrid;
			margin: 0;
		}

		.oito2-property-list-group + :global(.oito2-property-list-group) {
			margin-top: var(--oito2-space-md);
		}

		.heading {
			grid-column: 1 / -1;
			padding-bottom: var(--oito2-space-xs);
			color: var(--oito2-color-on-surface);
			font: var(--oito2-type-title-small);
			letter-spacing: var(--oito2-type-title-small-tracking);
			user-select: none;
		}
	}
</style>
