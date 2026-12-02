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
  A dialog with the keyboard shortcuts of the app: a title bar with a close button over a
  `ShortcutsHelpView`, whose search field has the focus when it opens. It lists `commands`,
  or the commands available where it is placed, disabled ones included. Escape in the empty
  search field or on a row closes it. Bind `open`, or call `openShortcutsHelp()` for the help
  without an `open` prop, such as from the `onInvoke` of `shortcutsHelpCommand`.
-->
<script lang="ts">
	import { useLocale } from '../../l10n/locale.js';
	import type { Command } from '../../shortcuts/commands.js';
	import * as Dialog from '../dialog/dialog/index.js';
	import { shortcutsHelp } from './shortcuts-help.svelte.js';
	import ShortcutsHelpView from './ShortcutsHelpView.svelte';

	interface Props {
		/** Whether the help is open. Defaults to the state `openShortcutsHelp()` sets. */
		open?: boolean;
		/** Called when the help opens or closes. */
		onOpenChange?: (open: boolean) => void;
		/** The commands to list. Defaults to the ones available where the help is. */
		commands?: readonly Command[];
		/** The title. Defaults to the localized "Keyboard shortcuts". */
		title?: string;
	}

	let { open = $bindable(), onOpenChange, commands, title }: Props = $props();

	const locale = useLocale();
	let isOpen = $derived(open ?? shortcutsHelp.open);

	function setOpen(next: boolean) {
		if (open === undefined) shortcutsHelp.open = next;
		else open = next;
		onOpenChange?.(next);
	}
</script>

<Dialog.Root open={isOpen} onOpenChange={setOpen}>
	<Dialog.Content class="oito2-shortcuts-help-dialog">
		<Dialog.TitleBar>{title ?? locale.strings.keyboardShortcuts}</Dialog.TitleBar>
		<ShortcutsHelpView {commands} autofocus onEscape={() => setOpen(false)} />
	</Dialog.Content>
</Dialog.Root>

<style>
	@layer oito2 {
		/* Wider than a plain dialog, for two columns of shortcuts. */
		:global(.oito2-dialog.oito2-shortcuts-help-dialog) {
			display: flex;
			flex-direction: column;
			width: min(760px, calc(100vw - 32px));
			max-width: none;
			max-height: min(640px, calc(100vh - 32px));
			padding: 0;
		}
	}
</style>
