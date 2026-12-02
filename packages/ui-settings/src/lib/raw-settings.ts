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

/** A GSettings value: a string, a boolean or a number (integer and double keys). */
export type SettingValue = string | boolean | number;

/** The values `tauri-plugin-oito2-settings` extracts from the desktop configuration files. */
export interface ConfigValues {
	/** `ButtonsOnLeft` of KWin's decoration settings. */
	readonly kwinButtonsOnLeft: string | null;
	/** `ButtonsOnRight` of KWin's decoration settings. */
	readonly kwinButtonsOnRight: string | null;
	/** KDE's accent color, as `#RRGGBB`. */
	readonly kdeAccentColor: string | null;
	/** KDE's color scheme name. */
	readonly kdeColorScheme: string | null;
	/** KDE's global theme (look-and-feel package) name; absent from older plugins. */
	readonly kdeLookAndFeelPackage?: string | null;
	/** The Xfwm4 button layout, such as `O|SHMC`. */
	readonly xfwmButtonLayout: string | null;
	/** COSMIC's `show_minimize` flag. */
	readonly cosmicShowMinimize: boolean | null;
	/** COSMIC's `show_maximize` flag. */
	readonly cosmicShowMaximize: boolean | null;
	/** COSMIC's `is_dark` flag; absent from older plugins. */
	readonly cosmicIsDark?: boolean | null;
	/** `AnimationDurationFactor` of KDE's `kdeglobals`, as written; absent from older plugins. */
	readonly kdeAnimationDurationFactor?: string | null;
	/** `forceFontDPI` of KDE's `kcmfonts`, as written; absent from older plugins. */
	readonly kdeForceFontDpi?: string | null;
	/** `cursorSize` of KDE's `kcminputrc`, as written; absent from older plugins. */
	readonly kdeCursorSize?: string | null;
	/** `Xft/DPI` of Xfce's `xsettings.xml`, as written; absent from older plugins. */
	readonly xfceDpi?: string | null;
	/** `Gtk/CursorThemeSize` of Xfce's `xsettings.xml`, as written; absent from older plugins. */
	readonly xfceCursorSize?: string | null;
	/** COSMIC's `cursor_size`, or `null` when it is `None`; absent from older plugins. */
	readonly cosmicCursorSize?: number | null;
	/** `cursor_size` of LXQt's `session.conf`, as written; absent from older plugins. */
	readonly lxqtCursorSize?: string | null;
}

/**
 * What `tauri-plugin-oito2-settings` reads from the platform: the session variables, the
 * GSettings keys (by `schema/key`), the configuration values and the toolkit's accent and
 * contrast. `composeSystemSettings` turns it into a `SystemSettings`.
 */
export interface RawSettings {
	readonly xdgCurrentDesktop: string | null;
	readonly desktopSession: string | null;
	/** `XDG_SESSION_TYPE`, such as `wayland` or `x11`; absent from older plugins. */
	readonly xdgSessionType?: string | null;
	readonly gsettings: Readonly<Record<string, SettingValue>>;
	readonly config: ConfigValues;
	/**
	 * The accent of the system as `#RRGGBB`: the settings portal's on Linux, where it wins
	 * over the desktop's own store, the system accent elsewhere.
	 */
	readonly systemAccent: string | null;
	/** Whether the system asks for high contrast. */
	readonly systemHighContrast: boolean;
	/**
	 * The light or dark scheme of the platform (the settings portal on Linux), `null` without
	 * a preference; absent from older plugins.
	 */
	readonly colorScheme?: 'light' | 'dark' | null;
	/**
	 * Whether the system asks for reduced motion (the settings portal on Linux), `null` when
	 * it isn't reported; absent from older plugins.
	 */
	readonly systemReduceMotion?: boolean | null;
	/** The text scale factor the system reports outside Linux; absent from older plugins. */
	readonly systemTextScaleFactor?: number | null;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null;
const isStringOrNull = (value: unknown): value is string | null =>
	typeof value === 'string' || value === null;
const isColorScheme = (value: unknown): boolean =>
	value === undefined || value === null || value === 'light' || value === 'dark';
const isOptional =
	(type: 'string' | 'boolean' | 'number') =>
	(value: unknown): boolean =>
		value === undefined || value === null || typeof value === type;

/**
 * Whether `value` has the shape of a `RawSettings`: `gsettings` and `config` are objects,
 * `systemHighContrast` a boolean, the session variables and `systemAccent` strings or
 * null, `colorScheme`, when present, `light`, `dark` or null, and the session type, reduced
 * motion and text scale, when present, a string, a boolean and a number or null.
 */
export function isRawSettings(value: unknown): value is RawSettings {
	return (
		isObject(value) &&
		isObject(value.gsettings) &&
		isObject(value.config) &&
		typeof value.systemHighContrast === 'boolean' &&
		isStringOrNull(value.xdgCurrentDesktop) &&
		isStringOrNull(value.desktopSession) &&
		isStringOrNull(value.systemAccent) &&
		isColorScheme(value.colorScheme) &&
		isOptional('string')(value.xdgSessionType) &&
		isOptional('boolean')(value.systemReduceMotion) &&
		isOptional('number')(value.systemTextScaleFactor)
	);
}

/** Settings with nothing read: no session, no keys, no files. */
export const emptyRawSettings: RawSettings = Object.freeze({
	xdgCurrentDesktop: null,
	desktopSession: null,
	xdgSessionType: null,
	gsettings: Object.freeze({}),
	config: Object.freeze({
		kwinButtonsOnLeft: null,
		kwinButtonsOnRight: null,
		kdeAccentColor: null,
		kdeColorScheme: null,
		kdeLookAndFeelPackage: null,
		xfwmButtonLayout: null,
		cosmicShowMinimize: null,
		cosmicShowMaximize: null,
		cosmicIsDark: null,
		kdeAnimationDurationFactor: null,
		kdeForceFontDpi: null,
		kdeCursorSize: null,
		xfceDpi: null,
		xfceCursorSize: null,
		cosmicCursorSize: null,
		lxqtCursorSize: null
	}),
	systemAccent: null,
	systemHighContrast: false,
	colorScheme: null,
	systemReduceMotion: null,
	systemTextScaleFactor: null
});
