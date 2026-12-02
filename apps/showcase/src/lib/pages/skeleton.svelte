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
	import { Avatar, Skeleton, SkeletonSwitcher, Switch } from '@oito2/ui';

	let loading = $state(true);
</script>

<main class="showcase-page">
	<p>
		<code>Skeleton</code> draws placeholder shapes while content loads, in the shape of the
		content to come: <code>text</code> lines with a shorter last one, a <code>circle</code> for
		avatars and a <code>rect</code> for images and cards. They pulse gently and stand still when the
		system asks to reduce motion.
	</p>

	<section aria-labelledby="skeleton-shapes">
		<h2 id="skeleton-shapes">Shapes</h2>
		<div class="column demo">
			<Skeleton lines={3} />
			<Skeleton shape="circle" size={48} />
			<Skeleton shape="rect" height={96} />
			<Skeleton shape="rect" width={120} height={32} radius="var(--oito2-radius-small)" />
		</div>
		<p class="note">
			Text lines and rectangles without a <code>width</code> fill the available width.
		</p>
	</section>

	<section aria-labelledby="skeleton-switcher">
		<h2 id="skeleton-switcher">Swapping in the content</h2>
		<label class="row">Loading <Switch bind:checked={loading} /></label>
		<SkeletonSwitcher {loading} class="demo">
			{#snippet skeleton()}
				<div class="row">
					<Skeleton shape="circle" />
					<Skeleton lines={2} />
				</div>
			{/snippet}
			<div class="row">
				<Avatar name="Ada Lovelace" />
				<div>
					<div>Ada Lovelace</div>
					<div class="note">Analytical Engine</div>
				</div>
			</div>
		</SkeletonSwitcher>
		<p class="note">
			<code>SkeletonSwitcher</code> shows the skeleton while <code>loading</code> and fades to
			the content once it is not. Assistive technologies read the placeholder once as
			"Loading", or as
			<code>label</code>, instead of its shapes.
		</p>
	</section>
</main>

<style>
	.showcase-page :global(.demo) {
		max-width: 320px;
	}

	.showcase-page :global(.demo .row) {
		flex-wrap: nowrap;
	}
</style>
