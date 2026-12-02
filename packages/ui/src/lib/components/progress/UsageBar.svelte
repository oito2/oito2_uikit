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
  A bar that shows how much of a quota is used, such as the storage of an account, with a
  `title` and an "X of Y" text. With the default `total` of 1, `value` is a fraction and
  the text is a percentage; with `bytes`, the amounts read as sizes such as "1.2 GB".

  From `warningAt` of the total the bar and the text turn to the warning tone, from
  `dangerAt` to the danger tone; over quota the bar stays full in the danger tone. The
  `compact` variant puts a thin bar over one line of small text. Assistive technologies
  read a progress bar named by the title and the text, with the used percentage.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { useFormat, type ByteUnits } from '../../format/format.js';
	import { useLocale } from '../../l10n/locale.js';
	import LinearProgress from './LinearProgress.svelte';
	import { usageFraction, usageTone } from './usage-bar.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** The amount used; a fraction when `total` is 1. */
		value: number;
		/** The quota. Defaults to 1. */
		total?: number;
		/** The name of what is measured, such as an account or a drive. */
		title?: string;
		/** Replaces the "X of Y" text. */
		text?: string;
		/** Formats `value` and `total` in the default text; by default a fraction shows as a percentage and other totals as locale numbers. */
		formatValue?: (amount: number) => string;
		/** Whether `value` and `total` are byte counts, shown as sizes such as "1.2 GB". */
		bytes?: boolean;
		/** The byte units when `bytes` is set: powers of 1000 (`si`) or 1024 (`iec`). Defaults to `si`. */
		byteUnits?: ByteUnits;
		/** The used fraction from which the bar shows the warning tone. Defaults to 0.7. */
		warningAt?: number;
		/** The used fraction from which the bar shows the danger tone. Defaults to 0.9. */
		dangerAt?: number;
		/** Whether the bar is thin with one line of small text below. */
		compact?: boolean;
		/** The accessible name; defaults to the title and the text. */
		label?: string;
		/** The element. */
		ref?: HTMLDivElement | null;
	}

	let {
		value,
		total = 1,
		title,
		text: textProp,
		formatValue,
		bytes = false,
		byteUnits = 'si',
		warningAt = 0.7,
		dangerAt = 0.9,
		compact = false,
		label,
		ref = $bindable(null),
		class: className,
		...rest
	}: Props = $props();

	const locale = useLocale();
	const format = useFormat();
	const id = $props.id();

	let fraction = $derived(usageFraction(value, total));
	let tone = $derived(usageTone(fraction, { warningAt, dangerAt }));
	let shown = $derived(Number.isFinite(fraction) ? Math.min(1, Math.max(0, fraction)) : 0);
	let percent = $derived(
		new Intl.NumberFormat(format.current.locale, { style: 'percent' }).format(
			Number.isFinite(fraction) ? fraction : 0
		)
	);

	/** Returns `amount` as shown in the default text. */
	function amountText(amount: number): string {
		if (formatValue) return formatValue(amount);
		if (bytes) return format.current.bytes(Math.round(amount), { units: byteUnits });
		return new Intl.NumberFormat(format.current.locale).format(amount);
	}

	let text = $derived(
		textProp ??
			(total === 1 && !formatValue && !bytes
				? percent
				: locale.strings.usageOf(amountText(value), amountText(total)))
	);
</script>

{#snippet bar()}
	<LinearProgress
		value={shown}
		height={compact ? 4 : undefined}
		{label}
		aria-labelledby={label ? undefined : title ? `${id}-title ${id}-text` : `${id}-text`}
		aria-valuetext={percent}
	/>
{/snippet}

<div
	bind:this={ref}
	class={['oito2-usage-bar', className]}
	data-tone={tone ?? undefined}
	data-compact={compact ? '' : undefined}
	{...rest}
>
	{#if compact}{@render bar()}{/if}
	<div class="texts">
		{#if title}<span id="{id}-title" class="title">{title}</span>{/if}
		<span id="{id}-text" class="text">{text}</span>
	</div>
	{#if !compact}{@render bar()}{/if}
</div>

<style>
	@layer oito2 {
		.oito2-usage-bar {
			display: flex;
			flex-direction: column;
			gap: 6px;
			min-width: 0;
			--oito2-usage-bar-fill: var(--oito2-color-selected-fill);
			--oito2-usage-bar-text: var(--oito2-color-on-surface-variant);
		}

		[data-compact] {
			gap: var(--oito2-space-xs);
		}

		[data-tone='warning'] {
			--oito2-usage-bar-fill: var(--oito2-color-warning);
			--oito2-usage-bar-text: var(--oito2-color-info-box-text-warning);
		}

		[data-tone='danger'] {
			--oito2-usage-bar-fill: var(--oito2-color-error-text);
			--oito2-usage-bar-text: var(--oito2-color-info-box-text-danger);
		}

		.oito2-usage-bar :global(.oito2-linear-progress > .bar) {
			background: var(--oito2-usage-bar-fill);
		}

		.texts {
			display: flex;
			align-items: baseline;
			justify-content: space-between;
			gap: var(--oito2-space-sm);
			min-width: 0;
		}

		.title,
		.text {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		/* The title gives up room three times faster than the amount when both are long. */
		.title {
			flex: 0 3 auto;
			min-width: 0;
			color: var(--oito2-color-on-surface);
			font: var(--oito2-type-title-small);
			letter-spacing: var(--oito2-type-title-small-tracking);
		}

		.text {
			flex: 0 1 auto;
			min-width: 0;
			color: var(--oito2-usage-bar-text);
			font: var(--oito2-type-body-small);
			letter-spacing: var(--oito2-type-body-small-tracking);
		}

		[data-compact] .title {
			font: var(--oito2-type-label-small);
			letter-spacing: var(--oito2-type-label-small-tracking);
		}

		[data-compact] .text {
			font: var(--oito2-type-label-small);
			letter-spacing: var(--oito2-type-label-small-tracking);
		}
	}
</style>
