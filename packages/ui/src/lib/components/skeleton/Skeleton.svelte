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
  A placeholder shape shown while content loads: `text` lines, a `circle` such as an avatar,
  or a `rect` such as an image. It is filled with the highest surface container tone and
  pulses gently; it stands still when the system asks to reduce motion. Text lines and
  rectangles without a `width` fill the available width, and share a row with other
  content. It is hidden from assistive technologies: wrap a group of
  skeletons in a `SkeletonSwitcher`, which announces "Loading" once for the group.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';

	/** The shape of a skeleton. */
	type Shape = 'text' | 'circle' | 'rect';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** The shape. Defaults to `text`. */
		shape?: Shape;
		/** The number of `text` lines. Defaults to 1. */
		lines?: number;
		/** The height of each `text` line in pixels. Defaults to 12. */
		lineHeight?: number;
		/** The fraction of the width the last `text` line takes when there are several. Defaults to 0.6. */
		lastLineWidth?: number;
		/** The diameter of a `circle` in pixels. Defaults to 40. */
		size?: number;
		/** The width of a `rect` in pixels; it fills the available width when left out. */
		width?: number;
		/** The height of a `rect` in pixels. Defaults to 48. */
		height?: number;
		/** The corner radius of a `rect`, as a CSS length. Defaults to the medium radius. */
		radius?: string;
		/** The skeleton element. */
		ref?: HTMLDivElement | null;
	}

	let {
		shape = 'text',
		lines = 1,
		lineHeight = 12,
		lastLineWidth = 0.6,
		size = 40,
		width,
		height = 48,
		radius = 'var(--oito2-radius-medium)',
		ref = $bindable(null),
		class: className,
		style,
		...rest
	}: Props = $props();

	let count = $derived(Math.max(1, Math.floor(lines)));

	/** The size of the shape as inline style, which the `style` prop can override. */
	let shapeStyle = $derived(
		shape === 'circle'
			? `width: ${size}px; height: ${size}px`
			: shape === 'rect'
				? [
						width === undefined ? '' : `width: ${width}px`,
						`height: ${height}px`,
						`border-radius: ${radius}`
					]
						.filter(Boolean)
						.join('; ')
				: `gap: ${lineHeight * 0.6}px`
	);
</script>

<div
	bind:this={ref}
	aria-hidden="true"
	class={['oito2-skeleton', className]}
	data-shape={shape}
	style={[shapeStyle, style].filter(Boolean).join('; ')}
	{...rest}
>
	{#if shape === 'text'}
		{#each { length: count }, i (i)}
			<div
				class="line"
				style:height="{lineHeight}px"
				style:width={count > 1 && i === count - 1 ? `${lastLineWidth * 100}%` : undefined}
			></div>
		{/each}
	{/if}
</div>

<style>
	@layer oito2 {
		.oito2-skeleton {
			box-sizing: border-box;
			flex: none;
			animation: oito2-skeleton-pulse 0.9s ease-in-out infinite alternate;
		}

		.oito2-skeleton:is([data-shape='text'], [data-shape='rect']) {
			width: 100%;
			flex: 0 1 auto;
			min-width: 0;
		}

		[data-shape='text'] {
			display: flex;
			flex-direction: column;
		}

		.line,
		[data-shape='circle'],
		[data-shape='rect'] {
			background: var(--oito2-color-surface-container-highest);
		}

		.line {
			width: 100%;
			border-radius: var(--oito2-radius-small);
		}

		[data-shape='circle'] {
			border-radius: 50%;
		}

		@keyframes oito2-skeleton-pulse {
			from {
				opacity: 1;
			}
			to {
				opacity: 0.45;
			}
		}

		@media (prefers-reduced-motion: reduce) {
			.oito2-skeleton {
				animation: none;
			}
		}

		/* The same, inside a theme whose system settings ask for reduced motion. */
		:global([data-oito2-reduce-motion]) .oito2-skeleton {
			animation: none;
		}
	}
</style>
