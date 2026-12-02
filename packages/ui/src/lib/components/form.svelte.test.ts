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

import { el, wait } from '@oito2/ui-test-utils';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { FakeWindowController } from '../../tests/fake-window-controller.svelte.js';
import N6FormHarness from '../../tests/N6FormHarness.svelte';
import { FormController } from './form/form-controller.svelte.js';
import { UnsavedChangesController } from './unsaved-changes/unsaved-changes.svelte.js';

const name = () => page.getByRole('textbox', { name: 'Name' });

describe('Form', () => {
	it('shows a field error after it loses the focus', async () => {
		const form = new FormController();
		render(N6FormHarness, { form });
		el(name()).focus();
		await userEvent.keyboard('{Control>}a{/Control}{Backspace}');
		await expect.element(page.getByText('This field is required')).not.toBeInTheDocument();
		await userEvent.keyboard('{Tab}');
		await expect.element(page.getByText('This field is required')).toBeVisible();
		await expect.element(name()).toHaveAttribute('aria-invalid', 'true');
		await expect.element(name()).toHaveAccessibleDescription('This field is required');
		el(name()).focus();
		await userEvent.keyboard('Al');
		await expect.element(page.getByText('Too short')).toBeVisible();
		await userEvent.keyboard('i');
		await expect.element(page.getByText('Too short')).not.toBeInTheDocument();
		await expect.element(name()).not.toHaveAttribute('aria-invalid');
	});

	it('validates on submit, sums up the errors and leads to the first invalid field', async () => {
		const form = new FormController();
		const log: string[] = [];
		render(N6FormHarness, { form, log });
		await page.getByRole('button', { name: 'Send' }).click();
		expect(log).toEqual([]);
		await expect.element(page.getByText('Fix 3 errors to continue')).toBeVisible();
		await expect.element(page.getByLabelText(/^Password/)).toHaveFocus();
		await expect
			.poll(() => document.querySelector('[aria-live="polite"]')?.textContent ?? '')
			.toContain('3 errors in the form');
		expect(form.errors.map((error) => `${error.label}: ${error.message}`)).toEqual([
			'Password: This field is required',
			'Tags: This field is required',
			'Code: This field is required'
		]);
		await page.getByRole('button', { name: 'Code: This field is required' }).click();
		await expect.element(page.getByRole('textbox', { name: /code/i })).toHaveFocus();
		await userEvent.keyboard('1234');
		await expect.element(page.getByText('Fix 2 errors to continue')).toBeVisible();
		// Spaces alone fill a password: it isn't trimmed.
		el(page.getByLabelText(/^Password/)).focus();
		await userEvent.keyboard('   ');
		const tags = page.getByLabelText(/^Tags/);
		el(tags).focus();
		await userEvent.keyboard('work{Enter}');
		await expect.element(page.getByText(/errors? to continue/)).not.toBeInTheDocument();
		await page.getByRole('button', { name: 'Send' }).click();
		await expect.poll(() => log).toEqual(['submit:Ana']);
	});

	it('tracks changes, takes them as clean and puts the clean values back', async () => {
		const form = new FormController();
		render(N6FormHarness, { form });
		await expect.poll(() => form.fields.length).toBe(4);
		expect(form.isDirty).toBe(false);
		el(name()).focus();
		await userEvent.keyboard('ne');
		expect(form.isDirty).toBe(true);
		form.markClean();
		expect(form.isDirty).toBe(false);
		await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}{Tab}');
		await expect.element(page.getByText('This field is required')).toBeVisible();
		form.reset();
		await expect.element(name()).toHaveValue('Anane');
		await expect.element(page.getByText('This field is required')).not.toBeInTheDocument();
		expect(form.isDirty).toBe(false);
	});

	it('has no axe violations with the errors shown', async () => {
		const form = new FormController();
		render(N6FormHarness, { form });
		await page.getByRole('button', { name: 'Send' }).click();
		await expect.element(page.getByText('Fix 3 errors to continue')).toBeVisible();
		await wait(200);
		const result = await axe.run(page.getByTestId('gallery').element());
		expect(result.violations.map((v) => v.id)).toEqual([]);
	});
});

describe('UnsavedChangesGuard', () => {
	it('asks before leaving with changes, once, and answers Keep editing on Escape', async () => {
		const form = new FormController();
		const unsaved = new UnsavedChangesController();
		render(N6FormHarness, { form, unsaved });
		expect(await unsaved.confirmLeave()).toBe(true);
		el(name()).focus();
		await userEvent.keyboard('!');
		await expect.poll(() => unsaved.hasChanges).toBe(true);
		const first = unsaved.confirmLeave();
		const dialog = page.getByRole('alertdialog', { name: 'Discard unsaved changes?' });
		await expect.element(dialog).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Keep editing' })).toHaveFocus();
		expect(await unsaved.confirmLeave()).toBe(false);
		expect(document.querySelectorAll('[role="alertdialog"]')).toHaveLength(1);
		await userEvent.keyboard('{Escape}');
		expect(await first).toBe(false);
		const second = unsaved.confirmLeave();
		await page.getByRole('button', { name: 'Discard' }).click();
		expect(await second).toBe(true);
	});

	it('saves through onSave and leaves only when the save succeeds', async () => {
		const form = new FormController();
		const unsaved = new UnsavedChangesController();
		let saved = false;
		render(N6FormHarness, { form, unsaved, onSave: () => saved });
		el(name()).focus();
		await userEvent.keyboard('!');
		const failed = unsaved.confirmLeave();
		await page.getByRole('button', { name: 'Save' }).click();
		expect(await failed).toBe(false);
		saved = true;
		const done = unsaved.confirmLeave();
		await page.getByRole('button', { name: 'Save' }).click();
		expect(await done).toBe(true);
	});

	it('asks a window close guard while there are changes', async () => {
		const form = new FormController();
		const handlers: (() => Promise<boolean>)[] = [];
		const window = Object.assign(new FakeWindowController(), {
			addCloseHandler(handler: () => Promise<boolean>) {
				handlers.push(handler);
				return () => handlers.splice(handlers.indexOf(handler), 1);
			}
		});
		render(N6FormHarness, { form, window });
		expect(handlers).toHaveLength(0);
		el(name()).focus();
		await userEvent.keyboard('!');
		await expect.poll(() => handlers.length).toBe(1);
		const closing = handlers[0]?.();
		await page.getByRole('button', { name: 'Discard' }).click();
		expect(await closing).toBe(true);
		el(name()).focus();
		await userEvent.keyboard('{Backspace}');
		await expect.poll(() => handlers.length).toBe(0);
	});
});
