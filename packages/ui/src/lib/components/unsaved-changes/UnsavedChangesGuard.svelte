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
  Asks before the user leaves its content while it has unsaved changes.

  The changes come from `form`, dirty while any of its fields changed, or from `dirty`.
  While there are changes, the guard registers with the closest `UnsavedChangesScope`,
  which `MasterDetail.Root`, `NavigationPage.Root` and the app ask before switching pages;
  with the window controller when it is a `WindowCloseGuard`, so closing the window asks
  too; and, in a browser, with `beforeunload`, so reloading or leaving the page asks the
  browser's own question.

  It asks in an alert dialog with "Keep editing", which has the focus and answers Enter and
  Escape, "Discard" and, with `onSave`, "Save": the guard calls `onSave` and lets the user
  leave only when it resolves to true, so a save that fails validation keeps the page. While
  the dialog is open, another request is refused at once, so repeated clicks open one dialog.
  Bind the component to call `confirmLeave()` before other switches.
-->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { useLocale } from '../../l10n/locale.js';
	import { isWindowCloseGuard, useWindowController } from '../../window/window-controller.js';
	import Button from '../button/Button.svelte';
	import * as Dialog from '../dialog/dialog/index.js';
	import type { FormController } from '../form/form-controller.svelte.js';
	import { useUnsavedChanges } from './unsaved-changes.svelte.js';

	interface Props {
		/** The form whose changes are guarded. */
		form?: FormController;
		/** Whether there are unsaved changes, in place of `form`. */
		dirty?: boolean;
		/** Saves the changes and resolves to whether they were saved; the dialog offers "Save" only with it. */
		onSave?: () => boolean | Promise<boolean>;
		/** The guarded content. */
		children?: Snippet;
	}

	let { form, dirty = false, onSave, children }: Props = $props();

	const locale = useLocale();
	const scope = useUnsavedChanges();
	const windowController = useWindowController();
	let changed = $derived(form ? form.isDirty : dirty);
	let open = $state(false);
	let answer: ((leave: 'keep' | 'discard' | 'save') => void) | null = null;

	/**
	 * Asks whether to leave and resolves to the answer: true without changes, after
	 * discarding, or after a successful save; false while the dialog is already open.
	 */
	export async function confirmLeave(): Promise<boolean> {
		if (!changed) return true;
		if (open) return false;
		open = true;
		const choice = await new Promise<'keep' | 'discard' | 'save'>(
			(resolve) => (answer = resolve)
		);
		answer = null;
		open = false;
		if (choice === 'discard') return true;
		if (choice === 'save') return (await onSave?.()) ?? false;
		return false;
	}

	/** Closes the dialog with `choice`. */
	function choose(choice: 'keep' | 'discard' | 'save') {
		answer?.(choice);
	}

	// Registers with the scope and the window while there are changes.
	$effect(() => {
		if (!changed) return;
		const stops: (() => void)[] = [];
		const scoped = scope?.current;
		if (scoped) stops.push(scoped.addHandler(confirmLeave));
		const controller = windowController.current;
		if (isWindowCloseGuard(controller)) stops.push(controller.addCloseHandler(confirmLeave));
		return () => {
			for (const stop of stops) stop();
		};
	});

	// Asks the browser's own question before the page unloads while there are changes.
	onMount(() => {
		const beforeUnload = (event: BeforeUnloadEvent) => {
			if (!changed) return;
			event.preventDefault();
		};
		globalThis.addEventListener('beforeunload', beforeUnload);
		return () => globalThis.removeEventListener('beforeunload', beforeUnload);
	});
</script>

{@render children?.()}

<Dialog.Root
	{open}
	onOpenChange={(next) => {
		if (!next) choose('keep');
	}}
>
	<Dialog.Content role="alertdialog" closeOnOutsideClick={false}>
		<Dialog.Title>{locale.strings.unsavedChangesTitle}</Dialog.Title>
		<Dialog.Description>{locale.strings.unsavedChangesMessage}</Dialog.Description>
		<Dialog.Actions>
			{#if onSave}
				<Button variant="text" onclick={() => choose('save')}
					>{locale.strings.saveChanges}</Button
				>
			{/if}
			<Button variant="text" onclick={() => choose('discard')}
				>{locale.strings.discardChanges}</Button
			>
			<Button variant="filled" data-autofocus="" onclick={() => choose('keep')}>
				{locale.strings.keepEditing}
			</Button>
		</Dialog.Actions>
	</Dialog.Content>
</Dialog.Root>
