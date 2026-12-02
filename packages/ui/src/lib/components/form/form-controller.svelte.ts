// Copyright (C) 2026  OITO2
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

import { getContext, hasContext, setContext, untrack } from 'svelte';

/** What a field tells the `FormController` it registers with. */
export interface FormField {
	/** The name of the field in the error summary, or `null` to show only the message. */
	readonly label: string | null;
	/** The error of the current value, or `null` when it is valid. Reading it changes nothing. */
	readonly error: string | null;
	/** Whether the value differs from the clean value: the first one, or the one of the last `markClean`. */
	readonly isDirty: boolean;
	/** The element the form focuses to lead the user to the field, or `null` before it renders. */
	readonly element: HTMLElement | null;
	/** Makes the current error, if any, show under the field. */
	showError(): void;
	/** Puts the field back to its clean value and hides its error until it loses focus again. */
	reset(): void;
	/** Takes the current value as the clean value. */
	markClean(): void;
}

/** The error of one field of a form. */
export interface FormError {
	/** The name of the field, or `null` when it has none. */
	readonly label: string | null;
	/** The error message. */
	readonly message: string;
	/** Scrolls the field into view and focuses it. */
	reveal(): void;
}

/** The options of `FormController.validate`. */
export interface FormValidateOptions {
	/** Whether the first invalid field takes the focus and scrolls into view. Defaults to true. */
	focusFirstError?: boolean;
	/** Whether assistive technologies hear the number of errors. Defaults to true. */
	announce?: boolean;
}

/**
 * The fields of a `Form`: validates them, leads the user to the first invalid one and tells
 * whether any value changed.
 *
 * The fields inside a `Form` that uses this controller register themselves: a `Field.Root`
 * with its control. Errors show under a field once it loses focus; after a `validate` that
 * finds errors, `showsErrors` turns true and every field shows its error at once, also while
 * it is being fixed. Its state is reactive.
 */
export class FormController {
	#fields: readonly FormField[] = $state.raw([]);
	#showsErrors = $state(false);
	#announce: ((count: number) => void) | null = null;

	/** Whether every field shows its error now: after a `validate` that found errors, until `reset`. */
	get showsErrors(): boolean {
		return this.#showsErrors;
	}

	/** The registered fields, in document order; fields not rendered yet come last. */
	get fields(): readonly FormField[] {
		return [...this.#fields].sort((a, b) => {
			const x = a.element;
			const y = b.element;
			if (!x || !y) return x ? -1 : y ? 1 : 0;
			if (x === y) return 0;
			return x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
		});
	}

	/** The current errors of the fields, in document order; a fixed field leaves at once. */
	get errors(): FormError[] {
		return this.fields.flatMap((field) => {
			const message = field.error;
			return message === null
				? []
				: [{ label: field.label, message, reveal: () => this.revealField(field) }];
		});
	}

	/** Whether any field holds a value other than its clean value. */
	get isDirty(): boolean {
		return this.#fields.some((field) => field.isDirty);
	}

	/**
	 * Validates every field and returns whether all of them are valid. When some are not,
	 * every field shows its error, the first invalid field takes the focus and scrolls into
	 * view, and assistive technologies politely hear the number of errors.
	 */
	validate(options: FormValidateOptions = {}): boolean {
		const { focusFirstError = true, announce = true } = options;
		for (const field of this.#fields) field.showError();
		const invalid = this.fields.filter((field) => field.error !== null);
		this.#showsErrors = invalid.length > 0;
		if (invalid.length === 0) return true;
		const first = invalid[0];
		if (focusFirstError && first) this.revealField(first);
		if (announce) this.#announce?.(invalid.length);
		return false;
	}

	/** Validates the form and, when it is valid, calls `onValid` and waits for it; returns whether it was valid. */
	async submit(onValid: () => void | Promise<void>): Promise<boolean> {
		if (!this.validate()) return false;
		await onValid();
		return true;
	}

	/** Takes the current value of every field as its clean value, as after saving, so `isDirty` turns false. */
	markClean(): void {
		for (const field of this.#fields) field.markClean();
	}

	/** Puts every field back to its clean value and hides the errors until the fields lose focus or the form is validated again. */
	reset(): void {
		this.#showsErrors = false;
		for (const field of this.#fields) field.reset();
	}

	/** Scrolls `field` into view and focuses it. */
	revealField(field: FormField): void {
		const element = field.element;
		if (!element) return;
		element.scrollIntoView({ block: 'nearest', inline: 'nearest' });
		element.focus();
	}

	/** Adds `field`; returns a function that removes it. Fields call it themselves. */
	register(field: FormField): () => void {
		// Untracked, so an effect that registers a field doesn't depend on the list it changes.
		untrack(() => (this.#fields = [...this.#fields, field]));
		return () => {
			untrack(() => (this.#fields = this.#fields.filter((held) => held !== field)));
		};
	}

	/** Sets how the number of errors is announced; a `Form` sets it with the localized message. */
	connect(announce: ((count: number) => void) | null): void {
		this.#announce = announce;
	}
}

const key = Symbol('oito2.form');

/** Publishes the controller of a `Form` to the fields inside it. */
export function setForm(get: () => FormController): void {
	setContext(key, {
		get current() {
			return get();
		}
	});
}

/** Returns the controller of the enclosing `Form`, or `null` outside one. */
export function useForm(): { readonly current: FormController } | null {
	return hasContext(key) ? getContext<{ readonly current: FormController }>(key) : null;
}
