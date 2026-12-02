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

import Save from '@lucide/svelte/icons/save';
import Upload from '@lucide/svelte/icons/upload';
import WifiOff from '@lucide/svelte/icons/wifi-off';
import { el } from '@oito2/ui-test-utils';
import axe from 'axe-core';
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Button from './button/Button.svelte';
import IconButton from './button/IconButton.svelte';
import type { IconComponent } from './icon.js';
import StatusPill from './info/StatusPill.svelte';
import Skeleton from './skeleton/Skeleton.svelte';
import SkeletonSwitcher from './skeleton/SkeletonSwitcher.svelte';
import StatusPage from './status-page/StatusPage.svelte';

/** Returns the axe violations inside `element`, as `rule: target` lines. */
async function violations(element: Element): Promise<string[]> {
	const result = await axe.run(element);
	return result.violations.map(
		(v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`
	);
}

/** Returns a snippet that renders `html`, which must have a single root element. */
const html = (markup: string) => createRawSnippet(() => ({ render: () => markup }));

/** Returns the accessible description of `element` from its `aria-describedby` ids. */
function description(element: Element): string {
	return (element.getAttribute('aria-describedby') ?? '')
		.split(/\s+/)
		.filter(Boolean)
		.map((id) => document.getElementById(id)?.textContent ?? '')
		.join(' ');
}

/** Whether a `prefers-reduced-motion: reduce` rule in the page stops the animation of `selector`. */
function stillWithReducedMotion(selector: string): boolean {
	const visit = (rules: CSSRuleList, reduced: boolean): boolean => {
		for (const rule of Array.from(rules)) {
			if (rule instanceof CSSMediaRule) {
				if (visit(rule.cssRules, reduced || rule.conditionText.includes('reduced-motion')))
					return true;
			} else if (rule instanceof CSSStyleRule) {
				if (
					reduced &&
					rule.selectorText.includes(selector) &&
					rule.style.animationName === 'none'
				)
					return true;
			} else if ('cssRules' in rule && visit((rule as CSSGroupingRule).cssRules, reduced)) {
				return true;
			}
		}
		return false;
	};
	return Array.from(document.styleSheets).some((sheet) => visit(sheet.cssRules, false));
}

describe('StatusPill', () => {
	it('shows a dot, an icon or a spinner and reads the label and the busy state', async () => {
		const props = $state({ label: 'Synced', busy: false });
		render(StatusPill, props);
		const pill = document.querySelector('.oito2-status-pill') as HTMLElement;
		expect(pill.dataset.type).toBe('neutral');
		expect(pill.querySelector('.dot')).not.toBeNull();
		await expect.element(page.getByText('Synced')).toBeVisible();
		props.busy = true;
		await expect.poll(() => pill.querySelector('.oito2-circular-progress')).not.toBeNull();
		expect(pill.querySelector('.dot')).toBeNull();
		expect(pill.textContent?.replace(/\s+/g, ' ').trim()).toBe('Synced Loading');
		expect(await violations(pill)).toEqual([]);
	});

	it('tints by type, replaces the dot with an icon and reads the semantic label', async () => {
		render(StatusPill, {
			label: 'Offline',
			type: 'danger',
			icon: WifiOff as IconComponent,
			semanticLabel: 'Connection offline'
		});
		const pill = document.querySelector('.oito2-status-pill') as HTMLElement;
		expect(pill.dataset.type).toBe('danger');
		expect(pill.querySelector('.dot')).toBeNull();
		expect(pill.querySelector('svg')).not.toBeNull();
		expect(pill.querySelector('.label')?.getAttribute('aria-hidden')).toBe('true');
		await expect.element(page.getByText('Connection offline')).toBeInTheDocument();
		expect(await violations(pill)).toEqual([]);
	});

	it('shows the tooltip on hover', async () => {
		render(StatusPill, { label: 'Last sync 10:42', tooltip: 'Every file is up to date' });
		await page.getByText('Last sync 10:42').hover();
		await expect
			.element(page.getByRole('tooltip'))
			.toHaveTextContent('Every file is up to date');
		const pill = document.querySelector('.oito2-status-pill') as HTMLElement;
		expect(await violations(pill.parentElement as Element)).toEqual([]);
	});
});

describe('Skeleton', () => {
	it('draws text lines, a circle and a rectangle hidden from assistive technologies', async () => {
		render(Skeleton, {
			lines: 3,
			lineHeight: 10,
			style: 'width: 300px',
			'data-testid': 'text'
		});
		const text = el(page.getByTestId('text'));
		expect(text.getAttribute('aria-hidden')).toBe('true');
		const lines = [...text.querySelectorAll<HTMLElement>('.line')];
		expect(lines).toHaveLength(3);
		const [first, , last] = lines as [HTMLElement, HTMLElement, HTMLElement];
		expect(first.getBoundingClientRect().width).toBeCloseTo(300, 0);
		expect(last.getBoundingClientRect().width).toBeCloseTo(180, 0);
		expect(first.getBoundingClientRect().height).toBeCloseTo(10, 0);
		expect(getComputedStyle(text).animationName).not.toBe('none');

		render(Skeleton, { shape: 'circle', size: 48, 'data-testid': 'circle' });
		const circle = el(page.getByTestId('circle'));
		expect(circle.getBoundingClientRect().width).toBeCloseTo(48, 0);
		expect(circle.getBoundingClientRect().height).toBeCloseTo(48, 0);

		render(Skeleton, { shape: 'rect', width: 120, height: 32, 'data-testid': 'rect' });
		const rect = el(page.getByTestId('rect'));
		expect(rect.getBoundingClientRect().width).toBeCloseTo(120, 0);
		expect(rect.getBoundingClientRect().height).toBeCloseTo(32, 0);
	});

	it('stands still when the system asks to reduce motion', () => {
		render(Skeleton);
		expect(stillWithReducedMotion('oito2-skeleton')).toBe(true);
	});
});

describe('SkeletonSwitcher', () => {
	it('reads "Loading" once while loading and then shows the content', async () => {
		const props = $state({
			loading: true,
			skeleton: html('<div class="shape">placeholder</div>'),
			children: html('<p>Ada Lovelace</p>'),
			'data-testid': 'switcher'
		});
		render(SkeletonSwitcher, props);
		const root = el(page.getByTestId('switcher'));
		expect(root.getAttribute('aria-busy')).toBe('true');
		expect(root.textContent?.match(/Loading/g)).toHaveLength(1);
		expect(root.querySelector('.shape')?.closest('[aria-hidden="true"]')).not.toBeNull();
		expect(await violations(root)).toEqual([]);
		props.loading = false;
		await expect.element(page.getByText('Ada Lovelace')).toBeVisible();
		expect(root.hasAttribute('aria-busy')).toBe(false);
		await expect.poll(() => root.querySelector('.shape')).toBeNull();
	});
});

describe('StatusPage', () => {
	it('shows the icon, a heading, the description and the actions', async () => {
		render(StatusPage, {
			'data-testid': 'page',
			title: 'No files yet',
			description: 'Drop files here or create one to get started.',
			icon: Save as IconComponent,
			actions: html('<button type="button">New file</button>'),
			style: 'height: 400px; width: 480px'
		});
		await expect
			.element(page.getByRole('heading', { name: 'No files yet', level: 2 }))
			.toBeVisible();
		await expect.element(page.getByRole('button', { name: 'New file' })).toBeVisible();
		const root = el(page.getByTestId('page'));
		expect(root.hasAttribute('tabindex')).toBe(false);
		expect(await violations(root)).toEqual([]);
	});

	it('scrolls as a focusable region named by the title when it does not fit', async () => {
		render(StatusPage, {
			'data-testid': 'page',
			title: 'No results',
			level: 3,
			compact: true,
			description: 'Try other words, check the spelling or clear the filters.',
			icon: Save as IconComponent,
			style: 'height: 80px; width: 240px'
		});
		const root = el(page.getByTestId('page'));
		await expect.poll(() => root.getAttribute('tabindex')).toBe('0');
		await expect.element(page.getByRole('region', { name: 'No results' })).toBeInTheDocument();
		expect(root.scrollHeight).toBeGreaterThan(root.clientHeight);
		expect(await violations(root)).toEqual([]);
	});
});

describe('busy buttons', () => {
	it('keeps the width of a Button, hides its label and ignores clicks and keys', async () => {
		let clicks = 0;
		const props = $state({
			busy: false,
			onclick: () => clicks++,
			children: html('<span>Apply changes</span>')
		});
		render(Button, props);
		const button = page.getByRole('button', { name: 'Apply changes' });
		const idle = el(button).getBoundingClientRect().width;
		await button.click();
		expect(clicks).toBe(1);

		props.busy = true;
		await expect.element(button).toHaveAttribute('aria-busy', 'true');
		expect(el(button).getBoundingClientRect().width).toBeCloseTo(idle, 1);
		expect(description(el(button))).toBe('Loading');
		const label = el(button).querySelector('.oito2-button-label') as HTMLElement;
		expect(getComputedStyle(label).opacity).toBe('0');
		expect(el(button).querySelector('.oito2-button-spinner')).not.toBeNull();
		await button.click();
		el(button).focus();
		await userEvent.keyboard('{Enter}');
		await userEvent.keyboard(' ');
		expect(clicks).toBe(1);
		expect(document.activeElement).toBe(el(button));
		expect(await violations(el(button).parentElement as Element)).toEqual([]);

		props.busy = false;
		await expect.element(button).not.toHaveAttribute('aria-busy');
		await button.click();
		expect(clicks).toBe(2);
	});

	it('puts the spinner in place of the icon of a Button', async () => {
		const props = $state({
			busy: true,
			icon: Save as IconComponent,
			children: html('<span>Save</span>')
		});
		render(Button, props);
		const button = el(page.getByRole('button', { name: 'Save' }));
		const busyWidth = button.getBoundingClientRect().width;
		const icon = button.querySelector('.oito2-button-icon') as Element;
		expect(getComputedStyle(icon).opacity).toBe('0');
		const label = button.querySelector('.oito2-button-label') as HTMLElement;
		expect(getComputedStyle(label).opacity).toBe('1');
		props.busy = false;
		await expect.poll(() => button.querySelector('.oito2-button-spinner')).toBeNull();
		expect(button.getBoundingClientRect().width).toBeCloseTo(busyWidth, 1);
	});

	it('shows a spinner on a busy IconButton and ignores its clicks', async () => {
		let clicks = 0;
		const props = $state({
			busy: true,
			label: 'Upload',
			icon: Upload as IconComponent,
			onclick: () => clicks++
		});
		render(IconButton, props);
		const button = page.getByRole('button', { name: 'Upload' });
		await expect.element(button).toHaveAttribute('aria-busy', 'true');
		expect(description(el(button))).toBe('Loading');
		expect(el(button).querySelector('.oito2-icon-button-spinner')).not.toBeNull();
		await button.click();
		expect(clicks).toBe(0);
		expect(await violations(el(button).parentElement as Element)).toEqual([]);
		props.busy = false;
		await expect.element(button).not.toHaveAttribute('aria-busy');
		await button.click();
		expect(clicks).toBe(1);
	});

	it('keeps the spinner still when the system asks to reduce motion', () => {
		render(Button, { busy: true, children: html('<span>Go</span>') });
		expect(stillWithReducedMotion('spinning')).toBe(true);
	});
});
