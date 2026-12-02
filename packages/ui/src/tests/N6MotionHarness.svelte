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

<!-- Test helper: a theme inside system settings, with a spinner and body text. -->
<script lang="ts">
	import '../lib/styles/styles.css';
	import SystemScope from '../lib/foundation/SystemScope.svelte';
	import type { SystemSettings } from '../lib/foundation/system-settings.js';
	import CircularProgress from '../lib/components/progress/CircularProgress.svelte';
	import ThemeProvider from '../lib/theme/ThemeProvider.svelte';

	interface Props {
		settings: SystemSettings;
		applyTextScale?: boolean;
	}

	let { settings, applyTextScale = false }: Props = $props();
</script>

<SystemScope {settings} {applyTextScale}>
	<ThemeProvider mode="light" data-testid="theme">
		<CircularProgress label="Working" />
		<p class="text" data-testid="text">Body text</p>
	</ThemeProvider>
</SystemScope>

<style>
	.text {
		font: var(--oito2-type-body-medium);
	}
</style>
