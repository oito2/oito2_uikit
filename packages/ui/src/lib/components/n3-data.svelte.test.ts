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

import { el, settleAnimations } from '@oito2/ui-test-utils';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import N3DataHarness from '../../tests/N3DataHarness.svelte';

const schemes = [
	{ name: 'light', mode: 'light', highContrast: false },
	{ name: 'dark', mode: 'dark', highContrast: false },
	{ name: 'light-hc', mode: 'light', highContrast: true }
] as const;

describe('UsageBar', () => {
	it('shows the amounts, the tones and the percentage', async () => {
		render(N3DataHarness, { show: 'usage' });
		const low = page.getByTestId('usage-low');
		await expect.element(low).not.toHaveAttribute('data-tone');
		await expect.element(low.getByRole('progressbar', { name: 'Personal 42%' })).toBeVisible();
		await expect
			.element(page.getByTestId('usage-warning'))
			.toHaveAttribute('data-tone', 'warning');
		await expect.element(page.getByText('7.5 of 10')).toBeVisible();
		const danger = page.getByTestId('usage-danger');
		await expect.element(danger).toHaveAttribute('data-tone', 'danger');
		await expect.element(danger.getByText('14.2 GB of 15 GB')).toBeVisible();
		await expect
			.element(danger.getByRole('progressbar'))
			.toHaveAttribute('aria-valuetext', '95%');
		const over = page.getByTestId('usage-over');
		await expect.element(over).toHaveAttribute('data-tone', 'danger');
		const bar = over.getByRole('progressbar');
		await expect.element(bar).toHaveAttribute('aria-valuenow', '100');
		await expect.element(bar).toHaveAttribute('aria-valuetext', '120%');
		// The compact bar sits over its text.
		expect(el(over).firstElementChild?.getAttribute('role')).toBe('progressbar');
	});
});

describe('AccountSwitcher', () => {
	it('lists the accounts, checks the current one and reports the choice', async () => {
		const log: string[] = [];
		render(N3DataHarness, { show: 'accounts', log, compact: false });
		// The name comes from the visible text, with the status and the count spelled out.
		const trigger = page.getByRole('button', {
			name: /^Ana Souza\s?, Online ana@example\.com 3 pending$/
		});
		await expect
			.element(trigger)
			.toHaveAccessibleDescription('Switch account, current: Ana Souza');
		await trigger.click();
		const menu = page.getByRole('menu');
		await expect.element(menu).toBeVisible();
		await expect.element(menu.getByRole('group', { name: 'Accounts' })).toBeVisible();
		await expect
			.element(page.getByRole('menuitemradio', { name: /^Ana Souza/ }))
			.toHaveAttribute('aria-checked', 'true');
		await expect
			.element(page.getByRole('menuitemradio', { name: /^Bruno Lima/ }))
			.toHaveAttribute('aria-checked', 'false');
		await expect.element(menu.getByText('99+')).toBeVisible();
		await expect.element(page.getByRole('menuitem', { name: 'Add account' })).toBeVisible();
		await expect.element(page.getByRole('menuitem', { name: 'Manage accounts' })).toBeVisible();
		await page.getByRole('menuitemradio', { name: /^Bruno Lima/ }).click();
		expect(log).toEqual(['select:bruno']);
		await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: 'Bruno Lima bruno@example.org 120 pending' }))
			.toHaveAccessibleDescription('Switch account, current: Bruno Lima');
	});

	it('shows only the avatar and a badge when narrow', async () => {
		const log: string[] = [];
		render(N3DataHarness, { show: 'accounts', log, width: 72 });
		const trigger = page.getByRole('button', { name: /^Switch account, current: Ana Souza/ });
		await expect.element(trigger).toBeVisible();
		// The avatar and badge are drawn over the button, outside it, so the button has no visible text.
		expect(el(trigger).textContent?.trim()).toBe('');
		const root = el(trigger).closest('.oito2-account-switcher');
		expect(root?.querySelector('.oito2-badge')?.textContent?.trim()).toBe('3');
		await expect.element(trigger).toHaveAccessibleName(/3 pending/);
		el(trigger).focus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(page.getByRole('menu')).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
	});
});

describe('Sparkline', () => {
	it('is one image named by its summary, skipping values that are not finite', async () => {
		render(N3DataHarness, { show: 'sparkline' });
		const line = page.getByTestId('spark-line');
		await expect.element(line).toHaveAttribute('role', 'img');
		await expect
			.element(line)
			.toHaveAttribute('aria-label', 'Minimum 3, maximum 12, last 11, rising');
		expect(el(line).tabIndex).toBe(-1);
		expect(el(line).querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');

		const gaps = page.getByTestId('spark-gaps');
		await expect
			.element(gaps)
			.toHaveAttribute('aria-label', 'Download speed, Minimum 3, maximum 7, last 5, rising');
		const path = el(gaps).querySelector('path.line')?.getAttribute('d') ?? '';
		// Five finite values make five points; the area is drawn too.
		expect(path.match(/[ML]/g)).toHaveLength(5);
		expect(path).not.toMatch(/NaN|Infinity/);
		expect(el(gaps).querySelector('path.area')).not.toBeNull();
		expect(el(gaps).querySelectorAll('circle')).toHaveLength(6);

		expect(el(page.getByTestId('spark-bars')).querySelectorAll('rect')).toHaveLength(4);
		const empty = page.getByTestId('spark-empty');
		await expect.element(empty).toHaveAttribute('aria-label', 'No data');
		expect(el(empty).querySelector('path, rect, circle')).toBeNull();
	});
});

describe('Breadcrumb', () => {
	it('marks the current location and moves with the arrows', async () => {
		const log: string[] = [];
		render(N3DataHarness, { show: 'breadcrumb', log, width: 640 });
		const nav = page.getByRole('navigation', { name: 'Path' });
		await expect.element(nav).toBeVisible();
		const current = el(nav).querySelector('[aria-current="location"]');
		expect(current?.textContent?.trim()).toBe('Reports');
		await expect
			.element(nav.getByRole('button', { name: 'Show hidden path segments' }))
			.not.toBeInTheDocument();
		el(nav.getByRole('button', { name: 'Computer' })).focus();
		await userEvent.keyboard('{ArrowRight}{ArrowRight}');
		expect(document.activeElement?.textContent?.trim()).toBe('ana');
		await userEvent.keyboard('{ArrowLeft}');
		expect(document.activeElement?.textContent?.trim()).toBe('home');
		await userEvent.keyboard('{Enter}');
		expect(log).toEqual(['select:1']);
		await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
		await expect.element(nav.getByRole('button', { name: 'Edit path' })).toHaveFocus();
	});

	it('collapses the middle segments into a menu in a narrow container', async () => {
		const log: string[] = [];
		render(N3DataHarness, { show: 'breadcrumb', log, width: 260 });
		const nav = page.getByRole('navigation', { name: 'Path' });
		const more = nav.getByRole('button', { name: 'Show hidden path segments' });
		await expect.element(more).toBeVisible();
		expect(el(nav).querySelector('[aria-current="location"]')?.textContent?.trim()).toBe(
			'Reports'
		);
		await expect.element(nav.getByRole('button', { name: 'home' })).not.toBeInTheDocument();
		await more.click();
		await page.getByRole('menuitem', { name: 'home' }).click();
		expect(log).toEqual(['select:1']);
	});

	it('edits the path: Enter submits and Escape cancels', async () => {
		const props = $state({
			show: 'breadcrumb' as const,
			log: [] as string[],
			width: 640,
			value: ''
		});
		render(N3DataHarness, props);
		const nav = page.getByRole('navigation', { name: 'Path' });
		await nav.getByRole('button', { name: 'Edit path' }).click();
		const field = nav.getByRole('textbox', { name: 'Path' });
		await expect.element(field).toHaveFocus();
		await expect.element(field).toHaveValue('Computer/home/ana/Documents/Reports');
		expect(props.value).toBe('Computer/home/ana/Documents/Reports');
		await userEvent.keyboard('/tmp{Enter}');
		expect(props.log).toEqual(['submit:/tmp']);
		await expect.element(field).not.toBeInTheDocument();
		await expect.element(nav.getByRole('button', { name: 'Edit path' })).toHaveFocus();

		await userEvent.keyboard('{Enter}');
		await expect.element(field).toHaveFocus();
		await userEvent.keyboard('x{Escape}');
		await expect.element(field).not.toBeInTheDocument();
		expect(props.log).toEqual(['submit:/tmp']);
		await expect.element(nav.getByRole('button', { name: 'Edit path' })).toHaveFocus();
	});
});

describe('usage, accounts, sparkline and breadcrumb accessibility', () => {
	for (const scheme of schemes) {
		for (const show of ['usage', 'accounts', 'sparkline', 'breadcrumb'] as const) {
			it(`has no axe violations for ${show} in ${scheme.name}`, async () => {
				render(N3DataHarness, {
					show,
					mode: scheme.mode,
					highContrast: scheme.highContrast,
					width: 360
				});
				await document.fonts.ready;
				await settleAnimations();
				const result = await axe.run(page.getByTestId('gallery').element());
				const violations = result.violations.map(
					(v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`
				);
				expect(violations).toEqual([]);
			});
		}
	}
});
