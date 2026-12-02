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

import type { Brightness } from '../theme/color-roles.js';
import type { DesktopEnvironment } from './desktop-environment.js';
import type { Platform } from './platform.js';
import {
	WindowButtonLayout,
	resolveWindowControlStyle,
	type WindowControlStyle
} from './window-button-layout.js';

/**
 * The operating system preferences that shape an oito2 app: platform, desktop
 * environment, window controls, accent color, light or dark preference, contrast, reduced
 * motion, text scale and cursor size.
 * `fallbackSystemSettings` derives them from the platform alone; `@oito2/ui-settings`
 * reads the real ones.
 */
export interface SystemSettings {
	/** The platform the app runs on. */
	readonly platform: Platform;
	/** The Linux desktop environment, or `null` outside native Linux. */
	readonly desktopEnvironment: DesktopEnvironment | null;
	/** The visual family of the window control buttons. */
	readonly windowControlStyle: WindowControlStyle;
	/** The order and side of the window control buttons. */
	readonly windowButtonLayout: WindowButtonLayout;
	/** The system accent color as a hex string, or `null` when there is none or it is unknown. */
	readonly accentColor: string | null;
	/**
	 * The light or dark scheme the system asks for, or `null` when it states no preference
	 * or the preference is unknown.
	 */
	readonly colorScheme: Brightness | null;
	/** Whether the system asks for high contrast. */
	readonly highContrast: boolean;
	/**
	 * Whether the system asks for reduced motion, or `null` when it is unknown. A webview may
	 * already follow part of this through `prefers-reduced-motion`.
	 */
	readonly reduceMotion: boolean | null;
	/**
	 * The text scale the desktop sets, such as `1.25`, or `null` when it is unknown. It is the
	 * desktop preference as read: a webview may already apply part of it to its fonts.
	 */
	readonly textScaleFactor: number | null;
	/** The cursor size in pixels, or `null` when it is unknown or the cursor theme's default. */
	readonly cursorSize: number | null;
}

/**
 * Returns settings derived from `platform` only. On native Linux the desktop environment
 * defaults to `unknown`; elsewhere it is `null`. The control style and button layout follow
 * `resolveWindowControlStyle` and `WindowButtonLayout.defaultFor`; there is no accent color
 * nor color scheme preference, high contrast is off, and reduced motion, the text scale and
 * the cursor size are unknown.
 */
export function fallbackSystemSettings(
	platform: Platform,
	options: { desktopEnvironment?: DesktopEnvironment | null } = {}
): SystemSettings {
	const desktopEnvironment =
		platform.isLinux && platform.isDesktopNative
			? (options.desktopEnvironment ?? 'unknown')
			: null;
	const windowControlStyle = resolveWindowControlStyle(platform, { desktopEnvironment });
	return {
		platform,
		desktopEnvironment,
		windowControlStyle,
		windowButtonLayout: WindowButtonLayout.defaultFor(windowControlStyle),
		accentColor: null,
		colorScheme: null,
		highContrast: false,
		reduceMotion: null,
		textScaleFactor: null,
		cursorSize: null
	};
}

/** The desktops whose text scale a webview doesn't follow through the GNOME settings. */
const ownTextScaleDesktops: ReadonlySet<string> = new Set([
	'kde',
	'xfce',
	'cinnamon',
	'mate',
	'cosmic',
	'lxqt'
]);

/**
 * Returns the text scale a `ThemeProvider` applies for `settings`, or `null` to leave the
 * text as the webview sizes it: the known `textScaleFactor` on KDE Plasma, Xfce, Cinnamon,
 * MATE, COSMIC and LXQt, whose text scale the webview doesn't read. On the GNOME family
 * (GNOME, Budgie, Pantheon, Unity and unknown desktops) and on other platforms the webview
 * already follows the system text scale, so nothing is applied. The factor replaces the
 * scale instead of multiplying it.
 */
export function appliedTextScale(settings: SystemSettings): number | null {
	const factor = settings.textScaleFactor;
	const desktop = settings.desktopEnvironment;
	if (factor == null || !(factor > 0) || desktop == null || !ownTextScaleDesktops.has(desktop))
		return null;
	return factor;
}
