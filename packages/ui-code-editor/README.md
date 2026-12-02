# @oito2/ui-code-editor

Code editor for `@oito2/ui`: an editable code field built on CodeMirror 6, colored with the oito2 syntax palette, with line numbers, highlighted lines and line markers.

[![npm](https://img.shields.io/npm/v/@oito2/ui-code-editor?label=npm)](https://www.npmjs.com/package/@oito2/ui-code-editor)
[![License](https://img.shields.io/badge/license-GPL--3.0-blue)](https://github.com/oito2/oito2_uikit/blob/main/LICENSE)

## Installation

```bash
pnpm add @oito2/ui-code-editor @oito2/ui-syntax @oito2/ui svelte
```

`svelte` (`^5.57.0`), `@oito2/ui` and `@oito2/ui-syntax` are peer dependencies. Set up `@oito2/ui` first (its `styles.css` and a `ThemeProvider`): the code colors come from the `--oito2-syntax-*` roles of the enclosing theme. Import `@oito2/ui-syntax/fonts.css` to write code in JetBrains Mono; without it, the editor uses the system monospace fonts.

## Usage

```svelte
<script lang="ts">
	import { CodeEditor } from '@oito2/ui-code-editor';

	let code = $state('const greeting = "Hello";\n');
</script>

<CodeEditor
	bind:value={code}
	language="ts"
	minLines={10}
	maxLines={30}
	highlightedLines={[1]}
	lineMarkers={{ 1: { type: 'warning', message: 'Unused variable' } }}
	label="greeting.ts"
/>
```

The editor brings undo and redo, indentation with Tab and Shift+Tab, moving lines with Alt and the arrows, and the usual cursor and selection keys. Find, replace and save are left to the app, so Ctrl+F and Ctrl+S reach the `Commands` around the editor; since Tab indents, Ctrl+Tab and Ctrl+Shift+Tab move the focus out of it. Pass more CodeMirror extensions, such as `@codemirror/search`, through `extensions`, and reach the `EditorView` with `bind:view`.

Highlighting uses the highlight.js grammars of `@oito2/ui-syntax`, so the editor and `CodeBlock` accept the same language names and color code the same way. Code up to 5 000 UTF-16 code units is highlighted on every edit; longer code, up to 20 000, is highlighted off the UI thread once the edits pause; longer code stays plain text (`backgroundHighlightLength`, `maxHighlightLength`). In `vite dev`, add `@oito2/ui-syntax` to `optimizeDeps.exclude` so its worker file is served.

## What's inside

| Export                                  | Purpose                                                                                                                                                                                                                                                                             |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CodeEditor`                            | The editor: `value` (bindable), `defaultValue`, `onValueChange`, `language`, `highlighter`, `readOnly`, `showLineNumbers`, `highlightedLines`, `lineMarkers`, `minLines`, `maxLines`, `autofocus`, `label`, `maxHighlightLength`, `backgroundHighlightLength`, `extensions`, `view` |
| `LineMarker`, `LineMarkers` (types)     | A marker (`type` and `message`) and the markers by line number, as a `Map` or a record                                                                                                                                                                                              |
| `lineMarkerTypes`, `lineMarkerInfoType` | The marker kinds (`error`, `warning`, `info`) and the `InfoType` that gives each its icon and color                                                                                                                                                                                 |
| `syntaxHighlighting`                    | The CodeMirror extension that colors code with a `Highlighter`, for an `EditorView` of your own                                                                                                                                                                                     |
| `EditorView` (type)                     | Re-exported from `@codemirror/view`                                                                                                                                                                                                                                                 |

## Links

- Live showcase: <https://oito2.github.io/oito2_uikit/>
- Repository: <https://github.com/oito2/oito2_uikit>

## License

GPL-3.0 — see [LICENSE](https://github.com/oito2/oito2_uikit/blob/main/LICENSE).
