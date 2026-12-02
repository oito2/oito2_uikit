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
import N5TreeHarness from '../../tests/N5TreeHarness.svelte';
import { TreeCollection, type TreeNode } from '../collections/tree-collection.js';
import { ContextMenuController } from './context-menu/context-menu-controller.svelte.js';
import { ColumnWidth, type TableColumn } from './table/table-column.js';
import { TreeController } from './tree/tree-controller.svelte.js';

interface File {
	size: number;
	kind: string;
}

/** A small file tree with sizes and kinds. */
function files(): TreeCollection<File> {
	const file = (value: string, size: number): TreeNode<File> => ({
		value,
		label: value.split('/').at(-1),
		data: { size, kind: 'File' }
	});
	return new TreeCollection<File>([
		{
			value: 'docs',
			label: 'docs',
			data: { size: 0, kind: 'Folder' },
			children: [file('docs/a.md', 120), file('docs/b.md', 340)]
		},
		{ value: 'src', label: 'src', data: { size: 0, kind: 'Folder' }, children: [] },
		file('README.md', 2048),
		{ value: 'locked', label: 'locked', disabled: true, data: { size: 1, kind: 'File' } }
	]);
}

const item = (name: string) => page.getByRole('treeitem', { name, exact: true });

describe('TreeView, N5', () => {
	it('checks through checkState and onCheckChange, leaving the controller alone', async () => {
		const states = new Map<string, boolean | 'mixed'>([
			['docs', 'mixed'],
			['README.md', true]
		]);
		const changes: [string, boolean][] = [];
		const controller = new TreeController();
		render(N5TreeHarness, {
			tree: {
				collection: files(),
				controller,
				checkable: true,
				checkState: (node: TreeNode) => states.get(node.value) ?? false,
				onCheckChange: (node: TreeNode, checked: boolean) =>
					changes.push([node.value, checked]),
				'aria-label': 'Files'
			}
		});
		await expect.element(item('docs')).toHaveAttribute('aria-checked', 'mixed');
		await expect.element(item('README.md')).toHaveAttribute('aria-checked', 'true');
		el(page.getByRole('tree')).focus();
		await userEvent.keyboard(' ');
		el(item('README.md')).querySelector<HTMLElement>('.oito2-tree-view-check')?.click();
		expect(changes).toEqual([
			['docs', true],
			['README.md', false]
		]);
		expect(controller.checked.size).toBe(0);
	});

	it('marks pending rows with a dot and a description', async () => {
		render(N5TreeHarness, {
			tree: {
				collection: files(),
				isPending: (node: TreeNode) => node.value === 'README.md',
				'aria-label': 'Files'
			}
		});
		await expect.element(item('README.md')).toHaveAccessibleDescription('Pending change');
		expect(el(item('README.md')).querySelector('.oito2-tree-view-pending')).not.toBeNull();
		expect(el(item('docs')).querySelector('.oito2-tree-view-pending')).toBeNull();
	});

	it('reports context menus from the pointer and the keyboard, and opens one at the point', async () => {
		const calls: string[] = [];
		const menu = new ContextMenuController();
		const controller = new TreeController({ selectionMode: 'multiple', selected: ['docs'] });
		const log: string[] = [];
		render(N5TreeHarness, {
			menu,
			log,
			tree: {
				collection: files(),
				controller,
				'aria-label': 'Files',
				onContextMenu: (
					node: TreeNode,
					at: { x: number; y: number },
					byKeyboard: boolean
				) => {
					calls.push(`${node.value}:${byKeyboard}`);
					menu.open({ at, focusFirstItem: byKeyboard });
				}
			}
		});
		const readme = el(item('README.md'));
		const box = readme.getBoundingClientRect();
		const event = new MouseEvent('contextmenu', {
			bubbles: true,
			cancelable: true,
			clientX: box.left + 20,
			clientY: box.top + 5,
			button: 2
		});
		readme.dispatchEvent(event);
		expect(event.defaultPrevented).toBe(true);
		expect(calls).toEqual(['README.md:false']);
		expect([...controller.selected]).toEqual(['README.md']);
		await expect.element(page.getByRole('menu', { name: 'Node actions' })).toBeVisible();
		const panel = el(page.getByRole('menu', { name: 'Node actions' })).getBoundingClientRect();
		expect(Math.abs(panel.left - (box.left + 20))).toBeLessThan(48);
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('menu')).not.toBeInTheDocument();

		el(page.getByRole('tree')).focus();
		await userEvent.keyboard('{Home}{Shift>}{F10}{/Shift}');
		expect(calls).toEqual(['README.md:false', 'docs:true']);
		await expect.element(page.getByRole('menuitem', { name: 'Open' })).toHaveFocus();
		const docs = el(item('docs')).getBoundingClientRect();
		const opened = el(page.getByRole('menu')).getBoundingClientRect();
		expect(Math.abs(opened.top - docs.bottom)).toBeLessThan(48);
		await userEvent.keyboard('{Enter}');
		expect(log).toEqual(['menu:open']);

		el(item('locked')).dispatchEvent(
			new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 })
		);
		expect(calls).toHaveLength(2);
	});

	it('shows columns as a tree grid with a fixed header and resizable columns', async () => {
		const resized: string[] = [];
		const columns: TableColumn<TreeNode<File>>[] = [
			{ id: 'name', label: 'Name', resizable: true },
			{
				id: 'size',
				label: 'Size',
				width: ColumnWidth.fixed(90),
				align: 'end',
				text: (node) => String(node.data?.size ?? '')
			},
			{
				id: 'kind',
				label: 'Kind',
				width: ColumnWidth.fixed(90),
				text: (node) => node.data?.kind ?? ''
			}
		];
		render(N5TreeHarness, {
			tree: {
				collection: files(),
				controller: new TreeController({ expanded: ['docs'] }),
				columns,
				onColumnResize: (id: string, width: number) =>
					resized.push(`${id}:${Math.round(width)}`),
				'aria-label': 'Files'
			}
		});
		const grid = page.getByRole('treegrid', { name: 'Files' });
		await expect.element(grid).toHaveAttribute('aria-colcount', '3');
		await expect.element(page.getByRole('columnheader', { name: 'Size' })).toBeVisible();
		const row = page.getByRole('row', { name: /a\.md 120 File/ });
		await expect.element(row).toHaveAttribute('aria-level', '2');
		const cells = el(row).querySelectorAll<HTMLElement>('[role="gridcell"]');
		expect([...cells].map((cell) => cell.textContent?.trim())).toEqual(['a.md', '120', 'File']);
		expect(cells[1]?.getBoundingClientRect().width).toBeCloseTo(90, 0);
		el(page.getByRole('separator', { name: 'Resize column Name' })).focus();
		const before = el(page.getByRole('columnheader', { name: 'Name' })).getBoundingClientRect()
			.width;
		await userEvent.keyboard('{ArrowLeft}');
		expect(resized).toEqual([`name:${Math.round(before - 8)}`]);
		await expect
			.poll(() => (cells[0] as HTMLElement).getBoundingClientRect().width)
			.toBeCloseTo(before - 8, 0);
		// The arrows pressed in the header don't move the tree.
		expect(el(grid).getAttribute('aria-activedescendant')).toBeNull();
		const result = await axe.run(page.getByTestId('gallery').element());
		expect(result.violations.map((v) => v.id)).toEqual([]);
	});

	it('loads an empty branch opened from code and loads it again on reloadChildren', async () => {
		const loads: string[] = [];
		const controller = new TreeController();
		render(N5TreeHarness, {
			tree: {
				collection: files(),
				controller,
				'aria-label': 'Files',
				onLoadChildren: async (node: TreeNode) => {
					loads.push(node.value);
					await wait(10);
				}
			}
		});
		controller.setExpanded('src', true);
		await expect.poll(() => loads).toEqual(['src']);
		await wait(50);
		expect(loads).toEqual(['src']);
		controller.reloadChildren('src');
		await expect.poll(() => loads).toEqual(['src', 'src']);
		controller.setExpanded('src', false);
		controller.reloadChildren('src');
		await wait(50);
		expect(loads).toEqual(['src', 'src']);
		controller.setExpanded('src', true);
		await expect.poll(() => loads).toEqual(['src', 'src', 'src']);
	});

	it('renders and checks a tree of 50 000 nodes quickly with controlled check states', async () => {
		const roots: TreeNode[] = Array.from({ length: 500 }, (_, i) => ({
			value: `r${i}`,
			label: `Folder ${i}`,
			children: Array.from({ length: 99 }, (_, j) => ({
				value: `r${i}-${j}`,
				label: `Item ${j}`
			}))
		}));
		const collection = new TreeCollection(roots);
		const checked = new Set<string>();
		const controller = new TreeController({ expanded: roots.map((root) => root.value) });
		const start = performance.now();
		render(N5TreeHarness, {
			tree: {
				collection,
				controller,
				checkable: true,
				checkState: (node: TreeNode) => checked.has(node.value),
				onCheckChange: (node: TreeNode, value: boolean) => {
					if (value) checked.add(node.value);
					else checked.delete(node.value);
				},
				'aria-label': 'Big'
			}
		});
		await expect.element(item('Folder 0')).toBeVisible();
		const rendered = performance.now() - start;
		el(page.getByRole('tree')).focus();
		const moveStart = performance.now();
		await userEvent.keyboard('{End}');
		await expect.element(item('Item 98')).toBeVisible();
		const moved = performance.now() - moveStart;
		expect(document.querySelectorAll('[role="treeitem"]').length).toBeLessThan(40);
		expect(rendered).toBeLessThan(3000);
		expect(moved).toBeLessThan(1500);
	});
});
