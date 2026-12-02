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
	import {
		AsyncListController,
		ListCollection,
		LinearProgress,
		SelectionController,
		Switch,
		VirtualList
	} from '@oito2/ui';
	import { onDestroy } from 'svelte';

	interface Task {
		id: string;
		name: string;
	}

	const tasks = new ListCollection<Task>(
		Array.from({ length: 10_000 }, (_, i) => ({ id: `t${i + 1}`, name: `Task ${i + 1}` })),
		{ getValue: (task) => task.id, getLabel: (task) => task.name }
	);
	const picked = new SelectionController(tasks, { mode: 'multiple' });
	let activated = $state('none');

	// The progress of every task, updated 50 times a second while the switch is on.
	const progress = $state<number[]>(Array.from({ length: 10_000 }, () => 0));
	let live = $state(false);
	let rate = $state(0);
	let ticks = 0;
	let timer: ReturnType<typeof setInterval> | undefined;
	let meter: ReturnType<typeof setInterval> | undefined;

	$effect(() => {
		if (!live) return;
		timer = setInterval(() => {
			ticks++;
			for (let n = 0; n < 200; n++) {
				const i = Math.floor(Math.random() * progress.length);
				progress[i] = ((progress[i] ?? 0) + 0.05) % 1;
			}
		}, 20);
		meter = setInterval(() => {
			rate = ticks;
			ticks = 0;
		}, 1000);
		return () => {
			clearInterval(timer);
			clearInterval(meter);
			rate = 0;
		};
	});

	const notes = new ListCollection(
		Array.from(
			{ length: 2_000 },
			(_, i) =>
				`Note ${i + 1}: ` +
				'A row as tall as its text, which wraps across lines. '.repeat((i % 4) + 1)
		)
	);

	let queue = $state(Array.from({ length: 500 }, (_, i) => `Song ${i + 1}`));
	let queueList = $derived(new ListCollection(queue));

	const pages = new AsyncListController<string, number>({
		load: async ({ cursor }) => {
			await new Promise((resolve) => setTimeout(resolve, 700));
			const start = cursor ?? 0;
			return {
				items: Array.from({ length: 30 }, (_, i) => `Message ${start + i + 1}`),
				cursor: start + 30 < 150 ? start + 30 : null
			};
		}
	});
	void pages.reload();
	let messages = $derived(new ListCollection(pages.items));
	onDestroy(() => pages.dispose());
</script>

<main class="showcase-page">
	<p>
		<code>VirtualList</code> is a <code>ListBox</code> for thousands of items: only the rows in
		view are rendered. It selects and answers the keyboard the same way, plus Page Up and Page
		Down, loads more items as the end comes near and shows the loading and error rows of an
		<code>AsyncListController</code>. Give it a height.
	</p>

	<section aria-labelledby="virtual-list-many">
		<h2 id="virtual-list-many">Ten thousand rows</h2>
		<p>
			Multiple selection: Shift with the arrows or Page Up and Page Down extends it, Control+A
			selects all. With the switch on, 200 rows change 50 times a second; only the rows in
			view render again.
		</p>
		<label class="row">Live updates <Switch bind:checked={live} /></label>
		<p class="note" role="status">
			{picked.selectedValues.length} selected · activated: {activated}{live
				? ` · ${rate} updates per second`
				: ''}
		</p>
		<VirtualList
			collection={tasks}
			controller={picked}
			aria-label="Tasks"
			class="virtual-list-panel"
			onActivate={(task) => (activated = task.name)}
		>
			{#snippet item(task)}
				{@const index = tasks.indexOf(task.id)}
				<span class="virtual-list-row">
					<span class="virtual-list-task">{task.name}</span>
					<LinearProgress
						value={progress[index] ?? 0}
						class="virtual-list-progress"
						aria-hidden="true"
					/>
				</span>
			{/snippet}
		</VirtualList>
	</section>

	<section aria-labelledby="virtual-list-variable">
		<h2 id="virtual-list-variable">Rows of variable height</h2>
		<p>
			With <code>variableHeight</code>, each row is as tall as its content, measured as it
			scrolls into view.
		</p>
		<VirtualList
			collection={notes}
			variableHeight
			aria-label="Notes"
			class="virtual-list-panel"
		/>
	</section>

	<section aria-labelledby="virtual-list-pages">
		<h2 id="virtual-list-pages">Loading pages</h2>
		<p>
			An <code>AsyncListController</code> as the <code>loader</code>: the next page loads when
			the end comes near, with a loading row, until five pages are in.
		</p>
		<VirtualList
			collection={messages}
			loader={pages}
			aria-label="Messages"
			class="virtual-list-panel"
		/>
	</section>
	<section aria-labelledby="virtual-list-reorder">
		<h2 id="virtual-list-reorder">Reordering</h2>
		<p>
			With <code>onReorder</code>, drag a row, which scrolls the list near its edges, or move
			the active row with Alt and Up or Down.
		</p>
		<VirtualList
			collection={queueList}
			aria-label="Play queue"
			class="virtual-list-panel"
			onReorder={(from, to) => (queue = queueList.reorder(from, to).items as string[])}
		/>
	</section>
</main>

<style>
	:global(.virtual-list-panel) {
		width: min(420px, 100%);
		height: 300px;
		border: 1px solid var(--oito2-color-outline-variant);
		border-radius: var(--oito2-radius-large);
		background: var(--oito2-color-surface-container-lowest);
	}

	.virtual-list-row {
		display: flex;
		align-items: center;
		gap: var(--oito2-space-sm);
	}

	.virtual-list-task {
		flex: 1;
	}

	:global(.virtual-list-progress) {
		width: 120px;
	}
</style>
