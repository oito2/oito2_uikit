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

<script module lang="ts">
	import { prefersReducedMotion } from '../../internal/motion.svelte.js';
	import type { InfoType } from './info-type.js';

	/** An action button of an alert in an `AlertStack`. */
	export interface AlertStackAction {
		/** The button label. */
		label: string;
		/** Called when the button is pressed. */
		onClick: () => void;
	}

	/** An alert of an `AlertStack`. */
	export interface AlertStackItem {
		/** Identifies the alert while `alerts` changes; distinct within the stack. */
		id: string | number;
		/** The kind of message. */
		type: InfoType;
		/** The headline. */
		title?: string;
		/** The message text. */
		message?: string;
		/** Buttons that act on the message. */
		actions?: readonly AlertStackAction[];
		/** Whether the alert shows a dismiss button when the stack has `onDismiss`. Defaults to true. */
		dismissible?: boolean;
		/** Whether the alert shows on one row. Defaults to false. */
		compact?: boolean;
	}
</script>

<!--
  @component
  A column of alerts ordered by urgency: `danger`, `warning`, `important`, `information`,
  then `success`, and within a type in the order of `alerts`. At most `maxVisible` show; a
  button below them shows the others, and hides them again. Alerts added to or removed
  from `alerts` grow in and shrink out, at once when motion is reduced. Remove an alert
  from `alerts` in `onDismiss` to dismiss it. The `alert` snippet renders an item in place
  of the default `Alert`.
-->
<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import type { Snippet } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import type { HTMLAttributes } from 'svelte/elements';
	import { slide, type TransitionConfig } from 'svelte/transition';
	import { useLocale } from '../../l10n/locale.js';
	import Button from '../button/Button.svelte';
	import type { IconComponent } from '../icon.js';
	import Alert from './Alert.svelte';
	import { arrangeAlerts } from './alert-stack.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** The alerts, in the order they were added. */
		alerts: readonly AlertStackItem[];
		/** How many alerts show before the rest hide behind the "show more" button. Defaults to 3. */
		maxVisible?: number;
		/** Called with the `id` of an alert whose dismiss button is pressed; without it, no alert shows one. */
		onDismiss?: (id: AlertStackItem['id']) => void;
		/** Renders an alert in place of the default `Alert`. */
		alert?: Snippet<[item: AlertStackItem]>;
		/** The stack element. */
		ref?: HTMLDivElement | null;
	}

	let {
		alerts,
		maxVisible = 3,
		onDismiss,
		alert,
		ref = $bindable(null),
		class: className,
		...rest
	}: Props = $props();

	const locale = useLocale();
	let expanded = $state(false);

	let arrangement = $derived(
		arrangeAlerts(
			alerts.map((item) => item.type),
			{ maxVisible: Math.max(1, maxVisible), expanded }
		)
	);
	let shown = $derived(arrangement.visible.map((index) => alerts[index] as AlertStackItem));

	/** How long an alert takes to grow in or shrink out: none when motion is reduced for `node`. */
	function duration(node: Element): number {
		return prefersReducedMotion(node) ? 0 : 200;
	}

	/** Grows the alert from no height while it fades in. */
	function grow(node: Element): TransitionConfig {
		const base = slide(node, { duration: duration(node), easing: cubicOut });
		return { ...base, css: (t, u) => `${base.css?.(t, u) ?? ''}; opacity: ${t};` };
	}

	/** Shrinks the alert to no height while it fades out, ignoring the pointer and focus. */
	function shrink(node: Element): TransitionConfig {
		(node as HTMLElement).inert = true;
		return grow(node);
	}
</script>

<div bind:this={ref} class={['oito2-alert-stack', className]} {...rest}>
	{#each shown as item (item.id)}
		<div class="item" in:grow out:shrink>
			{#if alert}
				{@render alert(item)}
			{:else}
				{#snippet itemActions()}
					{#each item.actions ?? [] as action, index (index)}
						<Button variant="text" onclick={action.onClick}>{action.label}</Button>
					{/each}
				{/snippet}
				<Alert
					type={item.type}
					title={item.title}
					message={item.message}
					compact={item.compact}
					actions={item.actions?.length ? itemActions : undefined}
					onDismiss={onDismiss && item.dismissible !== false
						? () => onDismiss(item.id)
						: undefined}
				/>
			{/if}
		</div>
	{/each}
	{#if arrangement.hidden > 0}
		<div class="more">
			<Button
				variant="text"
				icon={(expanded ? ChevronUp : ChevronDown) as IconComponent}
				aria-expanded={expanded}
				onclick={() => (expanded = !expanded)}
			>
				{expanded ? locale.strings.showFewer : locale.strings.showMore(arrangement.hidden)}
			</Button>
		</div>
	{/if}
</div>

<style>
	@layer oito2 {
		.oito2-alert-stack {
			display: flex;
			flex-direction: column;
			min-width: 0;
		}

		.item:not(:first-child) {
			padding-top: var(--oito2-alert-stack-gap, var(--oito2-space-sm));
		}

		.more {
			display: flex;
			padding-top: calc(var(--oito2-alert-stack-gap, var(--oito2-space-sm)) / 2);
		}
	}
</style>
