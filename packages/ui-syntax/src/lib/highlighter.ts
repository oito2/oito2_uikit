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

import hljs from 'highlight.js/lib/core';
import type { HLJSApi, Language, LanguageFn } from 'highlight.js';
import type { SyntaxRole } from '@oito2/ui/theme';
import { roleOfScope } from './highlighter-theme.js';
import { defaultLanguages } from './languages.js';

/** A run of highlighted code: text that shares one token scope and role. */
export interface SyntaxRun {
	/** The code text. */
	readonly text: string;
	/** The highlight.js scope of the token that directly holds the text, or `null` for plain text. */
	readonly scope: string | null;
	/** The palette role that colors the text. */
	readonly role: SyntaxRole;
	/** Whether the text is in italics: comments and emphasis. */
	readonly italic: boolean;
	/** Whether the text is bold: strong markup. */
	readonly bold: boolean;
}

/** Code split into colored runs by a `Highlighter`. */
export interface HighlightedCode {
	/** The registered name of the language used, such as `typescript` for `ts`, or `null` when the code stayed plain text. */
	readonly language: string | null;
	/** The runs, which joined give back the code. */
	readonly runs: readonly SyntaxRun[];
}

/** The options of `Highlighter.highlight`. */
export interface HighlightOptions {
	/** The language name or alias, such as `ts` or `yml`, in any letter case. */
	language?: string | null;
	/** Whether a missing `language` is guessed among the registered ones. Defaults to false. */
	autoDetect?: boolean;
}

const entities: Record<string, string> = {
	'&amp;': '&',
	'&lt;': '<',
	'&gt;': '>',
	'&quot;': '"',
	'&#x27;': "'",
	'&#39;': "'"
};

/** Returns `text` with the HTML entities highlight.js escapes turned back into characters. */
function unescape(text: string): string {
	return text.replace(/&(?:amp|lt|gt|quot|#x27|#39);/g, (entity) => entities[entity] ?? entity);
}

/**
 * Returns the highlight.js scope of a token from the classes of its HTML span: `hljs-title
 * function_` is `title.function`. A sub-language span, such as `language-css`, has none.
 */
function scopeOfClasses(classes: string): string | null {
	const [first, ...rest] = classes.trim().split(/\s+/);
	if (!first?.startsWith('hljs-')) return null;
	return [first.slice(5), ...rest.map((part) => part.replace(/_+$/, ''))].join('.');
}

/**
 * Code split into tokens without colors by `Highlighter.tokenize`: contiguous runs, each
 * with the innermost highlight.js scope that holds it, neighbors of the same scope joined.
 *
 * The tokens are plain data that a `Worker` can post, and `highlightedCodeOf` colors them
 * with the palette roles the way `Highlighter.highlight` does.
 */
export interface HighlightTokens {
	/** The tokenized code. */
	readonly code: string;
	/** The registered name of the language used, such as `typescript` for `ts`. */
	readonly language: string;
	/** The end offset of every run in `code`, in UTF-16 code units, in order. */
	readonly ends: Int32Array;
	/** The index in `scopeNames` of the scope of every run, or -1 for plain text. */
	readonly scopes: Int32Array;
	/** The distinct scopes the runs refer to. */
	readonly scopeNames: readonly string[];
}

/**
 * Splits the HTML highlight.js renders for `code` into tokens, each scoped by the token
 * that directly holds it, as oito2_ui scopes them: text in an unlisted scope keeps the
 * foreground even inside a colored token. When the text of the HTML doesn't give back
 * `code`, the code comes back as one plain run.
 */
function tokensOfHtml(code: string, language: string, html: string): HighlightTokens {
	const ends: number[] = [];
	const scopes: number[] = [];
	const scopeNames: string[] = [];
	const indexOf = new Map<string, number>();
	const open: (string | null)[] = [];
	const tag = /<span class="([^"]*)">|<\/span>/g;
	let offset = 0;
	let position = 0;
	const add = (escaped: string) => {
		if (escaped === '') return;
		offset += unescape(escaped).length;
		const name = open.at(-1) ?? null;
		let scope = -1;
		if (name !== null) {
			scope = indexOf.get(name) ?? scopeNames.length;
			if (scope === scopeNames.length) {
				indexOf.set(name, scope);
				scopeNames.push(name);
			}
		}
		if (scopes.length > 0 && scopes[scopes.length - 1] === scope)
			ends[ends.length - 1] = offset;
		else {
			ends.push(offset);
			scopes.push(scope);
		}
	};
	for (let match = tag.exec(html); match; match = tag.exec(html)) {
		add(html.slice(position, match.index));
		if (match[1] === undefined) open.pop();
		else open.push(scopeOfClasses(match[1]));
		position = tag.lastIndex;
	}
	add(html.slice(position));
	if (offset !== code.length) {
		const plain = code === '' ? [] : [code.length];
		return {
			code,
			language,
			ends: Int32Array.from(plain),
			scopes: Int32Array.from(plain.map(() => -1)),
			scopeNames: []
		};
	}
	return {
		code,
		language,
		ends: Int32Array.from(ends),
		scopes: Int32Array.from(scopes),
		scopeNames
	};
}

/** Returns the run of `text` in `scope`, colored by the role of the scope. */
function runOf(text: string, scope: string | null): SyntaxRun {
	return {
		text,
		scope,
		role: roleOfScope(scope),
		italic: scope === 'comment' || scope === 'quote' || scope === 'emphasis',
		bold: scope === 'strong'
	};
}

/**
 * Returns the code of `tokens` split into runs colored with the palette roles, as
 * `Highlighter.highlight` colors it.
 */
export function highlightedCodeOf(tokens: HighlightTokens): HighlightedCode {
	const runs: SyntaxRun[] = [];
	let start = 0;
	for (let index = 0; index < tokens.ends.length; index++) {
		const end = tokens.ends[index] as number;
		const scope = tokens.scopes[index] as number;
		runs.push(
			runOf(
				tokens.code.slice(start, end),
				scope < 0 ? null : (tokens.scopeNames[scope] ?? null)
			)
		);
		start = end;
	}
	return { language: tokens.language, runs };
}

/** Returns `code` as one plain run, or no run when it is empty. */
function plainCode(code: string): HighlightedCode {
	return { language: null, runs: code === '' ? [] : [runOf(code, null)] };
}

/**
 * Splits source code into runs colored with the roles of a syntax palette, through
 * highlight.js grammars. Tokenizing runs synchronously in JavaScript, with no native code.
 *
 * ```ts
 * const { runs } = Highlighter.instance.highlight('let x = 1', { language: 'ts' });
 * ```
 */
export class Highlighter {
	/** A shared highlighter with the default languages. */
	static readonly instance = new Highlighter();

	/** The names of the registered languages. */
	readonly languages: ReadonlySet<string>;

	readonly #hljs: HLJSApi;
	readonly #names = new Map<Language, string>();

	/** Creates a highlighter that knows `languages`, by default `defaultLanguages`. */
	constructor(languages: Readonly<Record<string, LanguageFn>> = defaultLanguages) {
		this.#hljs = hljs.newInstance();
		this.#hljs.configure({ classPrefix: 'hljs-' });
		for (const [name, grammar] of Object.entries(languages))
			this.#hljs.registerLanguage(name, grammar);
		for (const name of Object.keys(languages)) {
			const language = this.#hljs.getLanguage(name);
			if (language && !this.#names.has(language)) this.#names.set(language, name);
		}
		this.languages = new Set(Object.keys(languages));
	}

	/** Whether `language` is registered, by name or by one of its aliases (such as `js` or `yml`), in any letter case. */
	supports(language: string): boolean {
		return this.#hljs.getLanguage(language.toLowerCase()) !== undefined;
	}

	/** Returns the registered name of the language `alias` points to, such as `typescript` for `ts`. */
	#nameOf(alias: string): string {
		const language = this.#hljs.getLanguage(alias);
		return (language && this.#names.get(language)) ?? alias;
	}

	/** Returns the grammar registered for `language`, a name or alias in any letter case, or `undefined` when none is. */
	modeOf(language: string): Language | undefined {
		return this.#hljs.getLanguage(language.toLowerCase());
	}

	/**
	 * Returns `code` split into tokens without colors, for `highlightedCodeOf` to color, or
	 * `null` when `language` isn't registered, or is missing and `autoDetect` is off (or
	 * guesses none).
	 */
	tokenize(code: string, options: HighlightOptions = {}): HighlightTokens | null {
		const { language, autoDetect = false } = options;
		if (language != null && this.supports(language)) {
			const name = language.toLowerCase();
			const result = this.#hljs.highlight(code, { language: name, ignoreIllegals: true });
			return tokensOfHtml(code, this.#nameOf(name), result.value);
		}
		if (language == null && autoDetect) {
			const result = this.#hljs.highlightAuto(code);
			if (result.language)
				return tokensOfHtml(code, this.#nameOf(result.language), result.value);
		}
		return null;
	}

	/**
	 * Returns `code` split into runs. When `language` isn't registered, or is missing and
	 * `autoDetect` is off, the code comes back as one plain run.
	 */
	highlight(code: string, options: HighlightOptions = {}): HighlightedCode {
		const tokens = this.tokenize(code, options);
		return tokens === null ? plainCode(code) : highlightedCodeOf(tokens);
	}
}
