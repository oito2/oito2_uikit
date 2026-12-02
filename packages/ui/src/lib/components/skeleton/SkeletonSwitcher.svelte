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
  Shows `skeleton` while `loading` and `children` once it is not, fading from one to the
  other in 200 milliseconds, or at once when the system asks to reduce motion. While
  loading, the container reports `aria-busy` and assistive technologies read the
  placeholder once as `label`, the localized "Loading" by default, instead of its shapes.
-->
<script lang="ts">
	import { useReducedMotion } from '../../internal/motion.svelte.js';
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { fade } from 'svelte/transition';
	import { useLocale } from '../../l10n/locale.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** Whether the content is still loading. */
		loading: boolean;
		/** The placeholder, usually a layout of `Skeleton`s shaped like the content. */
		skeleton: Snippet;
		/** The text read instead of the placeholder; defaults to the localized "Loading". */
		label?: string;
		/** The container element. */
		ref?: HTMLDivElement | null;
		/** The loaded content. */
		children?: Snippet;
	}

	let {
		loading,
		skeleton,
		label,
		ref = $bindable(null),
		class: className,
		children,
		...rest
	}: Props = $props();

	const locale = useLocale();
	const reducedMotion = useReducedMotion();
	let duration = $derived(reducedMotion.current ? 0 : 200);
</script>

<div
	bind:this={ref}
	aria-busy={loading || undefined}
	class={['oito2-skeleton-switcher', className]}
	{...rest}
>
	{#if loading}
		<div class="layer" data-part="skeleton" transition:fade={{ duration }}>
			<span class="hidden">{label ?? locale.strings.loading}</span>
			<div aria-hidden="true">{@render skeleton()}</div>
		</div>
	{:else}
		<div class="layer" data-part="content" transition:fade={{ duration }}>
			{@render children?.()}
		</div>
	{/if}
</div>

<style>
	@layer oito2 {
		/* Both layers share one grid cell, so they overlap while they fade. */
		.oito2-skeleton-switcher {
			display: grid;
			justify-items: stretch;
			align-items: start;
		}

		.layer {
			position: relative;
			grid-area: 1 / 1;
			min-width: 0;
		}

		/* Text for assistive technologies only. */
		.hidden {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
</style>
