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
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import N6ShortcutsHarness from '../../tests/N6ShortcutsHarness.svelte';
import { shortcutsHelp } from './shortcuts/shortcuts-help.svelte.js';

const dialog = () => page.getByRole('dialog', { name: 'Keyboard shortcuts' });

/** Dispatches a key press with an explicit `code` on the focused element. */
function press(key: string, code: string, modifiers: KeyboardEventInit = {}) {
	const target = document.activeElement ?? document.body;
	target.dispatchEvent(
		new KeyboardEvent('keydown', { key, code, bubbles: true, cancelable: true, ...modifiers })
	);
}

afterEach(() => {
	shortcutsHelp.open = false;
});

describe('ShortcutsHelp', () => {
	it('opens from F1 inside a text field, and once only', async () => {
		render(N6ShortcutsHarness, { log: [] });
		el(page.getByLabelText('Outer field')).focus();
		await userEvent.keyboard('{F1}');
		await expect.element(dialog()).toBeVisible();
		await expect
			.element(page.getByRole('searchbox', { name: 'Search shortcuts' }))
			.toHaveFocus();
		await userEvent.keyboard('{F1}');
		await wait(100);
		expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);
	});

	it('opens from the primary modifier with Shift and the physical slash key', async () => {
		render(N6ShortcutsHarness, { log: [] });
		el(page.getByRole('button', { name: 'Inner button' })).focus();
		press('?', 'Slash', { ctrlKey: true, shiftKey: true });
		await expect.element(dialog()).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(dialog()).not.toBeInTheDocument();
		el(page.getByRole('button', { name: 'Inner button' })).focus();
		// The ABNT2 key right of the right Shift types `/` and `?`.
		press('?', 'IntlRo', { ctrlKey: true, shiftKey: true });
		await expect.element(dialog()).toBeVisible();
	});

	it('lists the commands with shortcuts by group, dims disabled ones and searches them', async () => {
		await page.viewport(1000, 800);
		render(N6ShortcutsHarness, { log: [] });
		el(page.getByRole('button', { name: 'Inner button' })).focus();
		await userEvent.keyboard('{F1}');
		await expect.element(dialog()).toBeVisible();
		const headings = [...el(dialog()).querySelectorAll('h3')].map((h) => h.textContent);
		// The help lists the commands where it is placed: the outer scope, groups in order.
		expect(headings).toEqual(['General', 'File', 'View', 'Go']);
		const open = el(page.getByRole('group', { name: /^Open, shortcut / }));
		const description = document.getElementById(open.getAttribute('aria-describedby') ?? '');
		expect(description?.textContent).toBe('Opens a file from the disk');
		await expect.element(page.getByRole('group', { name: /^Save, shortcuts / })).toBeVisible();
		await expect
			.element(page.getByRole('group', { name: /^Imprimir/ }))
			.toHaveAttribute('aria-disabled', 'true');
		expect(el(dialog()).textContent).not.toContain('About');
		// Wide enough for two columns.
		await expect.poll(() => el(dialog()).querySelector('[data-wide]')).not.toBeNull();

		await userEvent.keyboard('relatorio');
		await expect.element(page.getByRole('group', { name: /^Imprimir/ })).toBeVisible();
		expect(el(dialog()).querySelectorAll('[data-shortcut-row]')).toHaveLength(1);
		await userEvent.keyboard('{Control>}a{/Control}F5');
		await expect.element(page.getByRole('group', { name: /^Refresh/ })).toBeVisible();
		await userEvent.keyboard('{Control>}a{/Control}zzz');
		await expect.element(page.getByRole('status')).toHaveTextContent('No shortcuts found');
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('searchbox')).toHaveValue('');
		await userEvent.keyboard('{ArrowDown}');
		await expect
			.element(page.getByRole('group', { name: /^Keyboard shortcuts, shortcuts F1/ }))
			.toHaveFocus();
		await userEvent.keyboard('{ArrowDown}{ArrowUp}{ArrowUp}');
		await expect.element(page.getByRole('searchbox')).toHaveFocus();
		await userEvent.keyboard('{Escape}');
		await expect.element(dialog()).not.toBeInTheDocument();
	});

	it('has no axe violations', async () => {
		render(N6ShortcutsHarness, { log: [] });
		el(page.getByLabelText('Outer field')).focus();
		await userEvent.keyboard('{F1}');
		await expect.element(dialog()).toBeVisible();
		await wait(300);
		const result = await axe.run(el(dialog()));
		expect(result.violations.map((v) => v.id)).toEqual([]);
	});
});

describe('Commands, nested scopes', () => {
	it('matches the innermost scope against the commands of the whole chain', async () => {
		const log: string[] = [];
		render(N6ShortcutsHarness, { log });
		el(page.getByRole('button', { name: 'Inner button' })).focus();
		await userEvent.keyboard('gj');
		await userEvent.keyboard('k');
		await userEvent.keyboard('gh');
		expect(log).toEqual(['outer:g j', 'outer:k', 'inner:g h']);
	});

	it('runs function keys inside text fields but not plain letters', async () => {
		const log: string[] = [];
		render(N6ShortcutsHarness, { log });
		el(page.getByLabelText('Inner field')).focus();
		await userEvent.keyboard('k{F5}{F2}');
		expect(log).toEqual(['refresh', 'save']);
	});
});
