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

// Public API of @oito2/ui-code-editor.

export { default as CodeEditor } from './CodeEditor.svelte';
export {
	lineMarkerInfoType,
	lineMarkerTypes,
	type LineMarker,
	type LineMarkerType,
	type LineMarkers
} from './line-marker.js';
export { syntaxHighlighting, type SyntaxHighlightingOptions } from './syntax-highlighting.js';
export type { EditorView } from '@codemirror/view';
