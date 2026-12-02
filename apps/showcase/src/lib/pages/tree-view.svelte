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

<script lang="ts">
	import {
		Button,
		ColumnWidth,
		ContextMenu,
		ContextMenuController,
		Menu,
		SearchField,
		Switch,
		TreeCollection,
		TreeController,
		TreeView,
		type TableColumn,
		type TreeNode
	} from '@oito2/ui';
	import { SvelteSet } from 'svelte/reactivity';
	import { freedesktopIcon } from '@oito2/ui/icons';

	let files = $state(
		TreeCollection.fromPaths<unknown>([
			'apps/showcase/src/routes/+layout.svelte',
			'apps/showcase/src/routes/[slug]/+page.svelte',
			'packages/ui/src/lib/index.ts',
			'packages/ui/src/lib/components/tree/TreeView.svelte',
			'packages/ui/package.json',
			'README.md',
			'LICENSE'
		]).insert(null, [{ value: 'remote', label: 'remote (loads on open)', children: [] }])
	);
	const fileTree = new TreeController({
		selectionMode: 'multiple',
		expanded: ['packages', 'packages/ui']
	});
	let checkable = $state(false);
	let query = $state('');
	let activated = $state('none');

	/** Adds three children to the branch `node` after a short wait. */
	async function loadChildren(node: TreeNode<unknown>) {
		await new Promise((resolve) => setTimeout(resolve, 900));
		files = files.insert(
			node.value,
			[1, 2, 3].map((n) => ({ value: `${node.value}/item-${n}`, label: `Item ${n}` }))
		);
	}

	/** Gives `node` its new label. */
	function rename(node: TreeNode<unknown>, label: string) {
		files = files.replace(node.value, { ...node, label });
	}

	/** Empties the “remote” folder and asks the tree to load its children again. */
	function reloadRemote() {
		const remote = files.find('remote');
		if (!remote) return;
		files = files.replace('remote', { ...remote, children: [] });
		fileTree.reloadChildren('remote');
	}

	const big = new TreeCollection(
		Array.from({ length: 500 }, (_, b) => ({
			value: `b${b}`,
			label: `Folder ${b + 1}`,
			children: Array.from({ length: 99 }, (_, l) => ({
				value: `b${b}/f${l}`,
				label: `File ${b + 1}.${l + 1}`
			}))
		}))
	);
	const bigTree = new TreeController({ expanded: ['b0', 'b1'] });
	/** The checked files of the big tree, kept by the app. */
	const bigChecked = new SvelteSet<string>();

	/** Returns the check state of `node` from `bigChecked`: a folder from its files. */
	function bigState(node: TreeNode<unknown>): boolean | 'mixed' {
		if (!node.children) return bigChecked.has(node.value);
		const count = node.children.filter((child) => bigChecked.has(child.value)).length;
		return count === 0 ? false : count === node.children.length ? true : 'mixed';
	}

	/** Checks or unchecks `node`, or every file of a folder. */
	function bigCheck(node: TreeNode<unknown>, checked: boolean) {
		for (const leaf of node.children ?? [node]) {
			if (checked) bigChecked.add(leaf.value);
			else bigChecked.delete(leaf.value);
		}
	}

	interface Entry {
		size: number;
		modified: string;
	}

	const project = new TreeCollection<Entry>([
		{
			value: 'src',
			label: 'src',
			children: [
				{
					value: 'src/main.rs',
					label: 'main.rs',
					data: { size: 4_210, modified: 'Today' }
				},
				{
					value: 'src/menu.rs',
					label: 'menu.rs',
					data: { size: 12_880, modified: 'Yesterday' }
				}
			]
		},
		{
			value: 'assets',
			label: 'assets',
			children: [
				{
					value: 'assets/icon.png',
					label: 'icon.png',
					data: { size: 96_400, modified: 'Monday' }
				}
			]
		},
		{ value: 'Cargo.toml', label: 'Cargo.toml', data: { size: 812, modified: 'Today' } }
	]);
	const projectTree = new TreeController({ expanded: ['src', 'assets'] });
	const changed = new SvelteSet<string>(['src/menu.rs']);
	const menu = new ContextMenuController();
	let menuNode = $state<TreeNode<Entry> | null>(null);
	let menuLog = $state('none');
	const bytes = new Intl.NumberFormat('en', { style: 'unit', unit: 'byte', notation: 'compact' });
	const projectColumns: TableColumn<TreeNode<Entry>>[] = [
		{ id: 'name', label: 'Name', resizable: true, width: ColumnWidth.flex(1, { min: 160 }) },
		{
			id: 'size',
			label: 'Size',
			width: ColumnWidth.fixed(90),
			align: 'end',
			text: (node) => (node.data ? bytes.format(node.data.size) : '')
		},
		{
			id: 'modified',
			label: 'Modified',
			width: ColumnWidth.fixed(110),
			text: (node) => node.data?.modified ?? ''
		}
	];
</script>

<main class="showcase-page">
	<p>
		<code>TreeView</code> shows a <code>TreeCollection</code> of nested nodes, with the open,
		selected and checked nodes kept in a <code>TreeController</code>. Up and Down move, Right
		and Left open, close and move between levels, F2 renames and Enter activates. Only the rows
		in view are rendered, so it handles thousands of nodes.
	</p>

	<section aria-labelledby="tree-view-files">
		<h2 id="tree-view-files">A file tree</h2>
		<p>
			The “remote” folder loads its children when it opens. Filtering shows the matches with
			their folders; check boxes check a folder with everything in it. Drag rows to move them,
			the selected ones together, or use Alt with the arrows: Up and Down among the siblings,
			Right into the folder before, Left out of the folder.
		</p>
		<div class="row">
			<SearchField bind:value={query} aria-label="Filter files" placeholder="Filter files" />
			<label class="row">Check boxes <Switch bind:checked={checkable} /></label>
			<Button variant="text" onclick={() => fileTree.expandAll(files)}>Expand all</Button>
			<Button variant="text" onclick={() => fileTree.collapseAll()}>Collapse all</Button>
			<Button variant="text" onclick={reloadRemote}>Reload “remote”</Button>
		</div>
		<div class="row top">
			<TreeView
				collection={files}
				controller={fileTree}
				{checkable}
				{query}
				aria-label="Files"
				class="tree-view-panel"
				onLoadChildren={loadChildren}
				onRename={rename}
				onMove={(nodes, parent, index) =>
					(files = files.move(
						nodes.map((node) => node.value),
						parent,
						{ index }
					))}
				onActivate={(node) => (activated = node.label ?? node.value)}
			>
				{#snippet icon(node, open)}
					{@const Glyph = freedesktopIcon(
						node.children ? (open ? 'folder-open' : 'folder') : 'text-x-generic'
					)}
					{#if Glyph}<Glyph aria-hidden="true" />{/if}
				{/snippet}
			</TreeView>
			<p class="note">
				Selected: {[...fileTree.selected].join(', ') || 'none'}<br />
				Checked: {fileTree.checked.size} nodes<br />
				Activated: {activated}
			</p>
		</div>
	</section>

	<section aria-labelledby="tree-view-grid">
		<h2 id="tree-view-grid">Columns and a context menu</h2>
		<p>
			With <code>columns</code> the tree is a tree grid, under a header that stays at the top;
			drag the end of the Name header to resize it. A secondary click, a long press, the Menu
			key or Shift+F10 reports the row to <code>onContextMenu</code>, which opens a menu
			through a <code>ContextMenuController</code>. Rows with a change not applied yet show a
			dot, through <code>isPending</code>.
		</p>
		<div class="column">
			<ContextMenu.Root controller={menu}>
				<ContextMenu.Trigger>
					<TreeView
						collection={project}
						controller={projectTree}
						columns={projectColumns}
						isPending={(node) => changed.has(node.value)}
						onContextMenu={(node, at, byKeyboard) => {
							menuNode = node;
							menu.open({ at, focusFirstItem: byKeyboard });
						}}
						aria-label="Project"
						class="tree-view-panel tree-view-wide"
					/>
				</ContextMenu.Trigger>
				<ContextMenu.Content aria-label="File actions">
					<Menu.Item onSelect={() => (menuLog = `Opened ${menuNode?.label ?? ''}`)}
						>Open</Menu.Item
					>
					<Menu.Item
						onSelect={() => {
							const value = menuNode?.value;
							if (!value) return;
							if (changed.has(value)) changed.delete(value);
							else changed.add(value);
							menuLog = `Toggled the change mark of ${menuNode?.label ?? ''}`;
						}}>Mark as changed</Menu.Item
					>
				</ContextMenu.Content>
			</ContextMenu.Root>
			<p class="note" role="status">Menu: {menuLog}</p>
		</div>
	</section>

	<section aria-labelledby="tree-view-big">
		<h2 id="tree-view-big">Fifty thousand nodes</h2>
		<p>
			Five hundred folders of 99 files each. The check states come from the app through
			<code>checkState</code> and <code>onCheckChange</code>, so the tree reads only the rows
			in view.
		</p>
		<p class="note" role="status">{bigChecked.size} files checked</p>
		<TreeView
			collection={big}
			controller={bigTree}
			checkable
			checkState={bigState}
			onCheckChange={bigCheck}
			aria-label="Fifty thousand files"
			class="tree-view-panel"
		/>
	</section>
</main>

<style>
	:global(.tree-view-panel) {
		width: min(360px, 100%);
		height: 320px;
		border: 1px solid var(--oito2-color-outline-variant);
		border-radius: var(--oito2-radius-large);
		background: var(--oito2-color-surface-container-lowest);
		--oito2-tree-view-header-background: var(--oito2-color-surface-container-lowest);
	}

	:global(.tree-view-wide) {
		width: min(480px, 100%);
		height: 220px;
	}
</style>
