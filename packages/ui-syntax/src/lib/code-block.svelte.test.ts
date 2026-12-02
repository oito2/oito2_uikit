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

import { el, stubClipboard, wait, type ClipboardStub } from '@oito2/ui-test-utils';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import CodeBlockHarness from '../tests/CodeBlockHarness.svelte';
import { setBackgroundTokenizer } from './background-highlight.js';
import CodeBlock from './CodeBlock.svelte';
import { Highlighter, type HighlightTokens } from './highlighter.js';

let clipboard: ClipboardStub | undefined;

/** Returns the status region of the highlighting notice of the first code block. */
const status = () =>
	page.elementLocator(document.querySelector('.oito2-code-block-status') as HTMLElement);

afterEach(() => {
	clipboard?.restore();
	clipboard = undefined;
});

describe('CodeBlock', () => {
	it('colors the tokens with the syntax roles and keeps the text whole', async () => {
		render(CodeBlockHarness, { code: 'const answer = 42; // done', language: 'ts' });
		const code = el(page.getByTestId('block')).querySelector('code') as HTMLElement;
		expect(code.textContent).toBe('const answer = 42; // done');
		const color = (text: string) =>
			[...code.querySelectorAll('span')].find((span) => span.textContent === text)?.style
				.color;
		expect(color('const')).toBe('var(--oito2-syntax-keyword)');
		expect(color('42')).toBe('var(--oito2-syntax-number)');
		expect(color('// done')).toBe('var(--oito2-syntax-comment)');
		await expect
			.element(page.getByTestId('block'))
			.toHaveAttribute('data-language', 'typescript');
	});

	it('shows line numbers hidden from assistive technologies', async () => {
		render(CodeBlockHarness, { code: 'a\nb\nc', language: null, showLineNumbers: true });
		const lines = el(page.getByTestId('block')).querySelector('.oito2-code-block-lines');
		expect(lines?.textContent).toBe('1\n2\n3');
		expect(lines?.getAttribute('aria-hidden')).toBe('true');
		await expect.element(page.getByTestId('block')).not.toHaveAttribute('data-language');
	});

	it('numbers no line after a final line break', async () => {
		render(CodeBlockHarness, { code: 'a\nb\n', language: null, showLineNumbers: true });
		const lines = el(page.getByTestId('block')).querySelector('.oito2-code-block-lines');
		expect(lines?.textContent).toBe('1\n2');
	});

	it('copies the code with the copy button', async () => {
		clipboard = stubClipboard();
		render(CodeBlockHarness, { code: 'print("hi")', language: 'python' });
		await page.getByRole('button', { name: 'Copy' }).click();
		expect(clipboard.copied).toEqual(['print("hi")']);
		await expect.element(page.getByRole('button', { name: 'Copied' })).toBeVisible();
	});

	it('scrolls long lines with the keyboard', async () => {
		render(CodeBlockHarness, { code: 'x'.repeat(400), language: null });
		const region = page.getByRole('region', { name: 'Snippet' });
		el(region).focus();
		await expect.element(region).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowRight}');
		await expect.poll(() => el(region).scrollLeft).toBeGreaterThan(0);
	});

	it('reports the language it detects, and only while detecting', async () => {
		const detected: (string | null)[] = [];
		const props = $state({
			code: 'fn main() { println!("hi"); }',
			autoDetect: true,
			label: 'Detected',
			language: undefined as string | undefined,
			onLanguageDetected: (language: string | null) => detected.push(language)
		});
		render(CodeBlock, props);
		await expect.poll(() => detected.at(-1)).toEqual(expect.any(String));
		props.code = '';
		await expect.poll(() => detected.at(-1)).toBeNull();
		const reports = detected.length;
		props.language = 'ts';
		props.code = 'const a = 1;';
		await expect
			.poll(() => document.querySelector('.oito2-code-block')?.getAttribute('data-language'))
			.toBe('typescript');
		expect(detected.length).toBe(reports);
	});

	it('tints the highlighted lines inside the code, hidden from assistive technologies', async () => {
		render(CodeBlockHarness, {
			code: 'a\nb\nc\n',
			language: null,
			highlightedLines: [3, 0, 2, 4, 2, 1.5]
		});
		const block = document.querySelector('.oito2-code-block') as HTMLElement;
		const marks = [...block.querySelectorAll<HTMLElement>('.oito2-code-block-highlight')];
		expect(marks.map((mark) => mark.dataset.line)).toEqual(['2', '3']);
		expect(
			block.querySelector('.oito2-code-block-highlights')?.getAttribute('aria-hidden')
		).toBe('true');
		const line = parseFloat(getComputedStyle(marks[0] as HTMLElement).height);
		expect(line).toBeCloseTo(13 * 1.45, 1);
		expect(
			(marks[1] as HTMLElement).offsetTop - (marks[0] as HTMLElement).offsetTop
		).toBeCloseTo(line, 0);
		expect(getComputedStyle(marks[0] as HTMLElement).borderInlineStartWidth).toBe('3px');
	});

	it('shows code longer than maxHighlightLength as plain text without a notice', async () => {
		render(CodeBlock, {
			code: 'const a = 1;',
			language: 'ts',
			maxHighlightLength: 5,
			label: 'Plain'
		});
		const block = document.querySelector('.oito2-code-block') as HTMLElement;
		expect(block.querySelector('code')?.textContent).toBe('const a = 1;');
		expect(block.querySelectorAll('code span')).toHaveLength(0);
		expect(block.hasAttribute('data-language')).toBe(false);
		expect(status().element().textContent?.trim()).toBe('');
	});
});

describe('CodeBlock in the background', () => {
	afterEach(() => {
		setBackgroundTokenizer(null);
	});

	/** Replaces the background with one whose results the test settles. */
	function controlledBackground() {
		const requests: {
			code: string;
			resolve: (tokens: HighlightTokens | null) => void;
			reject: (error: Error) => void;
		}[] = [];
		setBackgroundTokenizer(
			(highlighter, code, options) =>
				new Promise((resolve, reject) => {
					requests.push({
						code,
						resolve: (tokens) =>
							resolve(
								tokens === undefined ? highlighter.tokenize(code, options) : tokens
							),
						reject
					});
				})
		);
		return requests;
	}

	const long = 'const a = 1;\n'.repeat(500);

	it('shows plain text with a notice, then the colors, and announces the notice', async () => {
		const requests = controlledBackground();
		render(CodeBlock, { code: long, language: 'ts', label: 'Long' });
		const block = document.querySelector('.oito2-code-block') as HTMLElement;
		const notice = status();
		await expect.element(notice).toHaveTextContent('Applying syntax highlighting…');
		expect(getComputedStyle(notice.element()).pointerEvents).toBe('none');
		expect(notice.element().getAttribute('role')).toBe('status');
		expect(notice.element().querySelector('[tabindex]')).toBeNull();
		expect(block.querySelector('code')?.textContent).toBe(long);
		expect(block.querySelectorAll('code span')).toHaveLength(0);
		expect(requests.map((request) => request.code)).toEqual([long]);
		const request = requests[0];
		request?.resolve(Highlighter.instance.tokenize(long, { language: 'ts' }));
		await expect.poll(() => block.querySelectorAll('code span').length).toBeGreaterThan(0);
		expect(block.querySelector('code')?.textContent).toBe(long);
		expect(notice.element().textContent?.trim()).toBe('');
		expect(block.getAttribute('data-language')).toBe('typescript');
	});

	it('drops a result that arrives after the code changed', async () => {
		const requests = controlledBackground();
		const props = $state({ code: long, language: 'ts', label: 'Changing' });
		render(CodeBlock, props);
		await expect.poll(() => requests.length).toBe(1);
		const other = 'let b = 2;\n'.repeat(600);
		props.code = other;
		await expect.poll(() => requests.length).toBe(2);
		requests[0]?.resolve(Highlighter.instance.tokenize(long, { language: 'ts' }));
		await wait(50);
		const block = document.querySelector('.oito2-code-block') as HTMLElement;
		expect(block.querySelectorAll('code span')).toHaveLength(0);
		expect(block.querySelector('code')?.textContent).toBe(other);
		expect(status().element().textContent).toContain('Applying syntax highlighting…');
		requests[1]?.resolve(Highlighter.instance.tokenize(other, { language: 'ts' }));
		await expect.poll(() => block.querySelectorAll('code span').length).toBeGreaterThan(0);
		expect(block.querySelector('code')?.textContent).toBe(other);
	});

	it('keeps plain text without the notice when the background fails', async () => {
		const requests = controlledBackground();
		const errors: unknown[] = [];
		const consoleError = console.error;
		console.error = (...args: unknown[]) => errors.push(args);
		try {
			render(CodeBlock, { code: long, language: 'ts', label: 'Failing' });
			await expect.poll(() => requests.length).toBe(1);
			requests[0]?.reject(new Error('worker gone'));
			await expect.poll(() => status().element().textContent?.trim()).toBe('');
			expect(document.querySelectorAll('.oito2-code-block code span')).toHaveLength(0);
			expect(errors).toHaveLength(1);
		} finally {
			console.error = consoleError;
		}
	});

	it('highlights right away up to backgroundHighlightLength and skips unknown languages', async () => {
		const requests = controlledBackground();
		render(CodeBlock, {
			code: long,
			language: 'ts',
			backgroundHighlightLength: 20_000,
			label: 'Now'
		});
		render(CodeBlock, { code: long, language: 'cobol', label: 'Unknown' });
		await wait(50);
		expect(requests).toEqual([]);
		const [now, unknown] = [...document.querySelectorAll('.oito2-code-block')];
		expect(now?.querySelectorAll('code span').length).toBeGreaterThan(0);
		expect(unknown?.querySelectorAll('code span')).toHaveLength(0);
	});

	it('tokenizes in a Web Worker and colors the result like the UI thread', async () => {
		render(CodeBlock, { code: long, language: 'ts', label: 'Worker' });
		const block = document.querySelector('.oito2-code-block') as HTMLElement;
		await expect
			.poll(() => block.querySelectorAll('code span').length, { timeout: 10_000 })
			.toBeGreaterThan(0);
		const expected = Highlighter.instance.highlight(long, { language: 'ts' });
		const shown = [...(block.querySelector('code')?.childNodes ?? [])]
			.map((node) => node.textContent)
			.filter((text) => text !== '');
		expect(shown).toEqual(expected.runs.map((run) => run.text));
		expect(status().element().textContent?.trim()).toBe('');
	});
});

const schemes = [
	{ name: 'light', mode: 'light', highContrast: false },
	{ name: 'dark', mode: 'dark', highContrast: false },
	{ name: 'light-hc', mode: 'light', highContrast: true }
] as const;

describe('code block gallery', () => {
	beforeEach(async () => {
		await page.viewport(760, 640);
	});

	for (const scheme of schemes) {
		it(`has no axe violations in ${scheme.name}`, async () => {
			render(CodeBlockHarness, {
				gallery: true,
				mode: scheme.mode,
				highContrast: scheme.highContrast
			});
			await document.fonts.ready;
			await wait(300);
			const result = await axe.run(page.getByTestId('gallery').element());
			const violations = result.violations.map(
				(v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`
			);
			expect(violations).toEqual([]);
		});

		it(`matches the golden in ${scheme.name}`, async () => {
			render(CodeBlockHarness, {
				gallery: true,
				mode: scheme.mode,
				highContrast: scheme.highContrast
			});
			await document.fonts.ready;
			await wait(300);
			await expect(page.getByTestId('gallery')).toMatchScreenshot(
				`code-block-${scheme.name}`
			);
		});
	}
});
