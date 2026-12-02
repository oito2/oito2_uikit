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
import CodeEditorHarness from '../tests/CodeEditorHarness.svelte';
import type { LineMarker } from './line-marker.js';

const editor = (name = 'Code editor') => page.getByRole('textbox', { name });
const frame = () => document.querySelector('.oito2-code-editor') as HTMLElement;
/** The styles of the colored runs of the editor, in order. */
const colored = () =>
	[...document.querySelectorAll<HTMLElement>('.cm-content span[style]')].map((span) => [
		span.textContent,
		span.style.color
	]);

describe('CodeEditor', () => {
	it('reports the whole code after every edit, not after selection changes', async () => {
		const changes: string[] = [];
		const props = $state({
			editor: {
				defaultValue: 'a\nb',
				onValueChange: (value: string) => changes.push(value)
			}
		});
		render(CodeEditorHarness, props);
		el(editor()).focus();
		await userEvent.keyboard('{Control>}{End}{/Control}{ArrowUp}{ArrowDown}');
		expect(changes).toEqual([]);
		await userEvent.keyboard('x');
		expect(changes).toEqual(['a\nbx']);
		await userEvent.keyboard('{Enter}');
		expect(changes.at(-1)).toBe('a\nbx\n');
	});

	it('takes a new value from outside without reporting it back', async () => {
		const changes: string[] = [];
		const props = $state({
			editor: { value: 'one', onValueChange: (value: string) => changes.push(value) }
		});
		render(CodeEditorHarness, props);
		await expect.element(editor()).toHaveTextContent('one');
		props.editor.value = 'two\nlines';
		await expect.poll(() => el(editor()).textContent).toBe('twolines');
		expect(changes).toEqual([]);
		el(editor()).focus();
		await userEvent.keyboard('{Control>}{End}{/Control}!');
		expect(changes).toEqual(['two\nlines!']);
	});

	it('colors the tokens with the syntax roles of the theme', async () => {
		render(CodeEditorHarness, {
			editor: { defaultValue: 'const answer = 42; // done', language: 'ts' }
		});
		await expect.poll(colored).toContainEqual(['const', 'var(--oito2-syntax-keyword)']);
		expect(colored()).toContainEqual(['42', 'var(--oito2-syntax-number)']);
		expect(colored()).toContainEqual(['// done', 'var(--oito2-syntax-comment)']);
		el(editor()).focus();
		await userEvent.keyboard('{Home}let x = 1;{Enter}');
		await expect.poll(colored).toContainEqual(['let', 'var(--oito2-syntax-keyword)']);
	});

	it('highlights long code in the background and leaves too long code plain', async () => {
		const long = 'const a = 1;\n'.repeat(500);
		render(CodeEditorHarness, { editor: { defaultValue: long, language: 'ts', maxLines: 5 } });
		await expect
			.poll(colored, { timeout: 5000 })
			.toContainEqual(['const', 'var(--oito2-syntax-keyword)']);
		document.body.replaceChildren();
		render(CodeEditorHarness, {
			editor: { defaultValue: 'const a = 1;\n'.repeat(2000), language: 'ts', maxLines: 5 }
		});
		await expect.element(editor()).toBeInTheDocument();
		await wait(400);
		expect(colored()).toEqual([]);
	});

	it('blocks edits when read-only, keeping the text selectable', async () => {
		const changes: string[] = [];
		render(CodeEditorHarness, {
			editor: {
				defaultValue: 'a\nb',
				readOnly: true,
				onValueChange: (v: string) => changes.push(v)
			}
		});
		await expect.element(editor()).toHaveAttribute('aria-readonly', 'true');
		el(editor()).focus();
		await userEvent.keyboard('x{Enter}{Backspace}');
		expect(changes).toEqual([]);
		expect(el(editor()).textContent).toBe('ab');
		await userEvent.keyboard('{Control>}a{/Control}');
		expect(getSelection()?.toString().replace(/\n/g, '')).toBe('ab');
	});

	it('shows markers with their message as a tooltip and as the description', async () => {
		const lineMarkers: Record<number, LineMarker> = {
			1: { type: 'error', message: 'Unexpected token' },
			3: { type: 'warning', message: 'Unused rule' },
			9: { type: 'info', message: 'Past the end' }
		};
		render(CodeEditorHarness, { editor: { defaultValue: 'a\nb\nc', lineMarkers } });
		await expect
			.element(editor())
			.toHaveAccessibleDescription(
				'Line 1, Error: Unexpected token Line 3, Warning: Unused rule'
			);
		const icons = document.querySelectorAll('.oito2-code-editor-marker-icon');
		expect([...icons].map((icon) => icon.getAttribute('data-type'))).toEqual([
			'error',
			'warning'
		]);
		await userEvent.hover(page.elementLocator(icons[1] as Element));
		await expect.element(page.getByRole('tooltip')).toHaveTextContent('Unused rule');
	});

	it('tints the highlighted lines inside the code', async () => {
		render(CodeEditorHarness, {
			editor: { defaultValue: 'a\nb\nc', highlightedLines: [2, 7] }
		});
		await expect
			.poll(() =>
				[...document.querySelectorAll('.oito2-code-editor-highlighted')].map(
					(l) => l.textContent
				)
			)
			.toEqual(['b']);
		const line = document.querySelector('.oito2-code-editor-highlighted') as HTMLElement;
		expect(getComputedStyle(line).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
	});

	it('selects a line when its number is pressed, and hides the numbers on request', async () => {
		const props = $state({ editor: { defaultValue: 'first\nsecond\nthird' } as object });
		render(CodeEditorHarness, props);
		const numbers = () =>
			[...document.querySelectorAll('.cm-lineNumbers .cm-gutterElement')]
				.map((cell) => cell.textContent)
				.filter((text) => text !== '' && (text?.length ?? 0) < 3);
		await expect.poll(numbers).toEqual(expect.arrayContaining(['1', '2', '3']));
		const two = [...document.querySelectorAll('.cm-lineNumbers .cm-gutterElement')].find(
			(cell) => cell.textContent === '2'
		) as Element;
		await userEvent.click(page.elementLocator(two));
		expect(getSelection()?.toString()).toBe('second\n');
		props.editor = { defaultValue: 'first', showLineNumbers: false };
		await expect.poll(() => document.querySelector('.cm-lineNumbers')).toBeNull();
	});

	it('grows with its lines between minLines and maxLines', async () => {
		const props = $state({ editor: { value: 'a', minLines: 3, maxLines: 5 } });
		render(CodeEditorHarness, props);
		const height = () => frame().getBoundingClientRect().height;
		await expect.element(editor()).toBeInTheDocument();
		const three = height();
		props.editor.value = 'a\nb\nc\nd';
		await expect.poll(height).toBeGreaterThan(three);
		const line = height() - three;
		expect(line).toBeGreaterThan(10);
		props.editor.value = 'a\nb\nc\nd\ne\nf\ng\nh';
		await expect.poll(height).toBeCloseTo(three + 2 * line, 0);
		props.editor.value = 'a';
		await expect.poll(height).toBeCloseTo(three, 0);
	});

	it('lets find and save reach the commands around it', async () => {
		const pressed: string[] = [];
		render(CodeEditorHarness, { editor: { defaultValue: 'code' }, pressed });
		el(editor()).focus();
		await userEvent.keyboard('{Control>}f{/Control}{Control>}s{/Control}');
		expect(pressed).toEqual(['find', 'save']);
	});

	it('indents with Tab and leaves with Ctrl+Tab and Ctrl+Shift+Tab', async () => {
		const changes: string[] = [];
		render(CodeEditorHarness, {
			editor: { defaultValue: 'a', onValueChange: (v: string) => changes.push(v) }
		});
		el(editor()).focus();
		await userEvent.keyboard('{End}{Tab}');
		expect(changes.at(-1)).toBe('  a');
		await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
		expect(changes.at(-1)).toBe('a');
		await expect.element(editor()).toHaveFocus();
		await userEvent.keyboard('{Control>}{Tab}{/Control}');
		await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
		el(editor()).focus();
		await userEvent.keyboard('{Control>}{Shift>}{Tab}{/Shift}{/Control}');
		await expect.element(page.getByRole('button', { name: 'Before' })).toHaveFocus();
	});

	it('shows a focus border while focused', async () => {
		render(CodeEditorHarness, { editor: { defaultValue: 'a', label: 'main.ts' } });
		const ring = () => getComputedStyle(frame()).boxShadow;
		await expect.element(editor('main.ts')).toBeInTheDocument();
		const idle = ring();
		el(editor('main.ts')).focus();
		await expect.poll(ring).not.toBe(idle);
	});

	it('has no axe violations in either mode', async () => {
		for (const mode of ['light', 'dark'] as const) {
			document.body.replaceChildren();
			render(CodeEditorHarness, {
				mode,
				editor: {
					defaultValue: 'const a = 1; // one\nlet b = "two";\nb',
					language: 'ts',
					highlightedLines: [1, 2],
					lineMarkers: { 2: { type: 'warning', message: 'Prefer const' } }
				}
			});
			await expect.poll(colored).not.toEqual([]);
			const result = await axe.run(page.getByTestId('gallery').element());
			expect(result.violations.map((v) => v.id)).toEqual([]);
		}
	});
});
