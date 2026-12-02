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

import type { Language, LanguageFn } from 'highlight.js';

/** An escaped character, such as `\#` or `\ `. */
const escape = { scope: 'symbol', begin: /\\./, relevance: 0 };

/**
 * The highlight.js grammar of gitignore files, which highlight.js doesn't ship; it also
 * answers to the `ignore` and `dockerignore` aliases and is never auto-detected.
 *
 * Comments are `comment`; a leading `!`, a leading `/` (after the `!` too) and a trailing
 * `/` are `keyword`; escapes such as `\#` are `symbol`; bracket expressions such as `[a-z]`
 * are `regexp`; the wildcards `**`, `*` and `?` are `meta`; and trailing blanks, which git
 * ignores, are `deletion`.
 */
export const gitignoreLanguage: LanguageFn = (): Language => ({
	name: 'gitignore',
	aliases: ['ignore', 'dockerignore'],
	disableAutodetect: true,
	contains: [
		{ scope: 'comment', begin: /^#/, end: /$/, relevance: 0 },
		{ scope: 'keyword', begin: /^!/, relevance: 0 },
		escape,
		{ scope: 'keyword', begin: /(?:^|(?<=^!))\//, relevance: 0 },
		{ scope: 'keyword', begin: /\/(?=[ \t]*$)/, relevance: 0 },
		{
			scope: 'regexp',
			begin: /\[(?=[^\]\n]*\])/,
			end: /\]/,
			contains: [escape],
			relevance: 0
		},
		{ scope: 'meta', begin: /\*\*|\*|\?/, relevance: 0 },
		{ scope: 'deletion', begin: /[ \t]+$/, relevance: 0 }
	]
});
