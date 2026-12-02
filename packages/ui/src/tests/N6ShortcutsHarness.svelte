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

<!-- Test helper: nested command scopes with the shortcuts help and a text field. -->
<script lang="ts">
	import '../lib/styles/styles.css';
	import ThemeProvider from '../lib/theme/ThemeProvider.svelte';
	import ShortcutsHelp from '../lib/components/shortcuts/ShortcutsHelp.svelte';
	import { openShortcutsHelp } from '../lib/components/shortcuts/shortcuts-help.svelte.js';
	import Commands from '../lib/shortcuts/Commands.svelte';
	import { shortcutsHelpCommand, type Command } from '../lib/shortcuts/commands.js';
	import { Shortcut } from '../lib/shortcuts/shortcut.js';

	interface Props {
		log: string[];
	}

	let { log }: Props = $props();

	const outer: Command[] = [
		shortcutsHelpCommand({ label: 'Keyboard shortcuts', onInvoke: () => openShortcutsHelp() }),
		{
			id: 'open',
			label: 'Open',
			description: 'Opens a file from the disk',
			group: 'File',
			shortcut: Shortcut.parse('Ctrl+O'),
			onInvoke: () => log.push('open')
		},
		{
			id: 'save',
			label: 'Save',
			group: 'File',
			shortcut: Shortcut.parse('Ctrl+S'),
			alternateShortcuts: [Shortcut.parse('F2')],
			onInvoke: () => log.push('save')
		},
		{
			id: 'print',
			label: 'Imprimir relatório',
			group: 'File',
			shortcut: Shortcut.parse('Ctrl+P'),
			enabled: false,
			onInvoke: () => log.push('print')
		},
		{
			id: 'refresh',
			label: 'Refresh',
			group: 'View',
			shortcut: Shortcut.parse('F5'),
			onInvoke: () => log.push('refresh')
		},
		{
			id: 'jump',
			label: 'Jump',
			group: 'Go',
			shortcut: Shortcut.parse('G J'),
			onInvoke: () => log.push('outer:g j')
		},
		{
			id: 'k',
			label: 'Kick',
			group: 'Go',
			shortcut: Shortcut.parse('K'),
			onInvoke: () => log.push('outer:k')
		},
		{ id: 'about', label: 'About', onInvoke: () => log.push('about') }
	];
	const inner: Command[] = [
		{
			id: 'home',
			label: 'Home',
			group: 'Go',
			shortcut: Shortcut.parse('G H'),
			onInvoke: () => log.push('inner:g h')
		}
	];
</script>

<ThemeProvider mode="light" data-testid="gallery">
	<Commands commands={outer} platform="linux">
		<input aria-label="Outer field" />
		<Commands commands={inner} platform="linux">
			<button type="button">Inner button</button>
			<input aria-label="Inner field" />
		</Commands>
		<ShortcutsHelp />
	</Commands>
</ThemeProvider>
