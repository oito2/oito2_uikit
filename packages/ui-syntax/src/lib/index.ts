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

// Public API of @oito2/ui-syntax.

export type { SyntaxPalette, SyntaxRole } from '@oito2/ui/theme';
export { defaultLanguages } from './languages.js';
export { HighlighterTheme, roleOfScope, scopeRoles, type ScopeStyle } from './highlighter-theme.js';
export {
	Highlighter,
	highlightedCodeOf,
	type HighlightOptions,
	type HighlightTokens,
	type HighlightedCode,
	type SyntaxRun
} from './highlighter.js';
export { tokenizeInBackground, type BackgroundTokenizer } from './background-highlight.js';
export { gitignoreLanguage } from './gitignore-language.js';
export {
	defaultBackgroundHighlightLength,
	defaultMaxHighlightLength
} from './code-block-limits.js';
export { default as CodeBlock } from './CodeBlock.svelte';
export {
	GitignoreMatch,
	GitignoreMatcher,
	GitignoreRule,
	trimGitignoreTrailingSpaces,
	type GitignoreParseOptions,
	type GitignorePathOptions
} from './gitignore-matcher.js';
