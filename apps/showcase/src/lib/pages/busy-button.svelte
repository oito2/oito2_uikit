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
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import SaveIcon from '@lucide/svelte/icons/save';
	import Upload from '@lucide/svelte/icons/upload';
	import { Button, IconButton, Switch, type IconComponent } from '@oito2/ui';

	let held = $state(true);
	let saving = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	/** Marks the save as running for two seconds, standing for a call to a server. */
	function save() {
		saving = true;
		clearTimeout(timer);
		timer = setTimeout(() => (saving = false), 2000);
	}

	$effect(() => () => clearTimeout(timer));
</script>

<main class="showcase-page">
	<p>
		<code>Button</code> and <code>IconButton</code> take <code>busy</code> while their action runs:
		a spinner takes the place of the icon, or of the label without one, at the same width. The button
		keeps its colors and focus but ignores clicks, Enter and Space, and the progress cursor shows
		over it.
	</p>

	<section aria-labelledby="busy-button-save">
		<h2 id="busy-button-save">Saving</h2>
		<div class="row">
			<Button icon={SaveIcon as IconComponent} busy={saving} onclick={save}>Save</Button>
		</div>
		<p class="note">Click to run a two-second save; further clicks are ignored meanwhile.</p>
	</section>

	<section aria-labelledby="busy-button-buttons">
		<h2 id="busy-button-buttons">Buttons</h2>
		<label class="row">Busy <Switch bind:checked={held} /></label>
		<div class="row">
			<Button busy={held}>Apply</Button>
			<Button variant="outlined" icon={RefreshCw as IconComponent} busy={held}
				>Synchronize</Button
			>
			<IconButton label="Upload" icon={Upload as IconComponent} busy={held} />
		</div>
		<p class="note">
			Without an icon, the spinner shows centered where the label was. While busy, assistive
			technologies read the button as busy and described as "Loading"; the label is still
			read, since it only hides from view. The spinner stands still when the system asks to
			reduce motion.
		</p>
	</section>
</main>
