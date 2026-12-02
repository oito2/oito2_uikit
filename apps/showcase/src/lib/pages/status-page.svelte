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
	import CloudOff from '@lucide/svelte/icons/cloud-off';
	import FolderOpen from '@lucide/svelte/icons/folder-open';
	import SearchX from '@lucide/svelte/icons/search-x';
	import { Button, StatusPage, type IconComponent } from '@oito2/ui';
</script>

<main class="showcase-page">
	<p>
		<code>StatusPage</code> is a centered message for a page or pane without content to show: an
		empty folder, no search results or a failed load. It takes a <code>title</code> and an
		optional large
		<code>icon</code>, a <code>description</code>, <code>actions</code> and extra content, fills the
		space it is given and scrolls when the space is too short.
	</p>

	<section aria-labelledby="status-page-empty">
		<h2 id="status-page-empty">Empty state</h2>
		<div class="frame">
			<StatusPage
				icon={FolderOpen as IconComponent}
				title="No files yet"
				description="Drop files here or create one to get started."
				level={3}
			>
				{#snippet actions()}
					<Button>New file</Button>
				{/snippet}
			</StatusPage>
		</div>
	</section>

	<section aria-labelledby="status-page-error">
		<h2 id="status-page-error">Error state</h2>
		<div class="frame">
			<StatusPage
				icon={CloudOff as IconComponent}
				title="Couldn't load the files"
				description="Check the connection and try again. Files saved on this device are still available."
				level={3}
			>
				{#snippet actions()}
					<Button>Retry</Button>
					<Button variant="outlined">Open offline</Button>
				{/snippet}
			</StatusPage>
		</div>
	</section>

	<section aria-labelledby="status-page-compact">
		<h2 id="status-page-compact">Compact</h2>
		<div class="frame small">
			<StatusPage
				compact
				icon={SearchX as IconComponent}
				title="No results"
				description="Try other words, check the spelling or clear the filters."
				level={3}
			>
				{#snippet actions()}
					<Button variant="text">Clear</Button>
				{/snippet}
			</StatusPage>
		</div>
		<p class="note">
			<code>compact</code> uses a smaller icon, title and spacing, for sidebars and small panes.
			This pane is short, so the content scrolls; while it scrolls, the keyboard can focus it.
		</p>
	</section>
</main>

<style>
	.frame {
		width: min(480px, 100%);
		height: 320px;
		border: 1px solid var(--oito2-color-outline-variant);
		border-radius: var(--oito2-radius-medium);
	}

	.frame.small {
		width: min(240px, 100%);
		height: 160px;
	}
</style>
