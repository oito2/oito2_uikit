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
	import Lock from '@lucide/svelte/icons/lock';
	import WifiOff from '@lucide/svelte/icons/wifi-off';
	import { StatusPill, type IconComponent, type InfoType } from '@oito2/ui';

	const colors: { label: string; type?: InfoType }[] = [
		{ label: 'Draft' },
		{ label: 'Online', type: 'success' },
		{ label: 'Queued', type: 'information' },
		{ label: 'Expiring', type: 'warning' },
		{ label: 'Failed', type: 'danger' },
		{ label: 'Beta', type: 'important' }
	];
</script>

<main class="showcase-page">
	<p>
		<code>StatusPill</code> is a compact rounded label for the state of an item, with a dot or
		an icon in a semantic color, or a spinner while it is busy. Unlike <code>InfoBadge</code>, a
		plain tinted label for counters and tags, the pill tells the state of something and can show
		progress.
	</p>

	<section aria-labelledby="status-pill-colors">
		<h2 id="status-pill-colors">Colors</h2>
		<div class="row">
			{#each colors as { label, type } (label)}
				<StatusPill {label} {type} />
			{/each}
		</div>
		<p class="note">
			<code>type</code> picks a semantic color; without one the pill is neutral, in the surface
			tones.
		</p>
	</section>

	<section aria-labelledby="status-pill-icons">
		<h2 id="status-pill-icons">Icons</h2>
		<div class="row">
			<StatusPill label="Offline" type="danger" icon={WifiOff as IconComponent} />
			<StatusPill label="Locked" icon={Lock as IconComponent} />
		</div>
	</section>

	<section aria-labelledby="status-pill-busy">
		<h2 id="status-pill-busy">Busy and tooltip</h2>
		<div class="row">
			<StatusPill label="Syncing" type="information" busy tooltip="12 of 40 files" />
			<StatusPill label="Last sync 10:42" tooltip="Every file is up to date" />
		</div>
		<p class="note">
			With <code>busy</code>, a spinner takes the place of the dot or icon; it stands still
			when the system asks to reduce motion. Assistive technologies read the label, or
			<code>semanticLabel</code>, followed by "Loading" while busy.
		</p>
	</section>
</main>
