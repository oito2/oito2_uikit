---
'@oito2/ui-settings': patch
---

`tauri-plugin-oito2-settings` now uses `oito2_settings` 0.1.1. On Linux, a configuration directory that doesn't exist when the app starts (such as the COSMIC window-button settings on a fresh session) is watched once it appears, so the first change made there reaches `SystemSettingsScope` through `oito2-settings://changed` without waiting for the window to regain focus.
