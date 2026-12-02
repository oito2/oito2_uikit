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
  A form field: ties a `Field.Label`, a control (`TextField`, `TextArea` or any control
  rendered by `Field.Control`), a `Field.Helper` and a `Field.Error` together with ids, so
  the label names the control and the messages describe it. `invalid` shows the error
  look and the error message.

  With `required` or `validator`, the field checks the value of its control (a `TextField`,
  `TextArea`, `TagsField`, `PinEntry` or a control built on them): once the control loses
  the focus, or its `Form` finds errors, an invalid value shows the error look and its
  message in `Field.Error` (the localized "This field is required" for an empty required
  field). Inside a `Form` the field registers with the form's controller, invalid or not.
-->
<script lang="ts">
	import { untrack, type Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { useLocale } from '../../../l10n/locale.js';
	import { useForm } from '../../form/form-controller.svelte.js';
	import { setField, type FieldControlReport } from '../field-context.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** Whether the value is invalid. */
		invalid?: boolean;
		/** Whether the field can't be used. */
		disabled?: boolean;
		/** Whether the field must be filled; an empty value is then an error. */
		required?: boolean;
		/** Checks the value of the control and returns an error message, or nothing to accept it. */
		validator?: (value: string) => string | null | undefined;
		/** The name of the field in a `FormErrorSummary`; the text of its label by default. */
		label?: string;
		/** The id of the control. Defaults to a generated one. */
		controlId?: string;
		/** The parts of the field. */
		children?: Snippet;
	}

	let {
		invalid = false,
		disabled = false,
		required = false,
		validator,
		label,
		controlId,
		class: className,
		children,
		...rest
	}: Props = $props();

	const id = $props.id();
	let hasHelper = $state(false);
	let hasError = $state(false);
	const locale = useLocale();
	const form = useForm();
	let control: FieldControlReport | null = $state.raw(null);
	/** Whether the control lost the focus since the last reset, which shows its error. */
	let touched = $state(false);
	/** The clean value: the first one the control reported, or the one of the last `markClean`. */
	let clean: string | null = $state(null);
	/** The error of the current value, whether it shows or not. */
	let error = $derived.by(() => {
		if (!control || (!required && !validator)) return null;
		if (required && control.empty()) return locale.strings.fieldRequired;
		return validator?.(control.value()) || null;
	});
	let validationMessage = $derived(
		touched || (form?.current.showsErrors ?? false) ? error : null
	);
	let isInvalid = $derived(invalid || validationMessage !== null);

	/** Returns the name of the field for the error summary: `label`, or its label's text. */
	function nameOf(): string | null {
		if (label !== undefined) return label;
		const element = control?.element();
		const labelElement = (element as HTMLInputElement | null)?.labels?.[0];
		let text = element?.getAttribute('aria-label') ?? null;
		if (labelElement) {
			// The label's text without the parts hidden from assistive technologies, such as
			// the asterisk of a required field.
			const copy = labelElement.cloneNode(true) as HTMLElement;
			for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
			text = copy.textContent;
		}
		return text?.trim() || null;
	}

	// Registers the field with the enclosing form while a control reports to it.
	$effect(() => {
		const controller = form?.current;
		if (!controller || !control) return;
		return controller.register({
			get label() {
				return nameOf();
			},
			get error() {
				return error;
			},
			get isDirty() {
				return control !== null && control.value() !== clean;
			},
			get element() {
				return control?.element() ?? null;
			},
			showError() {
				touched = true;
			},
			reset() {
				touched = false;
				if (control && clean !== null && control.value() !== clean) control.restore(clean);
			},
			markClean() {
				clean = control?.value() ?? null;
			}
		});
	});

	setField({
		get controlId() {
			return controlId ?? `${id}-control`;
		},
		helperId: `${id}-helper`,
		errorId: `${id}-error`,
		get invalid() {
			return isInvalid;
		},
		get disabled() {
			return disabled;
		},
		get required() {
			return required;
		},
		get hasHelper() {
			return hasHelper;
		},
		set hasHelper(value) {
			hasHelper = value;
		},
		get hasError() {
			return hasError;
		},
		set hasError(value) {
			hasError = value;
		},
		get validationMessage() {
			return validationMessage;
		},
		report(next) {
			// Untracked, so the control's effect that reports doesn't depend on its value.
			untrack(() => {
				control = next;
				clean = next.value();
			});
			return () => {
				untrack(() => {
					if (control === next) control = null;
				});
			};
		},
		touch() {
			touched = true;
		}
	});
</script>

<div
	class={['oito2-field', className]}
	data-invalid={isInvalid ? '' : undefined}
	data-disabled={disabled ? '' : undefined}
	{...rest}
>
	{@render children?.()}
</div>

<style>
	@layer oito2 {
		.oito2-field {
			display: flex;
			flex-direction: column;
			gap: var(--oito2-space-xs);
			min-width: 0;
		}
	}
</style>
