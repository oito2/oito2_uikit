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
  Labels and values in two aligned columns, such as the details of a file or an account:
  `PropertyList.Group`s, each with an optional heading, of `PropertyList.Item`s. Labels
  are muted and aligned by `labelAlign`; their column is as wide as the widest label of
  every group, up to 40% of the width. Values can be selected. Narrower than
  `stackedBelow` pixels, each label sits above its value.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { setPropertyList } from './property-list-context.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** How labels align in their column. Defaults to `start`. */
		labelAlign?: 'start' | 'end';
		/** The width, in pixels, below which labels stack above their values. Defaults to 360. */
		stackedBelow?: number;
		/** The list element. */
		ref?: HTMLDivElement | null;
		/** The `PropertyList.Group`s. */
		children?: Snippet;
	}

	let {
		labelAlign = 'start',
		stackedBelow = 360,
		ref = $bindable(null),
		class: className,
		children,
		...rest
	}: Props = $props();

	let width = $state(0);
	let stacked = $derived(width > 0 && width < stackedBelow);

	setPropertyList({
		get stacked() {
			return stacked;
		}
	});
</script>

<div
	bind:this={ref}
	bind:clientWidth={width}
	class={['oito2-property-list', className]}
	data-label-align={labelAlign}
	data-stacked={stacked ? '' : undefined}
	{...rest}
>
	{@render children?.()}
</div>

<style>
	@layer oito2 {
		.oito2-property-list {
			display: grid;
			grid-template-columns: fit-content(40%) minmax(0, 1fr);
			column-gap: var(--oito2-space-md);
			min-width: 0;
			color: var(--oito2-color-on-surface);
			font: var(--oito2-type-body-medium);
			letter-spacing: var(--oito2-type-body-medium-tracking);
		}

		.oito2-property-list[data-stacked] {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
