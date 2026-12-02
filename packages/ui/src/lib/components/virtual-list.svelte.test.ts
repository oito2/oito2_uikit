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
import { createRawSnippet } from 'svelte';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import N5Harness from '../../tests/N5Harness.svelte';
import { AsyncListController } from '../collections/async-list-controller.svelte.js';
import { ListCollection } from '../collections/list-collection.js';
import { SelectionController } from '../collections/selection-controller.svelte.js';

/** Returns `count` items named "Item 1", "Item 2"…, every tenth one disabled when asked. */
function items(count: number, options: { disableTens?: boolean } = {}) {
	return new ListCollection(
		Array.from({ length: count }, (_, i) => ({ id: `item-${i + 1}`, name: `Item ${i + 1}` })),
		{
			getValue: (item) => item.id,
			getLabel: (item) => item.name,
			isDisabled: (item) => (options.disableTens ?? false) && item.id.endsWith('0')
		}
	);
}

const option = (name: string) => page.getByRole('option', { name, exact: true });
const listbox = () => page.getByRole('listbox');

describe('VirtualList', () => {
	it('renders only the rows in view of a long list and moves through it with the keyboard', async () => {
		const log: string[] = [];
		const collection = items(10_000);
		render(N5Harness, {
			list: {
				collection,
				'aria-label': 'Items',
				onActivate: (item: { id: string }) => log.push(item.id)
			}
		});
		const list = listbox();
		await expect.element(option('Item 1')).toBeVisible();
		expect(document.querySelectorAll('[role="option"]').length).toBeLessThan(40);
		await expect.element(option('Item 1')).toHaveAttribute('aria-setsize', '10000');
		el(list).focus();
		await expect
			.element(list)
			.toHaveAttribute('aria-activedescendant', el(option('Item 1')).id);
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(option('Item 2')).toHaveAttribute('aria-selected', 'true');
		await userEvent.keyboard('{PageDown}');
		// A page is the rows in view less one, so the selection lands well past Item 2.
		const paged = () =>
			Number(
				document
					.querySelector('[role="option"][aria-selected="true"]')
					?.textContent?.replace(/\D/g, '')
			);
		await expect.poll(paged).toBeGreaterThan(5);
		await userEvent.keyboard('{End}');
		await expect.element(option('Item 10000')).toHaveAttribute('aria-selected', 'true');
		await expect.element(option('Item 10000')).toBeInViewport();
		await userEvent.keyboard('{Home}');
		await expect.element(option('Item 1')).toBeInViewport();
		await userEvent.keyboard('{Enter}');
		expect(log).toEqual(['item-1']);
		// Typing jumps to the next label that starts with the typed text.
		await userEvent.keyboard('i');
		await expect.element(option('Item 2')).toHaveAttribute('aria-selected', 'true');
		await option('Item 3').dblClick();
		expect(log).toEqual(['item-1', 'item-3']);
	});

	it('moves a page at a time, skipping disabled items, and extends a multiple selection', async () => {
		const collection = items(200, { disableTens: true });
		const controller = new SelectionController(collection, { mode: 'multiple' });
		render(N5Harness, { list: { collection, controller, 'aria-label': 'Items' } });
		const list = listbox();
		await expect.element(list).toHaveAttribute('aria-multiselectable', 'true');
		el(list).focus();
		await userEvent.keyboard('{Shift>}{PageDown}{/Shift}');
		const selected = controller.selectedValues;
		expect(selected.length).toBeGreaterThan(3);
		expect(selected).not.toContain('item-10');
		await userEvent.keyboard('{Control>}a{/Control}');
		expect(controller.selectedValues).toHaveLength(180);
		const check = el(option('Item 1')).querySelector('.oito2-virtual-list-check');
		expect(getComputedStyle(check as Element).opacity).toBe('1');
		await userEvent.keyboard(' ');
		expect(controller.isSelected(el(list).getAttribute('aria-activedescendant') ?? '')).toBe(
			false
		);
	});

	it('measures rows of variable height and reveals a far row fully', async () => {
		const collection = new ListCollection(
			Array.from(
				{ length: 500 },
				(_, i) => `Row ${i + 1}` + (i % 3 === 0 ? ' long'.repeat(40) : '')
			)
		);
		render(N5Harness, {
			list: { collection, variableHeight: true, 'aria-label': 'Notes' }
		});
		const first = document.querySelector<HTMLElement>('[role="option"]') as HTMLElement;
		await expect.poll(() => first.offsetHeight).toBeGreaterThan(40);
		const list = listbox();
		el(list).focus();
		await userEvent.keyboard('{End}');
		const last = page.getByRole('option', { name: /^Row 500$/ });
		await expect.element(last).toBeInViewport({ ratio: 1 });
		await userEvent.keyboard('{Home}');
		await expect.element(page.getByRole('option', { name: /^Row 1 long/ })).toBeInViewport();
	});

	it('loads the next page near the end and shows the loading and error rows', async () => {
		let fail = false;
		const loader = new AsyncListController<string, number>({
			load: async ({ cursor }) => {
				await wait(30);
				if (fail) throw new Error('offline');
				const start = cursor ?? 0;
				return {
					items: Array.from({ length: 20 }, (_, i) => `Entry ${start + i + 1}`),
					cursor: start + 20 < 60 ? start + 20 : null
				};
			}
		});
		const reachedEnd: number[] = [];
		const props = $state({
			list: {
				collection: new ListCollection<string>([]),
				loader,
				'aria-label': 'Entries',
				onReachEnd: () => reachedEnd.push(loader.items.length)
			}
		});
		$effect.root(() => {
			$effect(() => {
				props.list.collection = new ListCollection(loader.items);
			});
		});
		render(N5Harness, props);
		void loader.reload();
		await expect.element(page.getByRole('status')).toHaveTextContent('Loading');
		await expect.element(option('Entry 1')).toBeVisible();
		const frame = el(listbox()).parentElement as HTMLElement;
		frame.scrollTop = frame.scrollHeight;
		await expect.poll(() => loader.items.length).toBe(40);
		expect(reachedEnd.length).toBeGreaterThan(0);
		fail = true;
		frame.scrollTop = frame.scrollHeight;
		await expect.element(page.getByText("Couldn't load the items")).toBeVisible();
		fail = false;
		await page.getByRole('button', { name: 'Retry' }).click();
		await expect.poll(() => loader.items.length).toBe(60);
		await expect.element(page.getByText("Couldn't load the items")).not.toBeInTheDocument();
	});

	it('shows "No items" or the empty snippet, and the header and footer', async () => {
		const empty = createRawSnippet(() => ({ render: () => '<p>Nothing here</p>' }));
		const header = createRawSnippet(() => ({ render: () => '<p>Top</p>' }));
		const footer = createRawSnippet(() => ({ render: () => '<p>Bottom</p>' }));
		const props = $state({
			list: {
				collection: new ListCollection<string>([]),
				'aria-label': 'Empty',
				header,
				footer
			} as Record<string, unknown>
		});
		render(N5Harness, props as never);
		await expect.element(page.getByText('No items')).toBeVisible();
		await expect.element(page.getByText('Top')).toBeVisible();
		await expect.element(page.getByText('Bottom')).toBeVisible();
		props.list = { ...props.list, empty };
		await expect.element(page.getByText('Nothing here')).toBeVisible();
	});

	it('has no axe violations', async () => {
		const collection = items(50, { disableTens: true });
		render(N5Harness, {
			list: {
				collection,
				controller: new SelectionController(collection, {
					mode: 'multiple',
					initialValues: ['item-2']
				}),
				'aria-label': 'Items'
			}
		});
		el(listbox()).focus();
		await userEvent.keyboard('{ArrowDown}');
		const result = await axe.run(page.getByTestId('gallery').element());
		expect(result.violations.map((v) => v.id)).toEqual([]);
	});
});
