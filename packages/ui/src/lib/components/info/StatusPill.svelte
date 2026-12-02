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
  A compact rounded label for the state of an item, such as "Synced" or "Offline", with a
  dot or an `icon` before the text. `type` tints it with a semantic color; without one it
  is neutral, in the surface tones. With `busy`, a small spinner takes the place of the dot
  or icon; it stands still when the system asks to reduce motion. `tooltip` shows more
  detail while the pointer rests on the pill or the keyboard focuses it. Assistive
  technologies read `label`, or `semanticLabel` when given, followed by "Loading" while
  busy.
-->
<script lang="ts">
	import type { HTMLAttributes } from 'svelte/elements';
	import { useLocale } from '../../l10n/locale.js';
	import type { IconComponent } from '../icon.js';
	import CircularProgress from '../progress/CircularProgress.svelte';
	import * as Tooltip from '../tooltip/index.js';
	import type { InfoType } from './info-type.js';

	interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
		/** The status text. */
		label: string;
		/** The kind of status, which picks the color; neutral when left out. */
		type?: InfoType;
		/** An icon shown instead of the dot. */
		icon?: IconComponent;
		/** Whether the status is in progress, shown by a spinner. */
		busy?: boolean;
		/** A message shown while the pointer rests on the pill, such as the time of the last sync. */
		tooltip?: string;
		/** The text read by assistive technologies instead of `label`. */
		semanticLabel?: string;
		/** The pill element. */
		ref?: HTMLSpanElement | null;
	}

	let {
		label,
		type,
		icon: Icon,
		busy = false,
		tooltip,
		semanticLabel,
		ref = $bindable(null),
		class: className,
		...rest
	}: Props = $props();

	const locale = useLocale();
</script>

{#snippet pill()}
	<span
		bind:this={ref}
		class={['oito2-status-pill', className]}
		data-type={type ?? 'neutral'}
		data-busy={busy ? '' : undefined}
		{...rest}
	>
		<span class="leading" aria-hidden="true">
			{#if busy}
				<CircularProgress size={10} strokeWidth={2} aria-hidden="true" />
			{:else if Icon}
				<Icon size={14} aria-hidden="true" />
			{:else}
				<span class="dot"></span>
			{/if}
		</span>
		<span class="label" aria-hidden={semanticLabel === undefined ? undefined : 'true'}
			>{label}</span
		>
		{#if semanticLabel !== undefined}<span class="hidden">{semanticLabel}</span>{/if}
		{#if busy}<span class="hidden">{locale.strings.loading}</span>{/if}
	</span>
{/snippet}

{#if tooltip}
	<Tooltip.Root>
		<Tooltip.Trigger>{@render pill()}</Tooltip.Trigger>
		<Tooltip.Content>{tooltip}</Tooltip.Content>
	</Tooltip.Root>
{:else}
	{@render pill()}
{/if}

<style>
	@layer oito2 {
		.oito2-status-pill {
			position: relative;
			display: inline-flex;
			align-items: center;
			gap: calc(var(--oito2-space-xs) + 2px);
			max-width: 100%;
			box-sizing: border-box;
			padding: var(--oito2-space-xxs) calc(var(--oito2-space-sm) + 2px) var(--oito2-space-xxs)
				var(--oito2-space-sm);
			border-radius: 999px;
			background: var(--oito2-color-surface-container-highest);
			color: var(--oito2-color-on-surface-variant);
			font: var(--oito2-type-label-medium);
			font-weight: 600;
			letter-spacing: var(--oito2-type-label-medium-tracking);
			white-space: nowrap;
			vertical-align: middle;
		}

		.leading {
			display: inline-flex;
			flex: none;
			align-items: center;
			justify-content: center;
			width: 14px;
			height: 14px;
		}

		.leading :global(svg) {
			width: 14px;
			height: 14px;
		}

		/* The spinner turns in the text color of the pill. */
		.leading :global(.oito2-circular-progress .arc) {
			stroke: currentColor;
		}

		.dot {
			width: 8px;
			height: 8px;
			border-radius: 50%;
			background: currentColor;
		}

		.label {
			min-width: 0;
			overflow: hidden;
			text-overflow: ellipsis;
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

		[data-type='information'] {
			background: var(--oito2-color-info-badge-information);
			color: var(--oito2-color-info-badge-text-information);
		}

		[data-type='success'] {
			background: var(--oito2-color-info-badge-success);
			color: var(--oito2-color-info-badge-text-success);
		}

		[data-type='warning'] {
			background: var(--oito2-color-info-badge-warning);
			color: var(--oito2-color-info-badge-text-warning);
		}

		[data-type='danger'] {
			background: var(--oito2-color-info-badge-danger);
			color: var(--oito2-color-info-badge-text-danger);
		}

		[data-type='important'] {
			background: var(--oito2-color-info-badge-important);
			color: var(--oito2-color-info-badge-text-important);
		}
	}
</style>
