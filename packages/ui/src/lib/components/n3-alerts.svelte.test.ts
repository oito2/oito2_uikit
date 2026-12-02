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

import { el, settleAnimations, wait } from '@oito2/ui-test-utils';
import axe from 'axe-core';
import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import N3AlertsHarness from '../../tests/N3AlertsHarness.svelte';
import type { AlertStackItem } from './info/AlertStack.svelte';

/** Makes `prefers-reduced-motion: reduce` match until the test ends. */
const originalMatchMedia = window.matchMedia;
function reduceMotion(): void {
	window.matchMedia = (query: string) => {
		if (!query.includes('prefers-reduced-motion'))
			return originalMatchMedia.call(window, query);
		return {
			matches: true,
			media: query,
			onchange: null,
			addEventListener: () => {},
			removeEventListener: () => {},
			addListener: () => {},
			removeListener: () => {},
			dispatchEvent: () => false
		} as MediaQueryList;
	};
}
afterEach(() => {
	window.matchMedia = originalMatchMedia;
});

/** Returns the titles of the alerts a stack shows, in order. */
function titles(): string[] {
	return [...el(page.getByTestId('stack')).querySelectorAll('.oito2-alert .title')].map(
		(node) => node.textContent ?? ''
	);
}

const item = (id: number, type: AlertStackItem['type']): AlertStackItem => ({
	id,
	type,
	title: `Alert ${id}`,
	message: `A ${type} message.`
});

describe('Alert', () => {
	it('announces danger at once, warning politely and the other types not at all', async () => {
		render(N3AlertsHarness, { show: 'alerts' });
		await expect.element(page.getByTestId('alert-danger')).toHaveAttribute('role', 'alert');
		await expect.element(page.getByTestId('alert-warning')).toHaveAttribute('role', 'status');
		for (const type of ['information', 'success', 'important']) {
			expect(el(page.getByTestId(`alert-${type}`)).hasAttribute('role')).toBe(false);
		}
		await expect
			.element(page.getByTestId('alert-warning').getByRole('img', { name: 'Warning' }))
			.toBeVisible();
	});

	it('calls back from its dismiss button and its actions', async () => {
		const log: string[] = [];
		render(N3AlertsHarness, { show: 'alerts', log });
		await expect
			.element(page.getByTestId('alert-information').getByRole('button'))
			.not.toBeInTheDocument();
		const alert = page.getByTestId('dismissible');
		await alert.getByRole('button', { name: 'Retry' }).click();
		await alert.getByRole('button', { name: 'Dismiss' }).click();
		await page.getByTestId('compact').getByRole('button', { name: 'Dismiss' }).click();
		expect(log).toEqual(['retry', 'dismiss', 'compact']);
	});

	it('lays a compact alert out on one row', async () => {
		render(N3AlertsHarness, { show: 'alerts' });
		const compact = el(page.getByTestId('compact'));
		const icon = compact.querySelector('.icon')!.getBoundingClientRect();
		const action = compact.querySelector('.oito2-button')!.getBoundingClientRect();
		const title = compact.querySelector('.title')!.getBoundingClientRect();
		expect(action.left).toBeGreaterThan(title.right);
		expect(
			Math.abs(icon.top + icon.height / 2 - (action.top + action.height / 2))
		).toBeLessThan(2);
	});
});

describe('AlertStack', () => {
	it('orders alerts by severity, then by insertion, up to maxVisible', async () => {
		reduceMotion();
		render(N3AlertsHarness, {
			show: 'stack',
			alerts: [
				item(1, 'information'),
				item(2, 'warning'),
				item(3, 'success'),
				item(4, 'danger'),
				item(5, 'warning')
			]
		});
		await expect.poll(titles).toEqual(['Alert 4', 'Alert 2', 'Alert 5']);
		const more = page.getByRole('button', { name: 'Show 2 more' });
		await expect.element(more).toHaveAttribute('aria-expanded', 'false');
		await more.click();
		await expect.poll(titles).toEqual(['Alert 4', 'Alert 2', 'Alert 5', 'Alert 1', 'Alert 3']);
		const fewer = page.getByRole('button', { name: 'Show fewer' });
		await expect.element(fewer).toHaveAttribute('aria-expanded', 'true');
		await fewer.click();
		await expect.poll(titles).toEqual(['Alert 4', 'Alert 2', 'Alert 5']);
	});

	it('honors maxVisible', async () => {
		reduceMotion();
		render(N3AlertsHarness, {
			show: 'stack',
			maxVisible: 1,
			alerts: [item(1, 'success'), item(2, 'important')]
		});
		await expect.poll(titles).toEqual(['Alert 2']);
		await expect.element(page.getByRole('button', { name: 'Show 1 more' })).toBeVisible();
	});

	it('hides the button when every alert fits', async () => {
		render(N3AlertsHarness, { show: 'stack', alerts: [item(1, 'success')] });
		await expect.poll(titles).toEqual(['Alert 1']);
		await expect.element(page.getByRole('button', { name: /^Show/ })).not.toBeInTheDocument();
	});

	it('removes a dismissed alert at once with reduced motion and reveals a hidden one', async () => {
		reduceMotion();
		const log: string[] = [];
		const props = $state({
			show: 'stack' as const,
			log,
			alerts: [
				item(1, 'danger'),
				item(2, 'warning'),
				item(3, 'information'),
				item(4, 'success')
			]
		});
		render(N3AlertsHarness, props);
		await expect.poll(titles).toEqual(['Alert 1', 'Alert 2', 'Alert 3']);
		await page.getByRole('alert').getByRole('button', { name: 'Dismiss' }).click();
		expect(props.log).toEqual(['dismiss:1']);
		await expect.poll(titles).toEqual(['Alert 2', 'Alert 3', 'Alert 4']);
		await expect.element(page.getByRole('button', { name: /^Show/ })).not.toBeInTheDocument();
	});

	it('shrinks a removed alert out, inert, before dropping it', async () => {
		const props = $state({
			show: 'stack' as const,
			alerts: [item(1, 'danger'), item(2, 'warning')]
		});
		render(N3AlertsHarness, props);
		await expect.poll(titles).toEqual(['Alert 1', 'Alert 2']);
		props.alerts = [item(2, 'warning')];
		await wait(50);
		const leaving = el(page.getByTestId('stack')).querySelector<HTMLElement>('.item');
		expect(leaving?.textContent).toContain('Alert 1');
		expect(leaving?.inert).toBe(true);
		await expect.poll(titles).toEqual(['Alert 2']);
	});
});

describe('PropertyList', () => {
	it('pairs labels and values and shows the copy button on hover or focus', async () => {
		render(N3AlertsHarness, { show: 'property-list' });
		const list = page.getByTestId('properties');
		await expect
			.element(list.getByRole('heading', { name: 'General', level: 3 }))
			.toBeVisible();
		const terms = [...el(list).querySelectorAll('dt')].map((node) => node.textContent);
		expect(terms).toEqual(['Name', 'Location', 'Status', 'Last modified on the server']);
		const copies = list.getByRole('button', { name: 'Copy' });
		expect(copies.elements()).toHaveLength(2);
		const location = el(list).querySelectorAll<HTMLElement>('.oito2-property-list-item')[1]!;
		const copy = location.querySelector<HTMLElement>('button')!;
		expect(copy.getAttribute('aria-describedby')).toContain(location.querySelector('dt')!.id);
		await settleAnimations();
		expect(getComputedStyle(copy).opacity).toBe('0');
		await userEvent.hover(location.querySelector('dd')!);
		await expect.poll(() => getComputedStyle(copy).opacity).toBe('1');
		await userEvent.unhover(location);
		document.body.focus();
		await expect.poll(() => getComputedStyle(copy).opacity).toBe('0');
		await userEvent.keyboard('{Tab}');
		await expect.element(copy).toHaveFocus();
		await expect.poll(() => getComputedStyle(copy).opacity).toBe('1');
	});

	it('aligns the values of every group and stacks labels when narrow', async () => {
		render(N3AlertsHarness, { show: 'property-list', width: 480 });
		const list = el(page.getByTestId('properties'));
		await expect.poll(() => list.hasAttribute('data-stacked')).toBe(false);
		const values = [...list.querySelectorAll('dd')].map((node) => node.getBoundingClientRect());
		expect(new Set(values.map((rect) => Math.round(rect.left))).size).toBe(1);
		// The long label is capped at 40% of the width.
		const labels = [...list.querySelectorAll('dt')].map((node) => node.getBoundingClientRect());
		expect(labels[3]!.width).toBeLessThanOrEqual(480 * 0.4 + 1);
		// End-aligned labels end at the same edge.
		expect(new Set(labels.map((rect) => Math.round(rect.right))).size).toBe(1);

		render(N3AlertsHarness, { show: 'property-list', width: 300 });
		const narrow = el(page.getByTestId('properties').nth(1));
		await expect.poll(() => narrow.hasAttribute('data-stacked')).toBe(true);
		const label = narrow.querySelector('dt')!.getBoundingClientRect();
		const value = narrow.querySelector('dd')!.getBoundingClientRect();
		expect(value.top).toBeGreaterThanOrEqual(label.bottom - 1);
		expect(Math.round(value.left)).toBe(Math.round(label.left));
	});
});

const schemes = [
	{ name: 'light', mode: 'light', highContrast: false },
	{ name: 'dark', mode: 'dark', highContrast: false },
	{ name: 'light-hc', mode: 'light', highContrast: true }
] as const;

describe('alerts and property list accessibility', () => {
	for (const scheme of schemes) {
		for (const show of ['alerts', 'stack', 'property-list'] as const) {
			it(`has no axe violations for ${show} in ${scheme.name}`, async () => {
				render(N3AlertsHarness, {
					show,
					mode: scheme.mode,
					highContrast: scheme.highContrast,
					alerts: [
						item(1, 'danger'),
						item(2, 'success'),
						item(3, 'warning'),
						item(4, 'important')
					]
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
