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

<!-- Test helper: a list box whose items the user reorders. -->
<script lang="ts">
	import '../lib/styles/styles.css';
	import { ListCollection } from '../lib/collections/list-collection.js';
	import * as ListBox from '../lib/components/list-box/list-box/index.js';
	import ThemeProvider from '../lib/theme/ThemeProvider.svelte';

	interface Props {
		log: string[];
		dragHandle?: boolean;
	}

	let { log, dragHandle = false }: Props = $props();

	let items = $state(['Alpha', 'Beta', 'Gamma', 'Delta']);
	let collection = $derived(
		new ListCollection(items, { isDisabled: (item) => item === 'Delta' })
	);
</script>

<ThemeProvider mode="light" data-testid="gallery">
	<main style="width: 320px; padding: 16px">
		<ListBox.Root
			{collection}
			{dragHandle}
			aria-label="Letters"
			onReorder={(from, to) => {
				log.push(`${from}->${to}`);
				items = collection.reorder(from, to).items as string[];
			}}
		/>
	</main>
</ThemeProvider>
