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
	import { onMount } from 'svelte';
	import { Button, Sparkline, infoTypes } from '@oito2/ui';

	const series = [3, 5, 4, 8, 6, 9, 7, 12, 10, 11, 6, 9];

	let speeds = $state<number[]>(Array.from({ length: 30 }, () => 20 + Math.random() * 30));
	let live = $state(true);

	const speed = (value: number) => `${value.toFixed(1)} MB/s`;

	onMount(() => {
		const timer = setInterval(() => {
			if (!live) return;
			const last = speeds[speeds.length - 1] ?? 30;
			const next = Math.min(80, Math.max(0, last + (Math.random() - 0.5) * 12));
			speeds = [...speeds.slice(1), next];
		}, 1000);
		return () => clearInterval(timer);
	});
</script>

<main class="showcase-page">
	<p>
		<code>Sparkline</code> draws a small chart of a series without axes: a line, an area or bars.
		It is one static image; assistive technologies read the minimum, maximum, last value and trend
		as its name.
	</p>

	<section aria-labelledby="sparkline-types">
		<h2 id="sparkline-types">Line, area and bars</h2>
		<div class="column" style:max-width="240px">
			<Sparkline values={series} />
			<Sparkline values={series} type="area" showMax showLast />
			<Sparkline values={[2, -1, 3, -4, 1, -2, 5, 0]} type="bars" />
		</div>
	</section>

	<section aria-labelledby="sparkline-live">
		<h2 id="sparkline-live">Live values</h2>
		<div class="row">
			<Sparkline
				values={speeds}
				type="area"
				label="Download speed"
				formatValue={speed}
				min={0}
				max={80}
				showLast
				width={200}
				height={40}
			/>
			<span>{speed(speeds[speeds.length - 1] ?? 0)}</span>
			<Button variant="outlined" onclick={() => (live = !live)}
				>{live ? 'Pause' : 'Resume'}</Button
			>
		</div>
		<p class="note">
			<code>min</code> and <code>max</code> fix the range, so the chart doesn't rescale as values
			arrive.
		</p>
	</section>

	<section aria-labelledby="sparkline-tones">
		<h2 id="sparkline-tones">Tones and colors</h2>
		<div class="column">
			{#each infoTypes as tone (tone)}
				<div class="row">
					<span style:width="96px">{tone}</span>
					<Sparkline values={series} {tone} width={160} showMin showMax />
				</div>
			{/each}
			<div class="row">
				<span style:width="96px">custom</span>
				<Sparkline values={series} color="#9141ac" width={160} />
			</div>
		</div>
	</section>

	<section aria-labelledby="sparkline-edge">
		<h2 id="sparkline-edge">Gaps, one value and no data</h2>
		<div class="row">
			<Sparkline values={[4, 6, NaN, 3, 7, Infinity, 5]} width={120} showLast />
			<Sparkline values={[7]} width={120} showLast />
			<Sparkline values={[5, 5, 5, 5]} width={120} />
			<Sparkline values={[]} width={120} />
		</div>
		<p class="note">
			Values that aren't finite are skipped. Right to left, the drawing is mirrored.
		</p>
	</section>
</main>
