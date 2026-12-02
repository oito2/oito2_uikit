---
'@oito2/ui-settings': minor
---

`tauri-plugin-oito2-settings` moves to `oito2_settings` 0.2.0, and `composeSystemSettings` composes the new `SystemSettings` fields of each desktop: `reduceMotion` (the settings portal, the animation switches of GNOME, Cinnamon and MATE, GNOME's reduced-motion key, KDE's animation speed), `textScaleFactor` (GNOME's and Cinnamon's text scaling factor, the MATE, Xfce and KDE X11 font DPI) and `cursorSize`; on Windows and macOS the system's reduced motion and text scale. The Linux accent now prefers the settings portal's accent on every desktop; without it, KDE uses `kdeglobals` and only GNOME reads its `accent-color` key, so Cinnamon, MATE, Xfce and COSMIC no longer report GNOME's blue. `RawSettings` and `ConfigValues` gain the fields these rules read, and `SettingValue` takes numbers.
