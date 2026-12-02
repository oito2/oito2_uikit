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

import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import N6MotionHarness from '../../tests/N6MotionHarness.svelte';
import { prefersReducedMotion } from '../internal/motion.svelte.js';
import { Platform } from './platform.js';
import {
	appliedTextScale,
	fallbackSystemSettings,
	type SystemSettings
} from './system-settings.js';

const linux = new Platform({ os: 'linux', isWeb: false });

/** Returns Linux settings on `desktop` with the given reduced motion and text scale. */
function settings(
	desktop: SystemSettings['desktopEnvironment'],
	overrides: Partial<SystemSettings> = {}
): SystemSettings {
	return {
		...fallbackSystemSettings(linux, { desktopEnvironment: desktop }),
		...overrides
	};
}

describe('system reduced motion and text scale', () => {
	it('turns animations off inside the theme when the settings ask for reduced motion', async () => {
		const props = $state({ settings: settings('kde', { reduceMotion: true }) });
		render(N6MotionHarness, props);
		const theme = page.getByTestId('theme');
		await expect.element(theme).toHaveAttribute('data-oito2-reduce-motion', '');
		const arc = theme.element().querySelector('.arc') as Element;
		expect(getComputedStyle(arc).animationName).toBe('none');
		expect(prefersReducedMotion(arc)).toBe(true);
		props.settings = settings('kde', { reduceMotion: false });
		await expect.element(theme).not.toHaveAttribute('data-oito2-reduce-motion');
		expect(getComputedStyle(arc).animationName).not.toBe('none');
		expect(prefersReducedMotion(arc)).toBe(false);
	});

	it('scales the text by the desktop factor only when asked, and only outside the GNOME family', async () => {
		const props = $state({
			settings: settings('kde', { textScaleFactor: 1.5 }),
			applyTextScale: true
		});
		render(N6MotionHarness, props);
		const size = () => getComputedStyle(page.getByTestId('text').element()).fontSize;
		await expect.poll(size).toBe('21px');
		props.settings = settings('gnome', { textScaleFactor: 1.5 });
		await expect.poll(size).toBe('14px');
		props.settings = settings('xfce', { textScaleFactor: 1.25 });
		await expect.poll(size).toBe('17.5px');
		props.applyTextScale = false;
		await expect.poll(size).toBe('14px');
	});

	it('picks the factor for the desktops whose text scale the webview ignores', () => {
		expect(appliedTextScale(settings('kde', { textScaleFactor: 1.2 }))).toBe(1.2);
		expect(appliedTextScale(settings('cosmic', { textScaleFactor: 0.9 }))).toBe(0.9);
		for (const desktop of ['gnome', 'budgie', 'pantheon', 'unity', 'unknown'] as const)
			expect(appliedTextScale(settings(desktop, { textScaleFactor: 1.2 }))).toBeNull();
		expect(appliedTextScale(settings('kde'))).toBeNull();
		expect(
			appliedTextScale({
				...fallbackSystemSettings(new Platform({ os: 'windows', isWeb: false })),
				textScaleFactor: 1.5
			})
		).toBeNull();
	});
});
