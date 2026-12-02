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

<!--
  @component
  Provides an `UnsavedChangesController` to the `UnsavedChangesGuard`s and the page
  switchers (`MasterDetail.Root`, `NavigationPage.Root`) inside it, which then ask the
  guards with unsaved changes before switching. Renders no element of its own.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { setUnsavedChanges, UnsavedChangesController } from './unsaved-changes.svelte.js';

	interface Props {
		/** The controller the guards register with; the scope makes its own when left out. */
		controller?: UnsavedChangesController;
		/** The content. */
		children: Snippet;
	}

	let { controller, children }: Props = $props();

	const own = new UnsavedChangesController();
	setUnsavedChanges(() => controller ?? own);
</script>

{@render children()}
