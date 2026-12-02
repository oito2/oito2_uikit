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

<!-- Test helper: a code editor in a theme, between two buttons, inside a Commands scope with Ctrl+F and Ctrl+S. -->
<script lang="ts">
	import '@oito2/ui/styles.css';
	import { Button, Commands, Shortcut, ThemeProvider } from '@oito2/ui';
	import type { ComponentProps } from 'svelte';
	import CodeEditor from '../lib/CodeEditor.svelte';

	interface Props {
		editor?: Partial<ComponentProps<typeof CodeEditor>>;
		pressed?: string[];
		mode?: 'light' | 'dark';
	}

	let { editor = {}, pressed = [], mode = 'light' }: Props = $props();

	const commands = [
		{
			id: 'find',
			label: 'Find',
			shortcut: Shortcut.parse('Ctrl+F'),
			onInvoke: () => pressed.push('find')
		},
		{
			id: 'save',
			label: 'Save',
			shortcut: Shortcut.parse('Ctrl+S'),
			onInvoke: () => pressed.push('save')
		}
	];
</script>

<ThemeProvider {mode} accent="blue" data-testid="gallery">
	<Commands {commands}>
		<main class="gallery">
			<Button>Before</Button>
			<CodeEditor {...editor} />
			<Button>After</Button>
		</main>
	</Commands>
</ThemeProvider>

<style>
	.gallery {
		display: grid;
		gap: 8px;
		width: 480px;
		padding: 16px;
	}
</style>
