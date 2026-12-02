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
	import HardDrive from '@lucide/svelte/icons/hard-drive';
	import { Breadcrumb, Slider, type BreadcrumbItem, type IconComponent } from '@oito2/ui';

	let path = $state('/home/ana/Documents/Reports/2026');
	let width = $state(480);

	/** Returns the segments of `value`, from the computer root down. */
	function segments(value: string): BreadcrumbItem<string>[] {
		const parts = value.split('/').filter((part) => part !== '');
		return [
			{ label: 'Computer', icon: HardDrive as IconComponent, value: '/' },
			...parts.map((part, i) => ({
				label: part,
				value: '/' + parts.slice(0, i + 1).join('/')
			}))
		];
	}

	let items = $derived(segments(path));
</script>

<main class="showcase-page">
	<p>
		<code>Breadcrumb</code> is a path bar: the segments from the root to the current location. Every
		segment but the last is a button; Left and Right move between them. The edit button turns the
		bar into a text field: Enter goes to the typed path, Escape cancels.
	</p>

	<section aria-labelledby="breadcrumb-path">
		<h2 id="breadcrumb-path">Path bar</h2>
		<Breadcrumb
			{items}
			{path}
			onSelect={(index) => (path = items[index]?.value ?? path)}
			onSubmit={(text) => (path = text.startsWith('/') ? text : `/${text}`)}
		/>
		<p class="note">Current folder: <code>{path}</code></p>
	</section>

	<section aria-labelledby="breadcrumb-collapse">
		<h2 id="breadcrumb-collapse">Collapsing</h2>
		<div class="row">
			<Slider bind:value={width} min={160} max={640} label="Width" />
		</div>
		<div style:width="{width}px">
			<Breadcrumb
				{items}
				aria-label="Collapsing path"
				onSelect={(index) => (path = items[index]?.value ?? path)}
			/>
		</div>
		<p class="note">
			When the segments don't fit, the middle ones collapse into a "…" button that opens a
			menu with them.
		</p>
	</section>
</main>
