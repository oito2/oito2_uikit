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
  A centered message for a page or pane without content to show, such as an empty folder,
  no search results or a failed load: a large `icon`, a `title`, a `description`, `actions`
  and extra content. It fills its container and centers its content, which scrolls when it
  doesn't fit; while it scrolls, the keyboard can focus it, as a region named by the title.
  `compact` uses a smaller icon, title and spacing, for sidebars and small panes.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { IconComponent } from '../icon.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'children'> {
		/** The headline, read as a heading. */
		title: string | Snippet;
		/** The heading level of the title, from 1 to 6. Defaults to 2. */
		level?: 1 | 2 | 3 | 4 | 5 | 6;
		/** The large decorative icon above the title. */
		icon?: IconComponent;
		/** The text below the title that explains the state or what to do. */
		description?: string | Snippet;
		/** Buttons below the description, such as "Retry" or "New file". */
		actions?: Snippet;
		/** Whether the page uses a smaller icon, title and spacing. */
		compact?: boolean;
		/** The scrolling element. */
		ref?: HTMLDivElement | null;
		/** Extra content below the actions. */
		children?: Snippet;
	}

	let {
		title,
		level = 2,
		icon: Icon,
		description,
		actions,
		compact = false,
		ref = $bindable(null),
		class: className,
		children,
		...rest
	}: Props = $props();

	const id = $props.id();
	let overflows = $state(false);

	/** Tracks whether the content is taller or wider than the scrolling element. */
	const measure: Attachment<HTMLDivElement> = (node) => {
		const update = () => {
			overflows =
				node.scrollHeight > node.clientHeight + 1 ||
				node.scrollWidth > node.clientWidth + 1;
		};
		update();
		const observer = new ResizeObserver(update);
		observer.observe(node);
		if (node.firstElementChild) observer.observe(node.firstElementChild);
		return () => observer.disconnect();
	};
</script>

{#snippet text(content: string | Snippet)}
	{#if typeof content === 'string'}{content}{:else}{@render content()}{/if}
{/snippet}

<!-- The page joins the tab order, as a region, only while it scrolls. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
	bind:this={ref}
	tabindex={overflows ? 0 : undefined}
	role={overflows ? 'region' : undefined}
	aria-labelledby={overflows ? `${id}-title` : undefined}
	class={['oito2-status-page', className]}
	data-compact={compact ? '' : undefined}
	{...rest}
	{@attach measure}
>
	<div class="content">
		{#if Icon}<Icon class="icon" aria-hidden="true" />{/if}
		<svelte:element this={`h${level}`} id="{id}-title" class="title">
			{@render text(title)}
		</svelte:element>
		{#if description}<p class="description">{@render text(description)}</p>{/if}
		{#if actions}<div class="actions">{@render actions()}</div>{/if}
		{#if children}<div class="extra">{@render children()}</div>{/if}
	</div>
</div>

<style>
	@layer oito2 {
		.oito2-status-page {
			--oito2-status-page-gap: var(--oito2-space-xl);
			display: flex;
			flex-direction: column;
			box-sizing: border-box;
			width: 100%;
			height: 100%;
			min-height: 0;
			overflow: auto;
			padding: var(--oito2-status-page-gap);
			color: var(--oito2-color-on-surface);
		}

		.oito2-status-page:focus-visible {
			outline: var(--oito2-size-focus-border-width) solid var(--oito2-color-primary-text);
			outline-offset: calc(-1 * var(--oito2-size-focus-border-width));
		}

		[data-compact] {
			--oito2-status-page-gap: var(--oito2-space-md);
		}

		/* Auto margins center the content and keep its start reachable when it overflows. */
		.content {
			display: flex;
			flex-direction: column;
			align-items: center;
			box-sizing: border-box;
			width: 100%;
			max-width: 480px;
			margin: auto;
			text-align: center;
		}

		[data-compact] .content {
			max-width: 320px;
		}

		.content > :global(.icon) {
			flex: none;
			width: 64px;
			height: 64px;
			margin-bottom: var(--oito2-status-page-gap);
			color: var(--oito2-color-on-surface-variant);
		}

		[data-compact] .content > :global(.icon) {
			width: 32px;
			height: 32px;
		}

		.title {
			margin: 0;
			font: var(--oito2-type-headline-small);
			letter-spacing: var(--oito2-type-headline-small-tracking);
		}

		[data-compact] .title {
			font: var(--oito2-type-title-medium);
			letter-spacing: var(--oito2-type-title-medium-tracking);
		}

		.description {
			margin: var(--oito2-space-sm) 0 0;
			color: var(--oito2-color-on-surface-variant);
			font: var(--oito2-type-body-medium);
			letter-spacing: var(--oito2-type-body-medium-tracking);
		}

		[data-compact] .description {
			font: var(--oito2-type-body-small);
			letter-spacing: var(--oito2-type-body-small-tracking);
		}

		.actions {
			display: flex;
			flex-wrap: wrap;
			justify-content: center;
			gap: var(--oito2-space-sm);
			margin-top: var(--oito2-status-page-gap);
		}

		.extra {
			margin-top: var(--oito2-space-md);
		}
	}
</style>
