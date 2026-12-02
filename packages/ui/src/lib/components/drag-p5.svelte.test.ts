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
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import N5Harness from '../../tests/N5Harness.svelte';
import N5TreeHarness from '../../tests/N5TreeHarness.svelte';
import N6ReorderHarness from '../../tests/N6ReorderHarness.svelte';
import { ListCollection } from '../collections/list-collection.js';
import { TreeCollection, type TreeNode } from '../collections/tree-collection.js';
import { TreeController } from './tree/tree-controller.svelte.js';

const option = (name: string) => page.getByRole('option', { name, exact: true });
const announced = () =>
	[...document.querySelectorAll('[aria-live]')].map((region) => region.textContent).join(' ');

/** Drags the row `from` with the mouse to `fraction` of the height of the row `to`. */
async function drag(from: Element, to: Element, fraction: number) {
	const box = to.getBoundingClientRect();
	await userEvent.dragAndDrop(page.elementLocator(from), page.elementLocator(to), {
		targetPosition: { x: box.width / 2, y: box.height * fraction }
	} as never);
}

describe('reordering lists', () => {
	it('moves list box items by dragging and with Alt and the arrows, but not disabled ones', async () => {
		const log: string[] = [];
		render(N6ReorderHarness, { log });
		await drag(el(option('Alpha')), el(option('Gamma')), 0.75);
		expect(log).toEqual(['0->2']);
		await expect.poll(announced).toContain('Moved Alpha to position 3 of 4');
		el(page.getByRole('listbox')).focus();
		await userEvent.keyboard('{Home}{Alt>}{ArrowDown}{/Alt}');
		expect(log).toEqual(['0->2', '0->1']);
		await userEvent.keyboard('{End}{Alt>}{ArrowUp}{/Alt}');
		// Delta is disabled: the active row is the last enabled one, Alpha, at 2.
		expect(log.at(-1)).toBe('2->1');
		await drag(el(option('Delta')), el(option('Beta')), 0.25);
		expect(log).toHaveLength(3);
	});

	it('drags a list box item by its grip only, with dragHandle', async () => {
		const log: string[] = [];
		render(N6ReorderHarness, { log, dragHandle: true });
		await drag(el(option('Alpha')), el(option('Gamma')), 0.75);
		expect(log).toEqual([]);
		const grip = el(option('Alpha')).querySelector('.oito2-list-box-item-grip') as Element;
		await drag(grip, el(option('Gamma')), 0.75);
		expect(log).toEqual(['0->2']);
	});

	it('reorders the rows of a virtual list and a data table', async () => {
		const log: string[] = [];
		const collection = new ListCollection(['One', 'Two', 'Three', 'Four']);
		render(N5Harness, {
			list: {
				collection,
				'aria-label': 'Numbers',
				onReorder: (from: number, to: number) => log.push(`${from}->${to}`)
			}
		});
		await drag(el(option('Four')), el(option('One')), 0.2);
		expect(log).toEqual(['3->0']);
		el(page.getByRole('listbox')).focus();
		await userEvent.keyboard('{Home}{ArrowDown}{Alt>}{ArrowDown}{/Alt}');
		expect(log).toEqual(['3->0', '1->2']);
	});

	it('reorders data table rows by dragging the whole row', async () => {
		const log: string[] = [];
		render(N5Harness, {
			table: {
				collection: new ListCollection(['Red', 'Green', 'Blue']),
				columns: [{ id: 'name', label: 'Name' }],
				'aria-label': 'Colors',
				onReorder: (from: number, to: number) => log.push(`${from}->${to}`)
			}
		});
		const row = (name: string) => el(page.getByRole('row', { name }));
		await drag(row('Red'), row('Blue'), 0.75);
		expect(log).toEqual(['0->2']);
	});
});

describe('moving tree nodes', () => {
	/** A tree of folders: a (a1, a2), b (b1), c (lazy, no children yet) and the leaf d. */
	function tree() {
		return new TreeCollection([
			{
				value: 'a',
				children: [{ value: 'a1' }, { value: 'a2' }]
			},
			{ value: 'b', children: [{ value: 'b1' }] },
			{ value: 'c', children: [] },
			{ value: 'd' }
		]);
	}
	const item = (name: string) => page.getByRole('treeitem', { name, exact: true });

	it('drops before, into and after rows, and refuses drops into a dragged node', async () => {
		const moves: string[] = [];
		const props = $state({
			tree: {
				collection: tree(),
				controller: new TreeController({ expanded: ['a'] }),
				'aria-label': 'Nodes',
				onMove: (nodes: TreeNode[], parent: string | null, index: number) =>
					moves.push(`${nodes.map((n) => n.value).join(',')}>${parent}@${index}`)
			}
		});
		render(N5TreeHarness, props);
		await drag(el(item('d')), el(item('b')), 0.5);
		expect(moves).toEqual(['d>b@1']);
		await drag(el(item('d')), el(item('a1')), 0.1);
		expect(moves.at(-1)).toBe('d>a@0');
		// The first drop opened b: after an open branch goes in as its first child.
		await drag(el(item('d')), el(item('b')), 0.9);
		expect(moves.at(-1)).toBe('d>b@0');
		await drag(el(item('d')), el(item('c')), 0.1);
		expect(moves.at(-1)).toBe('d>null@2');
		// Into itself: a can't go into a1.
		await drag(el(item('a')), el(item('a1')), 0.9);
		expect(moves).toHaveLength(4);
		await expect.poll(announced).toContain('Moved d to the top level, position 3');
		expect(moves).toHaveLength(4);
	});

	it('moves the active node with Alt and the arrows, loading a lazy branch first', async () => {
		const moves: string[] = [];
		const loads: string[] = [];
		const props = $state({
			tree: {
				collection: tree(),
				controller: new TreeController({ expanded: ['a'] }),
				'aria-label': 'Nodes',
				onMove: (nodes: TreeNode[], parent: string | null, index: number) => {
					moves.push(`${nodes.map((n) => n.value).join(',')}>${parent}@${index}`);
					props.tree.collection = props.tree.collection.move(
						nodes.map((n) => n.value),
						parent,
						{ index }
					);
				},
				onLoadChildren: async (node: TreeNode) => {
					loads.push(node.value);
					await wait(20);
					props.tree.collection = props.tree.collection.insert(node.value, [
						{ value: `${node.value}1` },
						{ value: `${node.value}2` }
					]);
				}
			}
		});
		render(N5TreeHarness, props);
		el(page.getByRole('tree')).focus();
		// a, a1, a2, b, c, d: the active row goes to d, after the lazy branch c.
		await userEvent.keyboard('{End}{Alt>}{ArrowRight}{/Alt}');
		await expect.poll(() => moves.length).toBe(1);
		expect(loads).toEqual(['c']);
		expect(moves[0]).toBe('d>c@2');
		await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
		await expect.poll(() => moves.length).toBe(2);
		expect(moves[1]).toBe('d>null@3');
		await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
		await expect.poll(() => moves.length).toBe(3);
		expect(moves[2]).toBe('d>null@2');
	});

	it('drags the selected nodes together, the topmost of them only', async () => {
		const moves: string[] = [];
		const controller = new TreeController({ selectionMode: 'multiple', selected: ['a2', 'd'] });
		render(N5TreeHarness, {
			tree: {
				collection: tree(),
				controller,
				'aria-label': 'Nodes',
				onMove: (nodes: TreeNode[], parent: string | null, index: number) =>
					moves.push(`${nodes.map((n) => n.value).join(',')}>${parent}@${index}`)
			}
		});
		await drag(el(item('d')), el(item('b')), 0.5);
		expect(moves).toEqual(['a2,d>b@1']);
		controller.setSelected(['a', 'a2']);
		await drag(el(item('a')), el(item('b')), 0.5);
		expect(moves.at(-1)).toBe('a>b@1');
	});
});
