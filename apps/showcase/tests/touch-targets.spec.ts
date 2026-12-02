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

import { expect, test } from '@playwright/test';
import { settle } from './support.js';

/**
 * The controls that must be a touch target (48 pixels) wide and tall on a touch screen, by
 * the page that shows them. The hit area is the control's box or its invisible touch target
 * (`data-oito2-touch-target`), whichever is larger. The calendar, the carousel, the page
 * indicator, the color disk, the week schedule grid and color swatches are exceptions, as in
 * oito2_ui.
 */
const controls: Record<string, string[]> = {
	button: ['.oito2-button', '.oito2-icon-button'],
	chip: ['button.oito2-chip-main', '.oito2-chip-remove'],
	pagination: ['.oito2-pagination .page', '.oito2-pagination-arrow'],
	'toggle-group': ['.oito2-toggle-group-item'],
	'segment-group': ['.oito2-segment'],
	breadcrumb: ['.oito2-breadcrumb button.segment'],
	tabs: ['.oito2-tabs-trigger'],
	expandable: ['.oito2-expandable-trigger'],
	'editable-label': ['.oito2-editable-label:not([data-read-only])'],
	field: ['.oito2-text-field'],
	'list-box': ['.oito2-list-box-item'],
	'tree-view': ['.oito2-tree-view-chevron'],
	'title-bar': ['.oito2-window-control'],
	rating: ['.oito2-rating[data-oito2-touch-target]'],
	'color-picker': ['.oito2-color-picker .channel', '.oito2-color-picker .field'],
	'week-schedule-grid': ['.legend-item[data-oito2-touch-target]'],
	steps: ['.oito2-steps-item [data-interactive]'],
	banner: ['.oito2-interactive-surface[data-interactive]']
};

/** Rows whose height counts, not their width. */
const rows = new Set([
	'.oito2-list-box-item',
	'.oito2-text-field',
	'.oito2-tabs-trigger',
	'.oito2-rating[data-oito2-touch-target]',
	'.oito2-color-picker .channel',
	'.oito2-color-picker .field',
	'.oito2-steps-item [data-interactive]'
]);

test('the touch screen uses the touch density', async ({ page }) => {
	await page.goto('/button');
	expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
});

for (const [slug, selectors] of Object.entries(controls)) {
	test(`touch targets on ${slug}`, async ({ page }) => {
		await page.goto(`/${slug}`);
		await page.locator('main').first().waitFor();
		await settle(page);
		for (const selector of selectors) {
			const sizes = await page.locator(selector).evaluateAll((elements) =>
				elements
					.filter((element) => (element as HTMLElement).offsetParent !== null)
					.map((element) => {
						const box = element.getBoundingClientRect();
						const after = getComputedStyle(element, '::after');
						const touch = element.hasAttribute('data-oito2-touch-target');
						return {
							width: Math.max(box.width, touch ? parseFloat(after.width) || 0 : 0),
							height: Math.max(box.height, touch ? parseFloat(after.height) || 0 : 0)
						};
					})
			);
			expect(sizes.length, `${slug}: ${selector}`).toBeGreaterThan(0);
			for (const size of sizes) {
				expect(size.height, `${slug}: ${selector} height`).toBeGreaterThanOrEqual(47.5);
				if (!rows.has(selector))
					expect(size.width, `${slug}: ${selector} width`).toBeGreaterThanOrEqual(47.5);
			}
		}
	});
}
