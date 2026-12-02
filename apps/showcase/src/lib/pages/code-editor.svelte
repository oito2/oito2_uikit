<!--
  Copyright (C) 2026  OITO2

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU General Public License for more details.

  You should have received a copy of the GNU General Public License
  along with this program.  If not, see <https://www.gnu.org/licenses/>.
-->

<script lang="ts">
	import { Commands, ListCollection, Select, Shortcut, Switch } from '@oito2/ui';
	import { CodeEditor, type LineMarker } from '@oito2/ui-code-editor';
	import { codeSamples } from '#lib/code-samples.js';

	const languages = new ListCollection([
		'typescript',
		'rust',
		'python',
		'css',
		'json',
		'gitignore'
	]);
	let language = $state<string | null>('typescript');
	let code = $state((codeSamples.typescript ?? '').trimEnd());
	let showLineNumbers = $state(true);
	let readOnly = $state(false);

	/** Switches the sample along with the language. */
	function pick(next: string | null) {
		language = next;
		code = (codeSamples[next ?? ''] ?? '').trimEnd();
	}

	let lines = $derived(code.split('\n').length);

	const config = `[package]
name = "demo"
version = "0.1.0"
edition = "2021"
licence = "GPL-3.0-only"

[dependencies]
serde = "1"`;
	const markers: Record<number, LineMarker> = {
		1: { type: 'info', message: 'The manifest of the crate' },
		5: { type: 'error', message: 'Unknown key "licence": did you mean "license"?' },
		8: { type: 'warning', message: 'Pin the version with "1.0"' }
	};

	const log = `Compiling demo v0.1.0\nRunning build script\nerror: unknown key licence in Cargo.toml\nBuild failed after 1.2s`;

	let ran = $state<string[]>([]);
	const commands = [
		{
			id: 'find',
			label: 'Find',
			shortcut: Shortcut.parse('Ctrl+F'),
			onInvoke: () => (ran = [...ran, 'Find'])
		},
		{
			id: 'save',
			label: 'Save',
			shortcut: Shortcut.parse('Ctrl+S'),
			onInvoke: () => (ran = [...ran, 'Save'])
		}
	];
</script>

<main class="showcase-page">
	<p>
		<code>CodeEditor</code> edits code on CodeMirror 6, colored with the syntax roles of the
		active color scheme through the same highlight.js grammars as <code>CodeBlock</code>. It
		brings undo and redo, indentation with Tab and Shift+Tab and moving lines with Alt and the
		arrows; Ctrl+Tab and Ctrl+Shift+Tab leave it.
	</p>

	<section aria-labelledby="code-editor-editing">
		<h2 id="code-editor-editing">Editing</h2>
		<div class="row">
			<Select.Root
				collection={languages}
				label="Language"
				value={language}
				onValueChange={pick}
			/>
			<label class="row">Line numbers <Switch bind:checked={showLineNumbers} /></label>
			<label class="row">Read-only <Switch bind:checked={readOnly} /></label>
		</div>
		<CodeEditor
			bind:value={code}
			{language}
			{showLineNumbers}
			{readOnly}
			minLines={8}
			maxLines={16}
			label="{language} sample"
		/>
		<p class="code-editor-status">{lines} lines, {code.length} characters</p>
	</section>

	<section aria-labelledby="code-editor-markers">
		<h2 id="code-editor-markers">Line markers</h2>
		<p>
			<code>lineMarkers</code> puts an error, warning or information icon beside a line, with the
			message as a tooltip; assistive technologies read the messages as the description of the editor.
		</p>
		<CodeEditor
			defaultValue={config}
			language="ini"
			lineMarkers={markers}
			minLines={8}
			label="Cargo.toml"
		/>
	</section>

	<section aria-labelledby="code-editor-lines">
		<h2 id="code-editor-lines">Highlighted lines</h2>
		<p>
			<code>highlightedLines</code> draws lines on a tint of the primary color with a bar
			along their leading edge, as in <code>CodeBlock</code>.
		</p>
		<CodeEditor defaultValue={log} highlightedLines={[3]} readOnly label="build.log" />
	</section>

	<section aria-labelledby="code-editor-keys">
		<h2 id="code-editor-keys">Shortcuts of the app</h2>
		<p>
			Find, replace and save are left to the app: Ctrl+F and Ctrl+S inside the editor reach
			the
			<code>Commands</code> around it.
		</p>
		<Commands {commands}>
			<CodeEditor defaultValue="// Press Ctrl+F or Ctrl+S here." language="ts" minLines={3} />
		</Commands>
		<p class="code-editor-status" aria-live="polite">
			{ran.length === 0 ? 'No command yet' : `Ran: ${ran.join(', ')}`}
		</p>
	</section>
</main>

<style>
	.code-editor-status {
		margin: 0;
		color: var(--oito2-color-on-surface-variant);
		font: var(--oito2-type-body-small);
	}
</style>
