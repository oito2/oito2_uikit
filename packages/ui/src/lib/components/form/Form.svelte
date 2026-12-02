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
  A form whose fields register with `controller`, which validates them, tracks whether they
  changed and leads the user to the first invalid one: each `Field.Root` inside it with
  `required` or a `validator`, around a `TextField`, `TextArea`, `TagsField`, `PinEntry` or
  a control built on them. Submitting the form (Enter in a field or a submit button)
  validates it and calls `onSubmit` only when every field is valid. Show the errors at the
  top with a `FormErrorSummary`.

  The browser's own validation is off (`novalidate`): the fields show the localized errors.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLFormAttributes } from 'svelte/elements';
	import { announce } from '../../internal/live-region.js';
	import { useLocale } from '../../l10n/locale.js';
	import { FormController, setForm } from './form-controller.svelte.js';

	interface Props extends Omit<HTMLFormAttributes, 'children' | 'onsubmit'> {
		/** The controller the fields register with. */
		controller: FormController;
		/** Called after a submit when every field is valid; the form waits for it. */
		onSubmit?: () => void | Promise<void>;
		/** The form content. */
		children?: Snippet;
		/** The form element. */
		ref?: HTMLFormElement | null;
	}

	let { controller, onSubmit, children, ref = $bindable(null), ...rest }: Props = $props();

	const locale = useLocale();
	setForm(() => controller);

	// Lets the controller announce the number of errors in the active language.
	$effect(() => {
		const current = controller;
		current.connect((count) => announce(locale.strings.formErrorCount(count), 'polite'));
		return () => current.connect(null);
	});
</script>

<form
	bind:this={ref}
	novalidate
	onsubmit={(event) => {
		event.preventDefault();
		void controller.submit(() => onSubmit?.());
	}}
	{...rest}
>
	{@render children?.()}
</form>
