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
	import { Slider, UsageBar } from '@oito2/ui';

	let used = $state(3.1);
</script>

<main class="showcase-page">
	<p>
		<code>UsageBar</code> shows how much of a quota is used, such as the storage of an account, with
		a title and an "X of Y" text. From 70 % of the total it turns to the warning tone, from 90 % to
		the danger tone; over quota the bar stays full in the danger tone.
	</p>

	<section aria-labelledby="usage-bytes">
		<h2 id="usage-bytes">Storage</h2>
		<div class="column">
			<UsageBar title="Personal" bytes value={4_200_000_000} total={15_000_000_000} />
			<UsageBar title="Work" bytes value={11_500_000_000} total={15_000_000_000} />
			<UsageBar title="Shared" bytes value={14_200_000_000} total={15_000_000_000} />
			<UsageBar title="Archive" bytes value={16_800_000_000} total={15_000_000_000} />
		</div>
		<p class="note">
			With <code>bytes</code>, the amounts read as sizes; <code>byteUnits="iec"</code> uses powers
			of 1024.
		</p>
	</section>

	<section aria-labelledby="usage-other">
		<h2 id="usage-other">Fractions, counts and custom text</h2>
		<div class="column">
			<UsageBar title="Upload quota" value={0.42} />
			<UsageBar title="Seats" value={8} total={10} />
			<UsageBar title="Files" value={1200} total={5000} text="3,800 left" />
		</div>
	</section>

	<section aria-labelledby="usage-compact">
		<h2 id="usage-compact">Compact</h2>
		<div class="row">
			<Slider bind:value={used} min={0} max={16} label="Used (GB)" />
		</div>
		<div class="column" style:max-width="200px">
			<UsageBar title="Drive" bytes value={used * 1e9} total={15e9} compact />
		</div>
		<p class="note">
			The compact variant puts a thin bar over one line of small text, for navigation rails
			and side panes.
		</p>
	</section>
</main>
