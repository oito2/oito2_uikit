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

<!-- Test helper: a tree view inside a context menu opened through its controller. -->
<script lang="ts">
	import '../lib/styles/styles.css';
	import type { ComponentProps } from 'svelte';
	import ThemeProvider from '../lib/theme/ThemeProvider.svelte';
	import * as ContextMenu from '../lib/components/context-menu/context-menu/index.js';
	import { ContextMenuController } from '../lib/components/context-menu/context-menu-controller.svelte.js';
	import * as Menu from '../lib/components/menu/menu/index.js';
	import TreeView from '../lib/components/tree/TreeView.svelte';

	type TreeProps = ComponentProps<typeof TreeView<unknown>>;

	interface Props {
		/** The props of the tree; the tests build nodes of any type. */
		tree: Record<string, unknown>;
		/** The menu controller the tree's context menu callback opens. */
		menu?: ContextMenuController;
		height?: number;
		width?: number;
		log?: string[];
	}

	let {
		tree,
		menu = new ContextMenuController(),
		height = 240,
		width = 360,
		log = []
	}: Props = $props();
</script>

<ThemeProvider mode="light" accent="blue" data-testid="gallery">
	<main class="stage" style:width="{width}px">
		<ContextMenu.Root controller={menu}>
			<ContextMenu.Trigger>
				<TreeView {...tree as unknown as TreeProps} style="height: {height}px" />
			</ContextMenu.Trigger>
			<ContextMenu.Content aria-label="Node actions">
				<Menu.Item onSelect={() => log.push('menu:open')}>Open</Menu.Item>
				<Menu.Item onSelect={() => log.push('menu:rename')}>Rename</Menu.Item>
			</ContextMenu.Content>
		</ContextMenu.Root>
	</main>
</ThemeProvider>

<style>
	.stage {
		display: grid;
		padding: 16px;
		background: var(--oito2-color-background);
	}
</style>
