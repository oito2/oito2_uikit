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
  The area a context menu belongs to. The browser's own menu doesn't open over it unless
  `disabled`. In nested areas, the innermost one opens its menu.
-->
<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { activeElement, focusElement } from '../../../internal/focus.js';
	import { longPress } from '../../../internal/long-press.js';
	import { mergeProps } from '../../../internal/merge-props.js';
	import { menuItems } from '../../menu/menu-list.js';
	import { useMenu } from '../../menu/menu-state.svelte.js';
	import { useContextMenuController } from '../context-menu-controller.svelte.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** Whether the menu can't open; the browser's menu shows instead. */
		disabled?: boolean;
		/** The area element. */
		ref?: HTMLDivElement | null;
		/** The content. */
		children: Snippet;
	}

	let {
		disabled = false,
		ref = $bindable(null),
		class: className,
		children,
		...rest
	}: Props = $props();

	const menu = useMenu();
	const controller = useContextMenuController();
	let point = $state<{ x: number; y: number } | null>(null);

	/**
	 * Opens the menu at `at`, or over the middle of the area; `focusFirst` focuses its first
	 * item, as from the keyboard. A menu already open moves to the new point and takes focus
	 * again.
	 */
	function open(at: { x: number; y: number } | null, focusFirst = at === null) {
		if (disabled || !ref) return;
		const reopen = menu.open;
		if (reopen) menu.hide();
		else {
			const focused = activeElement(ref.ownerDocument);
			menu.focusReturn =
				focused instanceof HTMLElement && focused !== ref.ownerDocument.body
					? focused
					: null;
		}
		if (at) point = { ...at };
		else {
			const box = ref.getBoundingClientRect();
			point = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
		}
		menu.show(focusFirst ? 'first' : 'none');
		// The panel stays mounted, so its initial focus is applied again by hand.
		if (reopen)
			void tick().then(() => {
				const content = menu.content;
				if (content)
					focusElement(focusFirst ? (menuItems(content)[0] ?? content) : content);
			});
	}

	// Lets the root's controller open and close the menu while the trigger is enabled.
	$effect(() => {
		if (!controller || disabled) return;
		return controller.attach({
			open,
			close: () => menu.hide(),
			get isOpen() {
				return menu.open;
			}
		});
	});
</script>

<div
	bind:this={ref}
	class={['oito2-context-menu-trigger', className]}
	data-state={menu.open ? 'open' : 'closed'}
	role="presentation"
	{@attach longPress((at) => open(at))}
	{...mergeProps(rest, {
		oncontextmenu: (event: MouseEvent) => {
			if (disabled) return;
			// The innermost area opens its menu; the areas around it don't.
			event.preventDefault();
			event.stopPropagation();
			open({ x: event.clientX, y: event.clientY });
		},
		onkeydown: (event: KeyboardEvent) => {
			// A disabled area lets the keys through, so the browser or an outer area handles them.
			if (disabled) return;
			if ((event.key === 'F10' && event.shiftKey) || event.key === 'ContextMenu') {
				event.preventDefault();
				event.stopPropagation();
				open(null);
			}
		}
	})}
>
	{@render children()}
	<!-- A new anchor for each point, so the menu is positioned again. -->
	{#key point}
		{#if point}
			<span
				class="point"
				style:left="{point.x}px"
				style:top="{point.y}px"
				{@attach (node) => {
					menu.trigger = node;
					return () => {
						if (menu.trigger === node) menu.trigger = null;
					};
				}}
			></span>
		{/if}
	{/key}
</div>

<style>
	@layer oito2 {
		.point {
			position: fixed;
			width: 0;
			height: 0;
			pointer-events: none;
		}
	}
</style>
