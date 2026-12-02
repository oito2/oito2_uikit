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
  A small chart of a series without axes, such as a speed over the last minute: a line, a
  line with the area below it filled, or one bar per value. It is drawn in the primary
  color, the color of a `tone` or a custom `color`, and dots can mark the lowest, highest
  and last values. Values that aren't finite (NaN and the infinities) are skipped. Right to
  left, the drawing is mirrored so the newest value sits at the start.

  It is a static image, never focused: assistive technologies read `label` and a summary
  of the minimum, maximum, last value and trend as its name.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { useLocale } from '../../l10n/locale.js';
	import type { InfoType } from '../info/info-type.js';
	import { defaultTrendThreshold, describeSparkline, sparklineStats } from './sparkline-stats.js';

	interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
		/** The values, oldest first. */
		values: readonly number[];
		/** How the values are drawn. Defaults to `line`. */
		type?: 'line' | 'area' | 'bars';
		/** The semantic tone of the color; leave it out for the primary color. */
		tone?: InfoType | null;
		/** A CSS color used as is; overrides `tone`. */
		color?: string | null;
		/**
		 * The value drawn at the bottom edge; defaults to the lowest value, or zero for bars when
		 * lower. A value that isn't finite is reported as an error and ignored.
		 */
		min?: number | null;
		/**
		 * The value drawn at the top edge; defaults to the highest value, or zero for bars when
		 * higher. A value that isn't finite is reported as an error and ignored.
		 */
		max?: number | null;
		/** Whether a dot marks the first lowest value. */
		showMin?: boolean;
		/** Whether a dot marks the first highest value. */
		showMax?: boolean;
		/** Whether a dot marks the last finite value. */
		showLast?: boolean;
		/** The thickness of the line in pixels. Defaults to 2. */
		strokeWidth?: number;
		/** The width in pixels; defaults to the width of the container. */
		width?: number;
		/** The height in pixels. Defaults to 32. */
		height?: number;
		/** Formats each value in the accessible summary, such as "12 MB/s"; defaults to locale numbers. */
		formatValue?: (value: number) => string;
		/** What the values measure, read before the summary, such as "Download speed". */
		label?: string;
		/** The trend threshold, as a fraction of the range of the values. Defaults to 0.1. */
		trendThreshold?: number;
		/** The element. */
		ref?: HTMLSpanElement | null;
	}

	let {
		values,
		type = 'line',
		tone = null,
		color = null,
		min = null,
		max = null,
		showMin = false,
		showMax = false,
		showLast = false,
		strokeWidth = 2,
		width,
		height = 32,
		formatValue,
		label,
		trendThreshold = defaultTrendThreshold,
		ref = $bindable(null),
		class: className,
		...rest
	}: Props = $props();

	/** Returns `value` when it is a finite number, otherwise null. */
	const finiteOrNull = (value: number | null) =>
		value != null && Number.isFinite(value) ? value : null;

	// Reports a range bound that isn't a finite number, which the chart ignores.
	$effect(() => {
		for (const [name, value] of [
			['min', min],
			['max', max]
		] as const)
			if (value != null && !Number.isFinite(value))
				console.error(`oito2: Sparkline ${name} must be a finite number, got ${value}`);
	});

	const locale = useLocale();

	let measured = $state(0);
	let stats = $derived(sparklineStats(values, trendThreshold));
	let summary = $derived(describeSparkline(stats, locale.strings, formatValue));
	let name = $derived(label ? `${label}, ${summary}` : summary);
	let boxWidth = $derived(width ?? measured);

	/** The radius of the marker dots. */
	let markerRadius = $derived(strokeWidth + 1.5);

	/** The shapes to draw, in a box `boxWidth` by `height` pixels. */
	let drawing = $derived.by(() => {
		const empty = { bars: [], line: '', area: '', dot: null, markers: [] };
		if (!stats || boxWidth <= 0 || height <= 0) return empty;
		const bars = type === 'bars';
		// The drawing keeps the line ends and the marker dots inside the box.
		const inset = showMin || showMax || showLast ? markerRadius + 1 : strokeWidth / 2;
		const left = bars ? 0 : inset;
		const right = boxWidth - (bars ? 0 : inset);
		const top = inset;
		const bottom = height - inset;
		const w = right - left;
		const h = bottom - top;
		if (w <= 0 || h <= 0) return empty;

		let lo = finiteOrNull(min) ?? (bars ? Math.min(stats.min, 0) : stats.min);
		let hi = finiteOrNull(max) ?? (bars ? Math.max(stats.max, 0) : stats.max);
		if (hi < lo) [lo, hi] = [hi, lo];
		const span = hi - lo;
		// The vertical position of `value`, clamped to the range; the middle when it is empty.
		const yOf = (value: number) =>
			span <= 0 ? top + h / 2 : bottom - Math.min(1, Math.max(0, (value - lo) / span)) * h;
		const baseline = span <= 0 ? bottom : yOf(Math.min(hi, Math.max(lo, 0)));
		const n = values.length;
		const slot = w / n;
		// The horizontal center of the value at `index`.
		const xOf = (index: number) =>
			left + (bars ? (index + 0.5) * slot : n === 1 ? w / 2 : (index * w) / (n - 1));

		const rects: { x: number; y: number; width: number; height: number }[] = [];
		let line = '';
		let area = '';
		let dot: { x: number; y: number } | null = null;
		if (bars) {
			const gap = Math.min(2, slot * 0.25);
			const barWidth = Math.max(slot - gap, 1);
			values.forEach((value, i) => {
				if (!Number.isFinite(value)) return;
				const y = yOf(value);
				// An empty range draws equal bars across the whole height.
				const barTop = span <= 0 ? top : Math.min(y, baseline);
				const barBottom = span <= 0 ? bottom : Math.max(y, baseline);
				rects.push({
					x: xOf(i) - barWidth / 2,
					y: barTop,
					width: barWidth,
					height: Math.max(barBottom - barTop, 1)
				});
			});
		} else if (stats.count === 1) {
			dot = { x: xOf(stats.lastIndex), y: yOf(stats.last) };
		} else {
			const points: string[] = [];
			let first: number | null = null;
			let last = 0;
			values.forEach((value, i) => {
				if (!Number.isFinite(value)) return;
				const x = xOf(i);
				points.push(`${points.length === 0 ? 'M' : 'L'}${x} ${yOf(value)}`);
				first ??= x;
				last = x;
			});
			line = points.join(' ');
			if (type === 'area' && first !== null) {
				area = `${line} L${last} ${baseline} L${first} ${baseline} Z`;
			}
		}

		const markers: { x: number; y: number }[] = [];
		const marker = (index: number, value: number) =>
			markers.push({ x: xOf(index), y: bars ? Math.min(yOf(value), baseline) : yOf(value) });
		if (showMin) marker(stats.minIndex, stats.min);
		if (showMax) marker(stats.maxIndex, stats.max);
		if (showLast) marker(stats.lastIndex, stats.last);
		return { bars: rects, line, area, dot, markers };
	});
</script>

<span
	bind:this={ref}
	bind:clientWidth={measured}
	role="img"
	aria-label={name}
	class={['oito2-sparkline', className]}
	data-tone={color ? undefined : (tone ?? undefined)}
	style:width={width === undefined ? undefined : `${width}px`}
	style:height="{height}px"
	style:--oito2-sparkline-color={color ?? undefined}
	{...rest}
>
	{#if boxWidth > 0}
		<svg width={boxWidth} {height} viewBox="0 0 {boxWidth} {height}" aria-hidden="true">
			{#each drawing.bars as bar, i (i)}
				<rect x={bar.x} y={bar.y} width={bar.width} height={bar.height} class="fill" />
			{/each}
			{#if drawing.area}<path d={drawing.area} class="area" />{/if}
			{#if drawing.line}
				<path d={drawing.line} class="line" stroke-width={strokeWidth} />
			{/if}
			{#if drawing.dot}
				<circle cx={drawing.dot.x} cy={drawing.dot.y} r={strokeWidth} class="fill" />
			{/if}
			{#each drawing.markers as marker, i (i)}
				<circle cx={marker.x} cy={marker.y} r={markerRadius + 1} class="ring" />
				<circle cx={marker.x} cy={marker.y} r={markerRadius} class="fill" />
			{/each}
		</svg>
	{/if}
</span>

<style>
	@layer oito2 {
		.oito2-sparkline {
			--c: var(--oito2-sparkline-color, var(--oito2-color-selected-fill));
			display: block;
			overflow: hidden;
			width: 100%;
			min-width: 0;
		}

		[data-tone='information'] {
			--c: var(--oito2-color-info);
		}

		[data-tone='success'] {
			--c: var(--oito2-color-success);
		}

		[data-tone='warning'] {
			--c: var(--oito2-color-warning);
		}

		[data-tone='danger'] {
			--c: var(--oito2-color-error-text);
		}

		[data-tone='important'] {
			--c: var(--oito2-color-primary-text);
		}

		/* Right to left, the newest value sits at the start. */
		.oito2-sparkline:dir(rtl) svg {
			transform: scaleX(-1);
		}

		svg {
			display: block;
		}

		.fill {
			fill: var(--c);
		}

		.area {
			fill: var(--c);
			fill-opacity: 0.2;
		}

		.line {
			fill: none;
			stroke: var(--c);
			stroke-linecap: round;
			stroke-linejoin: round;
		}

		.ring {
			fill: var(--oito2-color-surface);
		}
	}
</style>
