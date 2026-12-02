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
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import N8Harness from '../../tests/N8Harness.svelte';

describe('SearchField', () => {
	it('leaves Escape on the empty field to the dialog around it', async () => {
		const props = $state({ show: 'search' as const, open: true });
		render(N8Harness, props);
		const field = page.getByRole('searchbox', { name: 'Search' });
		el(field).focus();
		await userEvent.keyboard('abc{Escape}');
		await expect.element(field).toHaveValue('');
		expect(props.open).toBe(true);
		await userEvent.keyboard('{Escape}');
		expect(props.open).toBe(false);
	});
});

describe('Carousel', () => {
	it('changes pages with the arrows only while the viewport has the focus', async () => {
		const props = $state({ show: 'carousel' as const, page: 0 });
		render(N8Harness, props);
		el(page.getByRole('button', { name: 'Inside one' })).focus();
		await userEvent.keyboard('{ArrowRight}');
		expect(props.page).toBe(0);
		(document.querySelector('.oito2-carousel-viewport') as HTMLElement).focus();
		await userEvent.keyboard('{ArrowRight}');
		expect(props.page).toBe(1);
	});
});

describe('TagsField', () => {
	it('keeps a refused suggestion in the input', async () => {
		const props = $state({ show: 'tags' as const, tags: [] as string[] });
		render(N8Harness, props);
		const input = page.getByRole('combobox', { name: 'Tags' });
		el(input).focus();
		await userEvent.keyboard('gre');
		await page.getByRole('option', { name: 'green' }).click();
		expect(props.tags).toEqual([]);
		await expect.element(input).toHaveValue('green');
		await userEvent.keyboard('{Control>}a{/Control}{Backspace}re');
		await page.getByRole('option', { name: 'red' }).click();
		expect(props.tags).toEqual(['red']);
		await expect.element(input).toHaveValue('');
	});
});

describe('ColorPicker', () => {
	it('keeps the opacity when a swatch is picked without the opacity slider', async () => {
		const props = $state({ show: 'color' as const, color: '#3584E480' });
		render(N8Harness, props);
		// The half-transparent color shows as its swatch, which keeps the opacity when picked.
		await expect
			.element(page.getByRole('button', { name: '#3584E4' }))
			.toHaveAttribute('aria-pressed', 'true');
		await page.getByRole('button', { name: '#E62D42' }).click();
		expect(props.color.toUpperCase()).toBe('#E62D42');
		await expect
			.element(page.getByRole('button', { name: '#E62D42' }))
			.toHaveAttribute('aria-pressed', 'true');
	});
});

describe('Marquee', () => {
	it('takes the focus while it scrolls and pauses on a click, Enter or Space', async () => {
		render(N8Harness, { show: 'marquee' });
		const marquee = el(page.getByTestId('marquee'));
		await expect.element(marquee).toHaveAttribute('data-overflows', '');
		expect(marquee.tabIndex).toBe(0);
		const animation = () => marquee.firstElementChild?.getAnimations()[0];
		await expect.poll(() => animation()?.playState).toBe('running');
		await userEvent.click(marquee);
		await expect.poll(() => animation()?.playState).toBe('paused');
		marquee.focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => animation()?.playState).toBe('running');
		await userEvent.keyboard(' ');
		await expect.poll(() => animation()?.playState).toBe('paused');
	});
});

describe('Sparkline', () => {
	it('reports a range bound that is not finite and ignores it', async () => {
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		render(N8Harness, { show: 'sparkline', max: Number.POSITIVE_INFINITY });
		await expect.element(page.getByRole('img')).toBeInTheDocument();
		await wait(50);
		expect(error).toHaveBeenCalledWith(
			'oito2: Sparkline max must be a finite number, got Infinity'
		);
		expect(document.querySelector('.oito2-sparkline path')?.getAttribute('d')).not.toContain(
			'NaN'
		);
		error.mockRestore();
	});
});

describe('Splitter', () => {
	it('keeps the content of a pane collapsed to nothing', async () => {
		render(N8Harness, { show: 'splitter' });
		const note = el(page.getByRole('textbox', { name: 'Note' })) as HTMLInputElement;
		note.focus();
		await userEvent.keyboard('kept');
		el(page.getByRole('separator')).focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => note.checkVisibility()).toBe(false);
		expect(note.isConnected).toBe(true);
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => note.checkVisibility()).toBe(true);
		expect(note.value).toBe('kept');
	});
});
