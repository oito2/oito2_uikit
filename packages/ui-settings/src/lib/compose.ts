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

import {
	WindowButtonLayout,
	accentColors,
	detectDesktopEnvironment,
	fallbackSystemSettings,
	type AccentColor,
	type Brightness,
	type DesktopEnvironment,
	type Platform,
	type SystemSettings,
	type WindowButton
} from '@oito2/ui';
import type { RawSettings } from './raw-settings.js';

const gnomeWm = 'org.gnome.desktop.wm.preferences';
const cinnamonWm = 'org.cinnamon.desktop.wm.preferences';
const mateWm = 'org.mate.Marco.general';
const gnomeInterface = 'org.gnome.desktop.interface';
const gnomeA11y = 'org.gnome.desktop.a11y.interface';
const cinnamonInterface = 'org.cinnamon.desktop.interface';
const cinnamon = 'org.cinnamon';
const mateInterface = 'org.mate.interface';
const mateFonts = 'org.mate.font-rendering';
const mateMouse = 'org.mate.peripherals-mouse';

/** The font DPI that stands for a text scale factor of 1. */
const baseDpi = 96;

/** The KDE cursor size when `kcminputrc` sets none. */
const kdeDefaultCursorSize = 24;

/** Returns the window button layout of `environment`, or `null` to use the default. */
function buttonLayout(
	raw: RawSettings,
	environment: DesktopEnvironment
): WindowButtonLayout | null {
	const gnomeLayout = (schema: string) => {
		const value = raw.gsettings[`${schema}/button-layout`];
		return typeof value === 'string' ? WindowButtonLayout.parseGnome(value) : null;
	};
	switch (environment) {
		case 'kde':
			// Missing keys use KWin's default buttons.
			return WindowButtonLayout.parseKde({
				buttonsOnLeft: raw.config.kwinButtonsOnLeft ?? 'MS',
				buttonsOnRight: raw.config.kwinButtonsOnRight ?? 'HIAX'
			});
		case 'xfce':
			// A missing property uses xfwm4's default layout.
			return WindowButtonLayout.parseXfwm(raw.config.xfwmButtonLayout ?? 'O|SHMC');
		case 'cosmic': {
			// A missing flag shows the button.
			const trailing: WindowButton[] = [];
			if (raw.config.cosmicShowMinimize ?? true) trailing.push('minimize');
			if (raw.config.cosmicShowMaximize ?? true) trailing.push('maximize');
			trailing.push('close');
			return new WindowButtonLayout({ trailing });
		}
		case 'cinnamon':
			return gnomeLayout(cinnamonWm);
		case 'mate':
			return gnomeLayout(mateWm);
		default:
			return gnomeLayout(gnomeWm);
	}
}

/**
 * Returns the Linux accent: the settings portal's, else KDE's on KDE and GNOME's named
 * accent on GNOME, else `null`.
 */
function linuxAccent(raw: RawSettings, environment: DesktopEnvironment): string | null {
	if (raw.systemAccent) return raw.systemAccent;
	if (environment === 'kde') return raw.config.kdeAccentColor || null;
	if (environment === 'gnome') {
		const name = raw.gsettings[`${gnomeInterface}/accent-color`];
		if (typeof name === 'string' && Object.hasOwn(accentColors, name))
			return accentColors[name as AccentColor];
	}
	return null;
}

/** Whether the Linux desktop asks for high contrast. */
function linuxHighContrast(raw: RawSettings, environment: DesktopEnvironment): boolean {
	if (environment === 'kde') {
		return (raw.config.kdeColorScheme ?? '').toLowerCase().includes('contrast');
	}
	if (raw.gsettings[`${gnomeA11y}/high-contrast`] === true) return true;
	const theme = raw.gsettings[`${gnomeInterface}/gtk-theme`];
	return typeof theme === 'string' && theme.toLowerCase().includes('highcontrast');
}

/** Returns the scheme of a GNOME `color-scheme` value, or `null` for `default` or unknown. */
function gnomePreference(value: unknown): Brightness | null {
	if (value === 'prefer-dark') return 'dark';
	if (value === 'prefer-light') return 'light';
	return null;
}

/**
 * Returns the scheme the Linux desktop's own store asks for: a `kdeglobals` color scheme or
 * global theme containing "dark" on KDE, the `is_dark` flag on COSMIC, nothing on Xfce and
 * LXQt, and the GNOME interface `color-scheme` elsewhere.
 */
function linuxColorScheme(raw: RawSettings, environment: DesktopEnvironment): Brightness | null {
	switch (environment) {
		case 'kde': {
			const name = raw.config.kdeColorScheme ?? raw.config.kdeLookAndFeelPackage ?? '';
			return name.toLowerCase().includes('dark') ? 'dark' : null;
		}
		case 'cosmic': {
			const dark = raw.config.cosmicIsDark;
			return typeof dark === 'boolean' ? (dark ? 'dark' : 'light') : null;
		}
		case 'xfce':
		case 'lxqt':
			return null;
		default:
			return gnomePreference(raw.gsettings[`${gnomeInterface}/color-scheme`]);
	}
}

/** Returns the boolean GSettings value of `key` in `schema`, or `null`. */
function flag(raw: RawSettings, schema: string, key: string): boolean | null {
	const value = raw.gsettings[`${schema}/${key}`];
	return typeof value === 'boolean' ? value : null;
}

/** Returns the numeric GSettings value of `key` in `schema`, or `null`. */
function number(raw: RawSettings, schema: string, key: string): number | null {
	const value = raw.gsettings[`${schema}/${key}`];
	return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Returns the integer GSettings value of `key` in `schema`, or `null`. */
function integer(raw: RawSettings, schema: string, key: string): number | null {
	const value = number(raw, schema, key);
	return value !== null && Number.isInteger(value) ? value : null;
}

/** Parses an integer written in a configuration file, or returns `null`. */
function parseInteger(value: string | null | undefined): number | null {
	const text = value?.trim();
	return text && /^[+-]?\d+$/.test(text) ? Number(text) : null;
}

/** Converts a font DPI to a text scale factor; 0 or less is the automatic DPI and gives `null`. */
function fromDpi(dpi: number | null): number | null {
	return dpi !== null && dpi > 0 ? dpi / baseDpi : null;
}

/**
 * Whether the Linux desktop asks for reduced motion: true when any source asks for it,
 * false when a source states no such preference, `null` when none is available. The
 * sources are the settings portal, then per desktop: KDE's animation speed (a missing one is
 * the default speed); Cinnamon's and MATE's animation switches; nothing more on Xfce, LXQt
 * and COSMIC; GNOME's animation switch and reduced-motion key elsewhere.
 */
function linuxReduceMotion(raw: RawSettings, environment: DesktopEnvironment): boolean | null {
	// A turned-off animation switch asks for reduced motion.
	const animationsOff = (schema: string, key: string) => {
		const on = flag(raw, schema, key);
		return on === null ? null : !on;
	};
	const answers: (boolean | null)[] = [raw.systemReduceMotion ?? null];
	switch (environment) {
		case 'kde': {
			const text = raw.config.kdeAnimationDurationFactor?.trim();
			const factor = text ? Number(text) : Number.NaN;
			answers.push(factor === 0);
			break;
		}
		case 'cinnamon':
			answers.push(animationsOff(cinnamonInterface, 'enable-animations'));
			answers.push(animationsOff(cinnamon, 'desktop-effects-workspace'));
			break;
		case 'mate':
			answers.push(animationsOff(mateInterface, 'enable-animations'));
			answers.push(animationsOff(mateInterface, 'gtk-enable-animations'));
			break;
		case 'xfce':
		case 'lxqt':
		case 'cosmic':
			break;
		default: {
			answers.push(animationsOff(gnomeInterface, 'enable-animations'));
			const reduced = raw.gsettings[`${gnomeA11y}/reduced-motion`];
			answers.push(reduced === 'reduce' ? true : reduced === 'no-preference' ? false : null);
		}
	}
	if (answers.includes(true)) return true;
	return answers.includes(false) ? false : null;
}

/**
 * Returns the text scale factor of the Linux desktop, or `null` when it has no such setting
 * or leaves it to the automatic DPI: 1 on KDE under Wayland and the forced font DPI / 96 on
 * KDE under X11 (1 when unforced); Xfce's `Xft/DPI` / 96 (1 without it); MATE's font DPI /
 * 96; Cinnamon's and GNOME's `text-scaling-factor`; `null` on COSMIC and LXQt.
 */
function linuxTextScaleFactor(raw: RawSettings, environment: DesktopEnvironment): number | null {
	const gnomeFactor = (schema: string) => {
		const factor = number(raw, schema, 'text-scaling-factor');
		return factor !== null && factor > 0 ? factor : null;
	};
	switch (environment) {
		case 'kde':
			// Plasma applies the forced font DPI on X11 only.
			if (raw.xdgSessionType === 'wayland') return 1;
			// An unforced DPI leaves text at its normal size.
			return fromDpi(parseInteger(raw.config.kdeForceFontDpi)) ?? 1;
		case 'xfce': {
			// Without the property Xfce uses its default of 96 DPI.
			const dpi = raw.config.xfceDpi;
			return dpi === null || dpi === undefined ? 1 : fromDpi(parseInteger(dpi));
		}
		case 'mate':
			return fromDpi(number(raw, mateFonts, 'dpi'));
		case 'cinnamon':
			return gnomeFactor(cinnamonInterface);
		case 'cosmic':
		case 'lxqt':
			return null;
		default:
			return gnomeFactor(gnomeInterface);
	}
}

/**
 * Returns the cursor size of the Linux desktop, or `null` when it is unknown or left to the
 * cursor theme's default (0 or less).
 */
function linuxCursorSize(raw: RawSettings, environment: DesktopEnvironment): number | null {
	let size: number | null;
	switch (environment) {
		case 'kde':
			size =
				raw.config.kdeCursorSize === null || raw.config.kdeCursorSize === undefined
					? kdeDefaultCursorSize
					: parseInteger(raw.config.kdeCursorSize);
			break;
		case 'xfce':
			size = parseInteger(raw.config.xfceCursorSize);
			break;
		case 'cosmic':
			size = raw.config.cosmicCursorSize ?? null;
			break;
		case 'lxqt':
			size = parseInteger(raw.config.lxqtCursorSize);
			break;
		case 'cinnamon':
			size = integer(raw, cinnamonInterface, 'cursor-size');
			break;
		case 'mate':
			size = integer(raw, mateMouse, 'cursor-size');
			break;
		default:
			size = integer(raw, gnomeInterface, 'cursor-size');
	}
	// Sizes of 0 or less are the cursor theme's default.
	return size !== null && size > 0 ? size : null;
}

/** Returns `value` when it is a scheme, else `null`. */
function schemeOf(value: unknown): Brightness | null {
	return value === 'light' || value === 'dark' ? value : null;
}

/**
 * Turns the values read from the platform into the `SystemSettings` of `platform`, with
 * the rules of `oito2_ui_settings`: the desktop environment from the session variables,
 * the button layout of each desktop's own settings (or its default), the accent (the
 * portal's, else KDE's or GNOME's own on those desktops), the high-contrast preference,
 * the color scheme (the platform's, else on Linux the desktop's own store), and the reduced
 * motion, text scale and cursor size of each desktop. Outside native Linux only the accent,
 * contrast, color scheme, reduced motion and text scale count; the cursor size is `null`.
 */
export function composeSystemSettings(raw: RawSettings, platform: Platform): SystemSettings {
	const linux = platform.isLinux && platform.isDesktopNative;
	const environment = linux
		? detectDesktopEnvironment({
				xdgCurrentDesktop: raw.xdgCurrentDesktop ?? undefined,
				desktopSession: raw.desktopSession ?? undefined
			})
		: null;
	const fallback = fallbackSystemSettings(platform, { desktopEnvironment: environment });
	const layout = environment ? buttonLayout(raw, environment) : null;
	return {
		platform,
		desktopEnvironment: environment,
		windowControlStyle: fallback.windowControlStyle,
		windowButtonLayout: layout ?? fallback.windowButtonLayout,
		accentColor: environment ? linuxAccent(raw, environment) : raw.systemAccent,
		colorScheme:
			schemeOf(raw.colorScheme) ??
			(environment ? linuxColorScheme(raw, environment) : fallback.colorScheme),
		highContrast:
			raw.systemHighContrast || (environment !== null && linuxHighContrast(raw, environment)),
		reduceMotion: environment
			? linuxReduceMotion(raw, environment)
			: (raw.systemReduceMotion ?? null),
		textScaleFactor: environment
			? linuxTextScaleFactor(raw, environment)
			: (raw.systemTextScaleFactor ?? null),
		cursorSize: environment ? linuxCursorSize(raw, environment) : null
	};
}

/** Whether two settings are the same, field by field. */
export function sameSystemSettings(a: SystemSettings, b: SystemSettings): boolean {
	return (
		a.platform.os === b.platform.os &&
		a.platform.isWeb === b.platform.isWeb &&
		a.desktopEnvironment === b.desktopEnvironment &&
		a.windowControlStyle === b.windowControlStyle &&
		a.windowButtonLayout.equals(b.windowButtonLayout) &&
		a.accentColor === b.accentColor &&
		a.colorScheme === b.colorScheme &&
		a.highContrast === b.highContrast &&
		a.reduceMotion === b.reduceMotion &&
		a.textScaleFactor === b.textScaleFactor &&
		a.cursorSize === b.cursorSize
	);
}
