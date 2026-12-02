🌐 [Português](../../pt-br/architecture/system-settings.md) | **English** | 🏠 [Index](../index.md)

---

# System settings

How an oito2 app learns the desktop environment, the window button layout, the accent color, the light or dark preference and the high-contrast preference of the system it runs on. The work is split on purpose: the Rust plugin only **reads** raw values, and the TypeScript package **composes** them, so every rule is a pure function tested without the platform.

```text
tauri-plugin-oito2-settings        @oito2/ui-settings                       @oito2/ui
(on oito2_settings)
  read_raw_settings()  ─ RawSettings ─►  composeSystemSettings(raw, platform)  ─►  SystemScope
  read_settings command                  SystemSettingsScope                        useSystemSettings()
  oito2-settings://changed              loadSystemSettings()
```

For setting it up in an app, see the [Desktop integration guide](../guides/desktop-integration.md) and the [`@oito2/ui-settings` README](../../../packages/ui-settings/README.md).

## What the components consume: `SystemSettings`

Defined in `packages/ui/src/lib/foundation/system-settings.ts`:

| Field                | Type                         | Meaning                                                                   |
| -------------------- | ---------------------------- | ------------------------------------------------------------------------- |
| `platform`           | `Platform`                   | Operating system and whether it runs on the web                           |
| `desktopEnvironment` | `DesktopEnvironment \| null` | The Linux desktop; `null` outside native Linux                            |
| `windowControlStyle` | `WindowControlStyle`         | The look of the window buttons                                            |
| `windowButtonLayout` | `WindowButtonLayout`         | The buttons on each side, in order                                        |
| `accentColor`        | `string \| null`             | The system accent as hex                                                  |
| `colorScheme`        | `Brightness \| null`         | The light or dark scheme the system asks for; `null` without a preference |
| `highContrast`       | `boolean`                    | Whether the system asks for high contrast                                 |
| `reduceMotion`       | `boolean \| null`            | Whether the system asks for reduced motion; `null` when unknown           |
| `textScaleFactor`    | `number \| null`             | The text scale the desktop sets, as read; `null` when unknown             |
| `cursorSize`         | `number \| null`             | The cursor size in pixels; `null` when unknown or the theme's default     |

`SystemScope` provides it; `useSystemSettings()` reads it, falling back to `fallbackSystemSettings(Platform.current())` without a scope. The fallback derives everything from the platform: on native Linux the desktop is `unknown` (style `gnome`), on Windows the style is `windows`, on macOS `macos`, on the web and touch platforms `none`; the layout is `WindowButtonLayout.defaultFor(style)` (close, minimize, maximize on the leading side for macOS; minimize, maximize, close on the trailing side otherwise); no accent; no color scheme preference; no high contrast; reduced motion, text scale and cursor size unknown (`null`).

## `tauri-plugin-oito2-settings` (Rust)

The plugin is a thin Tauri layer over the [`oito2_settings`](https://docs.rs/oito2_settings) crate of [oito2_rs](https://github.com/oito2/oito2_rs), which the other OITO2 Rust user interfaces share. The crate holds every platform reader and watcher; the plugin only exposes them to the webview and re-exports `read_raw_settings`, `RawSettings`, `ConfigValues`, `SettingValue`, `ColorScheme`, `Error` and `Result`.

### Command and event

| Name                       | Kind    | Behavior                                                                                                                    |
| -------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------------- |
| `read_settings`            | Command | Runs `read_raw_settings()` on a blocking worker (`spawn_blocking`) and returns `RawSettings`                                |
| `oito2-settings://changed` | Event   | Emitted with the new `RawSettings` after a watched setting changes, and only when the values differ from the last ones read |

`init()` starts `oito2_settings::watch` on a thread of its own when the app starts (the watcher reads the settings once before returning) and keeps the watcher in the app state for the life of the app. It watches on Linux, Windows and macOS; on macOS the notifications arrive through the app's main run loop, which every Tauri app runs. When the watcher cannot start, the plugin writes the reason to stderr and the app keeps working without change events.

Errors serialize as `{ kind, message }` with `kind` `unsupported` or `internal`. The default permission set `oito2-settings:default` allows `read_settings`; listening to the event is covered by `core:default`.

### `RawSettings`

Serialized in camelCase: `xdgCurrentDesktop`, `desktopSession`, `xdgSessionType`, `gsettings` (values by `schema/key`: a string, a boolean or a number), `config` (`kwinButtonsOnLeft`, `kwinButtonsOnRight`, `kdeAccentColor`, `kdeColorScheme`, `kdeLookAndFeelPackage`, `xfwmButtonLayout`, `cosmicShowMinimize`, `cosmicShowMaximize`, `cosmicIsDark`, `kdeAnimationDurationFactor`, `kdeForceFontDpi`, `kdeCursorSize`, `xfceDpi`, `xfceCursorSize`, `cosmicCursorSize`, `lxqtCursorSize`), `systemAccent` (`#RRGGBB` or `null`; the settings portal's accent on Linux), `systemHighContrast`, `colorScheme` (`light`, `dark` or `null`), `systemReduceMotion` (`boolean` or `null`) and `systemTextScaleFactor` (`number` or `null`). A plugin older than these fields leaves some of them out; `@oito2/ui-settings` reads a missing one as `null`.

### Sources

What each platform reads (environment, GSettings, the XDG desktop portal and the configuration files on Linux; the Windows Runtime on Windows; AppKit on macOS) and how each one is watched are documented with the crate: [settings sources](https://github.com/oito2/oito2_rs/blob/main/docs/en/reference/settings-sources.md), [readers](https://github.com/oito2/oito2_rs/blob/main/docs/en/architecture/readers.md), [watchers](https://github.com/oito2/oito2_rs/blob/main/docs/en/architecture/watchers.md) and the [JSON contract](https://github.com/oito2/oito2_rs/blob/main/docs/en/reference/json-contract.md).

## `@oito2/ui-settings` (TypeScript)

### `composeSystemSettings(raw, platform)`

On **native Linux**, the desktop environment comes from `detectDesktopEnvironment` (the first recognized `XDG_CURRENT_DESKTOP` entry, then `DESKTOP_SESSION`). The rest follows this matrix, exactly as implemented in `compose.ts`:

| Desktop environment                                       | Control style | Button layout source                                                            | Default when the source is missing | Accent                                             | High contrast                                                                      |
| --------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------- | ---------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `kde`                                                     | `breeze`      | `kwinrc` `ButtonsOnLeft` / `ButtonsOnRight`                                     | `MS` / `HIAX` (KWin's defaults)    | The portal accent, else `kdeglobals` `AccentColor` | Portal contrast, or `ColorScheme` containing `contrast`                            |
| `xfce`                                                    | `xfwm`        | `xfwm4.xml` `button_layout`                                                     | `O\|SHMC` (xfwm4's default)        | The portal accent                                  | Portal contrast, GNOME `high-contrast`, or a `gtk-theme` containing `highcontrast` |
| `cosmic`                                                  | `cosmic`      | `show_minimize` / `show_maximize` flags; close always; all on the trailing side | A missing flag shows the button    | The portal accent                                  | Same as `xfce`                                                                     |
| `cinnamon`                                                | `gnome`       | GSettings `org.cinnamon.desktop.wm.preferences/button-layout`                   | `defaultFor('gnome')`              | The portal accent                                  | Same as `xfce`                                                                     |
| `mate`                                                    | `gnome`       | GSettings `org.mate.Marco.general/button-layout`                                | `defaultFor('gnome')`              | The portal accent                                  | Same as `xfce`                                                                     |
| `gnome`, `budgie`, `lxqt`, `pantheon`, `unity`, `unknown` | `gnome`       | GSettings `org.gnome.desktop.wm.preferences/button-layout`                      | `defaultFor('gnome')`              | The portal accent                                  | Same as `xfce`                                                                     |

The portal accent is `systemAccent`, the settings portal's `accent-color`, and it wins on every desktop. Without it, KDE uses `kdeglobals` `AccentColor` and GNOME (`gnome` only, not the rest of its family) its named accent: `org.gnome.desktop.interface/accent-color` when it names one of the nine `accentColors` (`blue`, `teal`…, `slate`), mapped to that accent's hex. Every other desktop then has no accent (`null`).

The **color scheme** is `colorScheme` of `RawSettings` (the settings portal on Linux) when it is `light` or `dark`. When the portal states no preference, each Linux desktop's own store decides, as `oito2_foundation` does:

| Desktop environment                                                   | Color scheme without a portal preference                                                                            |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `kde`                                                                 | `dark` when `kdeColorScheme` (else `kdeLookAndFeelPackage`) contains `dark`, else `null`                            |
| `cosmic`                                                              | `cosmicIsDark`: `dark` when `true`, `light` when `false`, `null` when missing                                       |
| `xfce`, `lxqt`                                                        | `null`: no store beyond the portal                                                                                  |
| `gnome`, `budgie`, `cinnamon`, `mate`, `pantheon`, `unity`, `unknown` | GSettings `org.gnome.desktop.interface/color-scheme`: `prefer-dark` → `dark`, `prefer-light` → `light`, else `null` |

**Reduced motion** is `true` when any source asks for it, `false` when a source states no such preference and `null` when none is available. The sources are `systemReduceMotion` (the portal's `reduced-motion`) plus each desktop's own:

| Desktop environment                               | Reduced motion sources besides the portal                                                                                                             |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kde`                                             | `kdeAnimationDurationFactor` of `0` → `true`; any other or missing value → `false` (KDE is never `null`)                                              |
| `cinnamon`                                        | `org.cinnamon.desktop.interface/enable-animations` and `org.cinnamon/desktop-effects-workspace` (`false` → `true`)                                    |
| `mate`                                            | `org.mate.interface/enable-animations` and `gtk-enable-animations` (`false` → `true`)                                                                 |
| `xfce`, `lxqt`, `cosmic`                          | None                                                                                                                                                  |
| `gnome`, `budgie`, `pantheon`, `unity`, `unknown` | `org.gnome.desktop.interface/enable-animations` (`false` → `true`) and `org.gnome.desktop.a11y.interface/reduced-motion` (`reduce` / `no-preference`) |

The **text scale factor** and the **cursor size** come from each desktop's store; a DPI is divided by 96, and a size of 0 or less is the cursor theme's default (`null`):

| Desktop environment                               | Text scale factor                                                                         | Cursor size                                  |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------- |
| `kde`                                             | `1` under Wayland (`xdgSessionType`); under X11 `kdeForceFontDpi` / 96, `1` when unforced | `kdeCursorSize`, `24` when missing           |
| `xfce`                                            | `xfceDpi` / 96, `1` when missing, `null` when 0 or less or not a number                   | `xfceCursorSize`                             |
| `cinnamon`                                        | `org.cinnamon.desktop.interface/text-scaling-factor` (above 0)                            | `org.cinnamon.desktop.interface/cursor-size` |
| `mate`                                            | `org.mate.font-rendering/dpi` / 96 (0 or less is the automatic DPI: `null`)               | `org.mate.peripherals-mouse/cursor-size`     |
| `cosmic`                                          | `null`                                                                                    | `cosmicCursorSize`                           |
| `lxqt`                                            | `null`                                                                                    | `lxqtCursorSize`                             |
| `gnome`, `budgie`, `pantheon`, `unity`, `unknown` | `org.gnome.desktop.interface/text-scaling-factor` (above 0)                               | `org.gnome.desktop.interface/cursor-size`    |

`textScaleFactor` is the desktop preference as read. A webview may already apply part of it (WebKitGTK follows the font DPI), so `@oito2/ui` doesn't scale text unless asked: a `SystemSettingsScope` (or `SystemScope`) with `applyTextScale` makes the `ThemeProvider` inside it set `--oito2-text-scale` to the factor on KDE Plasma, Xfce, Cinnamon, MATE, COSMIC and LXQt, whose text scale the webview doesn't follow; the type styles multiply their sizes by it. The factor replaces the scale instead of multiplying it, and the GNOME family (GNOME, Budgie, Pantheon, Unity and unknown desktops) and the other platforms keep the webview's own text size. `appliedTextScale(settings)` returns the factor that applies. It is off by default until the LiveCD round measures each desktop.

When `reduceMotion` is `true`, the `ThemeProvider` sets `data-oito2-reduce-motion` on its root: every animation that `prefers-reduced-motion: reduce` turns off turns off inside it too, and the components that animate from script (page transitions, carousels, alerts, tours, the table of contents, the marquee, animated icons, skeletons) check both. Reduced motion is the system setting **or** the browser query; the setting never turns animations back on. The cursor size is only exposed.

On **Windows and macOS** (and any non-Linux platform), there is no desktop environment, the style and layout are the platform defaults, `accentColor` is `systemAccent`, `colorScheme` is the `colorScheme` of `RawSettings`, `highContrast` is `systemHighContrast`, `reduceMotion` is `systemReduceMotion`, `textScaleFactor` is `systemTextScaleFactor` and `cursorSize` is `null`.

The button layout parsers live in `@oito2/ui` (`WindowButtonLayout.parseGnome`, `parseKde`, `parseXfwm`); they skip unknown tokens and repeated buttons.

### `SystemSettingsScope`

A `SystemScope` fed by a `SettingsSource` (default: `tauriSettingsSource` inside Tauri, none in a browser):

1. Starts from `initialSettings` or `fallbackSystemSettings(platform)`.
2. Once mounted, reads the settings (`invoke('plugin:oito2-settings|read_settings')`).
3. Subscribes to `oito2-settings://changed`.
4. Reads again whenever the window regains focus, which also catches changes made while the plugin's watcher could not start.

Each read carries a generation number, so a slow read never overwrites a newer one. New values that cannot be composed, or that equal the current ones (`sameSystemSettings`), are ignored; real changes call `onSettingsChange`. A failed read keeps the current settings.

`loadSystemSettings(options)` performs a single read and resolves to the platform defaults in a browser or on failure.

## Testing

| What                         | Where                                                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Composition rules            | `packages/ui-settings/src/lib/compose.test.ts` (Node), against hand-written `RawSettings`, color scheme included |
| Detection, layouts, fallback | `packages/ui/src/lib/foundation/*.test.ts`, compared with `fixtures/parity/foundation.json` from oito2_ui        |
| The scope                    | `SystemSettingsScope.svelte.test.ts`, with a fake `source`                                                       |
| JSON contract of the plugin  | `cargo test -p tauri-plugin-oito2-settings` (camelCase fields of `RawSettings`, error kinds)                     |
| Readers, parsers, watchers   | The tests of `oito2_settings` in oito2_rs                                                                        |
| A real desktop               | `cargo test -p tauri-plugin-oito2-settings -- --ignored --nocapture` prints what the plugin reads on the machine |
