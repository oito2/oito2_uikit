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

import { Platform, WindowButtonLayout, accentColors } from '@oito2/ui';
import { describe, expect, it } from 'vitest';
import { composeSystemSettings, sameSystemSettings } from './compose.js';
import { emptyRawSettings, type ConfigValues, type RawSettings } from './raw-settings.js';
import { loadSystemSettings } from './load.js';

const linux = new Platform({ os: 'linux', isWeb: false });
const windows = new Platform({ os: 'windows', isWeb: false });
const gnomeWm = 'org.gnome.desktop.wm.preferences';
const gnomeInterface = 'org.gnome.desktop.interface';
const a11y = 'org.gnome.desktop.a11y.interface';

/** Builds raw settings for a session on `desktop` with the given keys and files. */
function raw(
	desktop: string,
	options: {
		gsettings?: RawSettings['gsettings'];
		config?: Partial<ConfigValues>;
		systemAccent?: string;
		systemHighContrast?: boolean;
		colorScheme?: RawSettings['colorScheme'];
		xdgSessionType?: string;
		systemReduceMotion?: boolean;
	} = {}
): RawSettings {
	return {
		...emptyRawSettings,
		xdgCurrentDesktop: desktop,
		gsettings: options.gsettings ?? {},
		config: { ...emptyRawSettings.config, ...options.config },
		systemAccent: options.systemAccent ?? null,
		systemHighContrast: options.systemHighContrast ?? false,
		colorScheme: options.colorScheme ?? null,
		xdgSessionType: options.xdgSessionType ?? null,
		systemReduceMotion: options.systemReduceMotion ?? null
	};
}

describe('GNOME family', () => {
	it('reads the button layout from GSettings', () => {
		const settings = composeSystemSettings(
			raw('GNOME', { gsettings: { [`${gnomeWm}/button-layout`]: 'close:' } }),
			linux
		);
		expect(settings.desktopEnvironment).toBe('gnome');
		expect(settings.windowControlStyle).toBe('gnome');
		expect(
			settings.windowButtonLayout.equals(new WindowButtonLayout({ leading: ['close'] }))
		).toBe(true);
	});

	it('falls back to the default layout without GSettings', () => {
		const settings = composeSystemSettings(raw('GNOME'), linux);
		expect(settings.windowButtonLayout.equals(WindowButtonLayout.defaultFor('gnome'))).toBe(
			true
		);
	});

	it('reads the GNOME schema on Budgie, Pantheon and Unity', () => {
		for (const desktop of ['Budgie:GNOME', 'Pantheon', 'Unity']) {
			const settings = composeSystemSettings(
				raw(desktop, { gsettings: { [`${gnomeWm}/button-layout`]: 'close:' } }),
				linux
			);
			expect(settings.windowButtonLayout.leading, desktop).toEqual(['close']);
		}
	});

	it('reads the Cinnamon and MATE schemas', () => {
		const cinnamon = composeSystemSettings(
			raw('X-Cinnamon', {
				gsettings: {
					'org.cinnamon.desktop.wm.preferences/button-layout': ':minimize,close'
				}
			}),
			linux
		);
		expect(cinnamon.windowButtonLayout.trailing).toEqual(['minimize', 'close']);
		const mate = composeSystemSettings(
			raw('MATE', {
				gsettings: { 'org.mate.Marco.general/button-layout': 'close,maximize:' }
			}),
			linux
		);
		expect(mate.windowButtonLayout.leading).toEqual(['close', 'maximize']);
	});

	it('maps the GNOME 47 accent-color to the GNOME palette without a portal accent', () => {
		const settings = composeSystemSettings(
			raw('GNOME', { gsettings: { [`${gnomeInterface}/accent-color`]: 'purple' } }),
			linux
		);
		expect(settings.accentColor).toBe(accentColors.purple);
	});

	it('takes the portal accent over the accent-color key', () => {
		const settings = composeSystemSettings(
			raw('GNOME', {
				gsettings: { [`${gnomeInterface}/accent-color`]: 'purple' },
				systemAccent: '#123456'
			}),
			linux
		);
		expect(settings.accentColor).toBe('#123456');
	});

	it('ignores an accent-color name outside the palette, even a prototype key', () => {
		const settings = composeSystemSettings(
			raw('GNOME', { gsettings: { [`${gnomeInterface}/accent-color`]: 'toString' } }),
			linux
		);
		expect(settings.accentColor).toBeNull();
	});

	it('reads the accent-color key on GNOME only', () => {
		for (const desktop of ['X-Cinnamon', 'MATE', 'XFCE', 'COSMIC', 'Budgie:GNOME']) {
			const settings = composeSystemSettings(
				raw(desktop, { gsettings: { [`${gnomeInterface}/accent-color`]: 'purple' } }),
				linux
			);
			expect(settings.accentColor, desktop).toBeNull();
		}
	});

	it('reads high contrast from the a11y key, the GTK theme or the portal', () => {
		const contrast = (options: Parameters<typeof raw>[1]) =>
			composeSystemSettings(raw('GNOME', options), linux).highContrast;
		expect(contrast({ gsettings: { [`${a11y}/high-contrast`]: true } })).toBe(true);
		expect(contrast({ gsettings: { [`${gnomeInterface}/gtk-theme`]: 'HighContrast' } })).toBe(
			true
		);
		expect(contrast({ gsettings: { [`${gnomeInterface}/gtk-theme`]: 'Adwaita' } })).toBe(false);
		expect(contrast({ systemHighContrast: true })).toBe(true);
	});
});

describe('KDE Plasma', () => {
	it('reads the button layout from kwinrc', () => {
		const settings = composeSystemSettings(
			raw('KDE', { config: { kwinButtonsOnLeft: 'X', kwinButtonsOnRight: 'IA' } }),
			linux
		);
		expect(settings.windowControlStyle).toBe('breeze');
		expect(
			settings.windowButtonLayout.equals(
				new WindowButtonLayout({ leading: ['close'], trailing: ['minimize', 'maximize'] })
			)
		).toBe(true);
	});

	it('uses the Breeze defaults without kwinrc', () => {
		const settings = composeSystemSettings(raw('KDE'), linux);
		expect(settings.windowButtonLayout.trailing).toEqual(['minimize', 'maximize', 'close']);
	});

	it('reads the accent and contrast from kdeglobals', () => {
		const settings = composeSystemSettings(
			raw('KDE', {
				config: { kdeAccentColor: '#3DAEE9', kdeColorScheme: 'BreezeHighContrast' }
			}),
			linux
		);
		expect(settings.accentColor).toBe('#3DAEE9');
		expect(settings.highContrast).toBe(true);
	});

	it('takes the portal accent over AccentColor', () => {
		const settings = composeSystemSettings(
			raw('KDE', { config: { kdeAccentColor: '#3DAEE9' }, systemAccent: '#123456' }),
			linux
		);
		expect(settings.accentColor).toBe('#123456');
	});

	it('uses the portal accent without AccentColor', () => {
		const settings = composeSystemSettings(
			raw('KDE', { config: { kdeColorScheme: 'Breeze' }, systemAccent: '#123456' }),
			linux
		);
		expect(settings.accentColor).toBe('#123456');
		expect(settings.highContrast).toBe(false);
	});
});

describe('Xfce and COSMIC', () => {
	it('reads the Xfwm layout or its default', () => {
		const set = composeSystemSettings(
			raw('XFCE', { config: { xfwmButtonLayout: 'CMH|' } }),
			linux
		);
		expect(set.windowControlStyle).toBe('xfwm');
		expect(set.windowButtonLayout.leading).toEqual(['close', 'maximize', 'minimize']);
		expect(set.windowButtonLayout.trailing).toEqual([]);
		const unset = composeSystemSettings(raw('XFCE'), linux);
		expect(unset.windowButtonLayout.trailing).toEqual(['minimize', 'maximize', 'close']);
	});

	it('hides the COSMIC buttons turned off and shows every one by default', () => {
		const set = composeSystemSettings(
			raw('COSMIC', { config: { cosmicShowMinimize: false, cosmicShowMaximize: true } }),
			linux
		);
		expect(set.windowControlStyle).toBe('cosmic');
		expect(set.windowButtonLayout.trailing).toEqual(['maximize', 'close']);
		expect(composeSystemSettings(raw('COSMIC'), linux).windowButtonLayout.trailing).toEqual([
			'minimize',
			'maximize',
			'close'
		]);
	});
});

describe('color scheme', () => {
	const scheme = (settings: RawSettings, platform = linux) =>
		composeSystemSettings(settings, platform).colorScheme;
	const gnomeScheme = (value: string) => ({ [`${gnomeInterface}/color-scheme`]: value });

	it('uses the portal value first', () => {
		expect(
			scheme(raw('GNOME', { colorScheme: 'light', gsettings: gnomeScheme('prefer-dark') }))
		).toBe('light');
		expect(scheme(raw('KDE', { colorScheme: 'dark' }))).toBe('dark');
	});

	it('reads the GNOME color-scheme key on the GNOME family, Cinnamon and MATE', () => {
		for (const desktop of ['GNOME', 'X-Cinnamon', 'MATE', 'Budgie:GNOME', 'Unity']) {
			expect(scheme(raw(desktop, { gsettings: gnomeScheme('prefer-dark') })), desktop).toBe(
				'dark'
			);
		}
		expect(scheme(raw('GNOME', { gsettings: gnomeScheme('prefer-light') }))).toBe('light');
		expect(scheme(raw('GNOME', { gsettings: gnomeScheme('default') }))).toBeNull();
		expect(scheme(raw('GNOME'))).toBeNull();
	});

	it('finds a dark scheme or global theme on KDE', () => {
		expect(scheme(raw('KDE', { config: { kdeColorScheme: 'BreezeDark' } }))).toBe('dark');
		expect(
			scheme(raw('KDE', { config: { kdeLookAndFeelPackage: 'org.kde.breezedark.desktop' } }))
		).toBe('dark');
		expect(scheme(raw('KDE', { config: { kdeColorScheme: 'BreezeLight' } }))).toBeNull();
		expect(scheme(raw('KDE', { gsettings: gnomeScheme('prefer-dark') }))).toBeNull();
	});

	it('reads the COSMIC is_dark flag', () => {
		expect(scheme(raw('COSMIC', { config: { cosmicIsDark: true } }))).toBe('dark');
		expect(scheme(raw('COSMIC', { config: { cosmicIsDark: false } }))).toBe('light');
		expect(scheme(raw('COSMIC'))).toBeNull();
	});

	it('has no store beyond the portal on Xfce and LXQt', () => {
		expect(scheme(raw('XFCE', { gsettings: gnomeScheme('prefer-dark') }))).toBeNull();
		expect(scheme(raw('LXQt', { gsettings: gnomeScheme('prefer-dark') }))).toBeNull();
		expect(scheme(raw('XFCE', { colorScheme: 'dark' }))).toBe('dark');
	});

	it('takes the system value elsewhere', () => {
		expect(scheme(raw('', { colorScheme: 'dark' }), windows)).toBe('dark');
		expect(scheme(raw('GNOME', { gsettings: gnomeScheme('prefer-dark') }), windows)).toBeNull();
	});

	it('is null with a plugin that does not send it', () => {
		const older = {
			...raw('GNOME', { gsettings: { [`${gnomeInterface}/color-scheme`]: 'default' } })
		};
		delete older.colorScheme;
		expect(scheme(older)).toBeNull();
		const config = { ...emptyRawSettings.config };
		delete config.cosmicIsDark;
		expect(scheme({ ...raw('COSMIC'), config })).toBeNull();
	});
});

describe('reduced motion', () => {
	const reduce = (desktop: string, options: Parameters<typeof raw>[1] = {}) =>
		composeSystemSettings(raw(desktop, options), linux).reduceMotion;

	it('is true when any source asks for it, false when one states no such preference', () => {
		expect(reduce('GNOME')).toBeNull();
		expect(reduce('GNOME', { systemReduceMotion: true })).toBe(true);
		expect(reduce('GNOME', { systemReduceMotion: false })).toBe(false);
		expect(
			reduce('GNOME', {
				systemReduceMotion: false,
				gsettings: { [`${gnomeInterface}/enable-animations`]: false }
			})
		).toBe(true);
	});

	it('reads the GNOME animation switch and reduced-motion key on the GNOME family', () => {
		expect(
			reduce('GNOME', { gsettings: { [`${gnomeInterface}/enable-animations`]: true } })
		).toBe(false);
		expect(
			reduce('Budgie:GNOME', { gsettings: { [`${a11y}/reduced-motion`]: 'reduce' } })
		).toBe(true);
		expect(
			reduce('GNOME', { gsettings: { [`${a11y}/reduced-motion`]: 'no-preference' } })
		).toBe(false);
	});

	it('reads the Cinnamon and MATE switches, not the GNOME one', () => {
		const gnomeOff = { [`${gnomeInterface}/enable-animations`]: false };
		expect(reduce('X-Cinnamon', { gsettings: gnomeOff })).toBeNull();
		expect(
			reduce('X-Cinnamon', {
				gsettings: { 'org.cinnamon/desktop-effects-workspace': false }
			})
		).toBe(true);
		expect(
			reduce('MATE', { gsettings: { 'org.mate.interface/gtk-enable-animations': true } })
		).toBe(false);
		expect(
			reduce('MATE', { gsettings: { 'org.mate.interface/enable-animations': false } })
		).toBe(true);
	});

	it('reads the KDE animation speed, a missing one being the default speed', () => {
		expect(reduce('KDE')).toBe(false);
		expect(reduce('KDE', { config: { kdeAnimationDurationFactor: '0' } })).toBe(true);
		expect(reduce('KDE', { config: { kdeAnimationDurationFactor: '0.5' } })).toBe(false);
	});

	it('has only the portal on Xfce, LXQt and COSMIC', () => {
		const gnomeOff = { [`${gnomeInterface}/enable-animations`]: false };
		for (const desktop of ['XFCE', 'LXQt', 'COSMIC']) {
			expect(reduce(desktop, { gsettings: gnomeOff }), desktop).toBeNull();
			expect(reduce(desktop, { systemReduceMotion: true }), desktop).toBe(true);
		}
	});
});

describe('text scale factor', () => {
	const scale = (desktop: string, options: Parameters<typeof raw>[1] = {}) =>
		composeSystemSettings(raw(desktop, options), linux).textScaleFactor;

	it('reads text-scaling-factor on the GNOME family and Cinnamon', () => {
		expect(scale('GNOME')).toBeNull();
		expect(
			scale('GNOME', { gsettings: { [`${gnomeInterface}/text-scaling-factor`]: 1.25 } })
		).toBe(1.25);
		expect(
			scale('GNOME', { gsettings: { [`${gnomeInterface}/text-scaling-factor`]: 0 } })
		).toBe(null);
		expect(
			scale('X-Cinnamon', {
				gsettings: { 'org.cinnamon.desktop.interface/text-scaling-factor': 1.5 }
			})
		).toBe(1.5);
	});

	it('divides the MATE font DPI by 96, the automatic DPI being unknown', () => {
		expect(scale('MATE', { gsettings: { 'org.mate.font-rendering/dpi': 120 } })).toBe(1.25);
		expect(scale('MATE', { gsettings: { 'org.mate.font-rendering/dpi': 0 } })).toBeNull();
	});

	it('is 1 on KDE under Wayland and the forced font DPI under X11', () => {
		const forced = { kdeForceFontDpi: '120' };
		expect(scale('KDE', { config: forced, xdgSessionType: 'wayland' })).toBe(1);
		expect(scale('KDE', { config: forced, xdgSessionType: 'x11' })).toBe(1.25);
		expect(scale('KDE', { xdgSessionType: 'x11' })).toBe(1);
		expect(scale('KDE', { config: { kdeForceFontDpi: '0' }, xdgSessionType: 'x11' })).toBe(1);
	});

	it('divides the Xfce Xft/DPI by 96, 1 without it', () => {
		expect(scale('XFCE')).toBe(1);
		expect(scale('XFCE', { config: { xfceDpi: '144' } })).toBe(1.5);
		expect(scale('XFCE', { config: { xfceDpi: '-1' } })).toBeNull();
		expect(scale('XFCE', { config: { xfceDpi: 'big' } })).toBeNull();
	});

	it('is unknown on COSMIC and LXQt', () => {
		expect(scale('COSMIC')).toBeNull();
		expect(scale('LXQt')).toBeNull();
	});
});

describe('cursor size', () => {
	const cursor = (desktop: string, options: Parameters<typeof raw>[1] = {}) =>
		composeSystemSettings(raw(desktop, options), linux).cursorSize;

	it('reads the cursor-size key of each GSettings desktop', () => {
		expect(cursor('GNOME', { gsettings: { [`${gnomeInterface}/cursor-size`]: 32 } })).toBe(32);
		expect(
			cursor('X-Cinnamon', {
				gsettings: { 'org.cinnamon.desktop.interface/cursor-size': 48 }
			})
		).toBe(48);
		expect(
			cursor('MATE', { gsettings: { 'org.mate.peripherals-mouse/cursor-size': 24 } })
		).toBe(24);
	});

	it('reads the KDE, Xfce, COSMIC and LXQt files, KDE defaulting to 24', () => {
		expect(cursor('KDE')).toBe(24);
		expect(cursor('KDE', { config: { kdeCursorSize: '36' } })).toBe(36);
		expect(cursor('XFCE', { config: { xfceCursorSize: '40' } })).toBe(40);
		expect(cursor('COSMIC', { config: { cosmicCursorSize: 28 } })).toBe(28);
		expect(cursor('LXQt', { config: { lxqtCursorSize: '30' } })).toBe(30);
	});

	it('takes 0 or less as the cursor theme default', () => {
		expect(cursor('GNOME', { gsettings: { [`${gnomeInterface}/cursor-size`]: 0 } })).toBeNull();
		expect(cursor('KDE', { config: { kdeCursorSize: '0' } })).toBeNull();
		expect(cursor('XFCE')).toBeNull();
	});
});

describe('other platforms', () => {
	it('use the platform defaults and the system accent', () => {
		const settings = composeSystemSettings(
			raw('GNOME', {
				systemAccent: '#0078D4',
				gsettings: { [`${gnomeWm}/button-layout`]: 'close:' }
			}),
			windows
		);
		expect(settings.desktopEnvironment).toBeNull();
		expect(settings.windowControlStyle).toBe('windows');
		expect(settings.windowButtonLayout.equals(WindowButtonLayout.defaultFor('windows'))).toBe(
			true
		);
		expect(settings.accentColor).toBe('#0078D4');
	});

	it('take the system reduced motion and text scale, without a cursor size', () => {
		const settings = composeSystemSettings(
			{
				...raw('', {
					systemReduceMotion: true,
					gsettings: { [`${gnomeInterface}/cursor-size`]: 32 }
				}),
				systemTextScaleFactor: 1.5
			},
			windows
		);
		expect(settings.reduceMotion).toBe(true);
		expect(settings.textScaleFactor).toBe(1.5);
		expect(settings.cursorSize).toBeNull();
	});

	it('honor the system high-contrast preference', () => {
		expect(
			composeSystemSettings(raw('', { systemHighContrast: true }), windows).highContrast
		).toBe(true);
	});

	it('give the web no desktop environment', () => {
		const settings = composeSystemSettings(
			raw('GNOME'),
			new Platform({ os: 'linux', isWeb: true })
		);
		expect(settings.desktopEnvironment).toBeNull();
		expect(settings.windowControlStyle).toBe('none');
	});
});

describe('helpers', () => {
	it('compare settings field by field', () => {
		const a = composeSystemSettings(raw('GNOME'), linux);
		expect(sameSystemSettings(a, composeSystemSettings(raw('GNOME'), linux))).toBe(true);
		expect(
			sameSystemSettings(
				a,
				composeSystemSettings(raw('GNOME', { systemAccent: '#111111' }), linux)
			)
		).toBe(false);
		expect(
			sameSystemSettings(
				a,
				composeSystemSettings(raw('GNOME', { colorScheme: 'dark' }), linux)
			)
		).toBe(false);
	});

	it('load the defaults without a source or when reading fails', async () => {
		const defaults = await loadSystemSettings({ platform: linux });
		expect(defaults.desktopEnvironment).toBe('unknown');
		const failing = await loadSystemSettings({
			platform: linux,
			source: {
				read: () => Promise.reject(new Error('no plugin')),
				subscribe: async () => () => {}
			}
		});
		expect(failing.windowControlStyle).toBe(defaults.windowControlStyle);
		const read = await loadSystemSettings({
			platform: linux,
			source: { read: async () => raw('KDE'), subscribe: async () => () => {} }
		});
		expect(read.desktopEnvironment).toBe('kde');
	});
});
