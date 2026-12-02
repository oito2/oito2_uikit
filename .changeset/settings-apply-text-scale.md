---
'@oito2/ui-settings': minor
---

`SystemSettingsScope` takes `applyTextScale`, so a `ThemeProvider` inside it scales its text by the desktop text scale on the desktops whose text scale the webview doesn't follow. Reduced motion from the system settings now turns animations off inside the theme.
