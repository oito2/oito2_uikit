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
	import CircleUser from '@lucide/svelte/icons/circle-user';
	import FolderOpen from '@lucide/svelte/icons/folder-open';
	import Settings from '@lucide/svelte/icons/settings';
	import {
		MasterDetail,
		NavigationPage,
		Slider,
		type IconComponent,
		type NavigationItem
	} from '@oito2/ui';

	const icon = (component: unknown) => component as IconComponent;
	const items: NavigationItem[] = [
		{ value: 'files', label: 'Files', icon: icon(FolderOpen) },
		{ value: 'settings', label: 'Settings', icon: icon(Settings) }
	];
	const people = ['Ana', 'Bruno', 'Carla', 'Davi'];

	let width = $state(960);
	/** The rail a pointer layout picks for the width, and its width with the separator. */
	let rail = $derived(
		width < 600 ? { name: 'compact', size: 65 } : { name: 'labelled', size: 89 }
	);
	let pageWidth = $derived(width - 2 - rail.size);
	let sideBySide = $derived(pageWidth >= 620);
</script>

<main class="showcase-page">
	<p>
		Layouts adapt to the width they are given and to the input: the navigation, the
		master-detail split and the control sizes change on their own, so one layout serves a phone,
		a tablet and a 960-pixel desktop window. Each component measures its own width, not the
		window's, so it also adapts inside a split pane or a dialog.
	</p>

	<section aria-labelledby="adaptive-density">
		<h2 id="adaptive-density">Input and density</h2>
		<p>
			A coarse pointer (a touch screen) switches to the touch density; <code
				>data-oito2-density="pointer"</code
			>
			or <code>"touch"</code> on any element forces one for its subtree.
		</p>
		<table class="adaptive-table">
			<thead>
				<tr
					><th scope="col">Property</th><th scope="col">Pointer</th><th scope="col"
						>Touch</th
					></tr
				>
			</thead>
			<tbody>
				<tr>
					<th scope="row">Control height (<code>--oito2-control-height</code>)</th>
					<td>34 px</td>
					<td>40 px</td>
				</tr>
				<tr>
					<th scope="row">Icon size in controls (<code>--oito2-icon-size</code>)</th>
					<td>20 px</td>
					<td>24 px</td>
				</tr>
				<tr>
					<th scope="row">Target size (<code>--oito2-target-min</code>)</th>
					<td>24 px</td>
					<td>48 px, invisible around small controls</td>
				</tr>
				<tr>
					<th scope="row">Rows of lists, tables, trees, tabs and the rail</th>
					<td>The control height</td>
					<td>At least 48 px</td>
				</tr>
				<tr>
					<th scope="row"
						>Drag area of dividers and grips (<code>--oito2-drag-target</code>)</th
					>
					<td>The thin line</td>
					<td>48 px centered on the line</td>
				</tr>
			</tbody>
		</table>
	</section>

	<section aria-labelledby="adaptive-navigation">
		<h2 id="adaptive-navigation">Navigation</h2>
		<p>
			<code>NavigationPage</code> picks its navigation from its own width;
			<code>compactBreakpoint</code> and <code>extendedBreakpoint</code> move the steps and
			<code>railStyle</code> forces one rail style.
		</p>
		<table class="adaptive-table">
			<thead>
				<tr
					><th scope="col">Width</th><th scope="col">Pointer</th><th scope="col">Touch</th
					></tr
				>
			</thead>
			<tbody>
				<tr>
					<th scope="row">Below 600 px</th>
					<td>Compact rail, 64 px: icons, labels as tooltips</td>
					<td>Bottom navigation bar</td>
				</tr>
				<tr>
					<th scope="row">From 600 px</th>
					<td>Labelled rail, 88 px: labels below the icons</td>
					<td>Labelled rail</td>
				</tr>
				<tr>
					<th scope="row">From <code>extendedBreakpoint</code> (none by default)</th>
					<td>Extended rail, 240 px: labels beside the icons</td>
					<td>Extended rail</td>
				</tr>
			</tbody>
		</table>
		<p>The rail is followed by a 1-pixel separator unless <code>separator</code> is off.</p>
	</section>

	<section aria-labelledby="adaptive-master-detail">
		<h2 id="adaptive-master-detail">Master and detail, panes and splitters</h2>
		<p>
			<code>MasterDetail</code> puts the list beside the page from <code>breakpoint</code>
			(620 px); below it the list fills the area and a selected item opens its page with a back
			button. The selection survives the switch. Side by side, the pane starts at 280 px, never
			shrinks below 180 px and always leaves 320 px for the page, like
			<code>PanedView</code>, whose focused divider moves 16 px per arrow key.
			<code>Splitter</code> panes default to a 48-pixel minimum; a collapsible pane collapses and
			restores with Enter, Space or a double click on the divider.
		</p>
	</section>

	<section aria-labelledby="adaptive-columns">
		<h2 id="adaptive-columns">Columns</h2>
		<p>
			<code>DataTable</code> and tree grids share <code>TableColumn</code>: fixed columns (<code
				>ColumnWidth.fixed(96)</code
			>) keep their width and flexible ones (<code
				>ColumnWidth.flex(1, &#123; min: 160 &#125;)</code
			>) share the rest, each at least its minimum. When the columns don't fit, the header and
			the rows scroll sideways together; a resized column never gets narrower than 32 px.
		</p>
	</section>

	<section aria-labelledby="adaptive-recipe">
		<h2 id="adaptive-recipe">A 960-pixel window</h2>
		<p>
			Move the slider to resize the frame: at 960 px the rail is labelled (88 px and its
			separator leave 871 px for the page), and the list and the page sit side by side. Below
			about 710 px the page area drops under 620 px and the list and the page stack.
		</p>
		<Slider bind:value={width} min={360} max={1200} divisions={84} label="Frame width" />
		<p class="adaptive-readout" aria-live="polite">
			{width} px: {rail.name} rail, {pageWidth} px for the page, list and page {sideBySide
				? 'side by side'
				: 'stacked'}.
		</p>
		<div class="adaptive-scroll">
			<div class="adaptive-frame" style:width="{width}px" data-oito2-density="pointer">
				<NavigationPage.Root
					{items}
					defaultValue="files"
					navigationLabel="Sample"
					class="fill"
				>
					<NavigationPage.Content value="files">
						<MasterDetail.Root class="fill">
							<MasterDetail.Master>
								<MasterDetail.List aria-label="People">
									{#each people as name (name)}
										<MasterDetail.Tile value={name} title={name}>
											{#snippet leading()}<CircleUser
													aria-hidden="true"
												/>{/snippet}
										</MasterDetail.Tile>
									{/each}
								</MasterDetail.List>
							</MasterDetail.Master>
							<MasterDetail.Detail>
								{#snippet children(name)}
									<MasterDetail.DetailHeader title={name} level={3} />
									<div class="padded">The page of {name}.</div>
								{/snippet}
							</MasterDetail.Detail>
						</MasterDetail.Root>
					</NavigationPage.Content>
					<NavigationPage.Content value="settings">
						<div class="padded">Settings.</div>
					</NavigationPage.Content>
				</NavigationPage.Root>
			</div>
		</div>
	</section>
</main>

<style>
	.adaptive-table {
		border-collapse: collapse;
		font: var(--oito2-type-body-medium);
	}

	.adaptive-table th,
	.adaptive-table td {
		padding: var(--oito2-space-xs) var(--oito2-space-md);
		border-bottom: 1px solid var(--oito2-color-outline-variant);
		text-align: start;
		vertical-align: top;
	}

	.adaptive-readout {
		color: var(--oito2-color-on-surface-variant);
	}

	.adaptive-scroll {
		overflow-x: auto;
	}

	.adaptive-frame {
		display: flex;
		box-sizing: border-box;
		height: 360px;
		border: 1px solid var(--oito2-color-outline-variant);
		border-radius: var(--oito2-radius-large);
		overflow: hidden;
	}

	.adaptive-frame > :global(.fill) {
		flex: 1;
		min-width: 0;
	}

	.adaptive-frame :global(.fill .fill) {
		height: 100%;
	}

	.padded {
		padding: var(--oito2-space-lg);
	}
</style>
