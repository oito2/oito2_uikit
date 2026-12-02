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

/** Options of a path asked about. */
export interface GitignorePathOptions {
	/** Whether the path is a directory. */
	isDirectory?: boolean;
}

/** Options of {@link GitignoreMatcher.parse}. */
export interface GitignoreParseOptions {
	/** Whether letters match in any case. */
	ignoreCase?: boolean;
}

/**
 * Returns `line` without its trailing spaces, keeping a space escaped with a
 * backslash and dropping a trailing carriage return.
 */
export function trimGitignoreTrailingSpaces(line: string): string {
	const text = line.endsWith('\r') ? line.slice(0, -1) : line;
	let end = text.length;
	while (end > 0 && text[end - 1] === ' ') {
		let slashes = 0;
		while (end - 2 - slashes >= 0 && text[end - 2 - slashes] === '\\') {
			slashes++;
		}
		// An odd number of backslashes escapes the space.
		if (slashes % 2 === 1) break;
		end--;
	}
	return text.slice(0, end);
}

/** Token kind: one character that passes the token's test. */
const ONE = 0;
/** Token kind: `*`, any run of characters without `/`. */
const STAR = 1;
// Token kind: a leading double asterisk and slash, zero or more whole
// directories, each ending with `/`.
const DIRECTORIES = 2;
/** Token kind: a trailing `**`, everything that is left. */
const REST = 3;

/** One step of a compiled gitignore pattern. */
type Token =
	| { readonly kind: typeof ONE; readonly test: (unit: number) => boolean }
	| { readonly kind: typeof STAR | typeof DIRECTORIES | typeof REST };

const starToken: Token = { kind: STAR };
const directoriesToken: Token = { kind: DIRECTORIES };
const restToken: Token = { kind: REST };

/** The UTF-16 code unit of `/`. */
const SLASH = 0x2f;

/**
 * One rule of a gitignore file, as parsed by {@link GitignoreMatcher.parse}.
 */
export class GitignoreRule {
	/** The line of the rule in the gitignore text, counted from 1. */
	readonly line: number;

	/**
	 * The rule as written, without its unescaped trailing spaces, such as
	 * `!release.log` or `/build/`.
	 */
	readonly pattern: string;

	/** Whether the rule starts with `!` and re-includes what it matches. */
	readonly negated: boolean;

	/** Whether the rule ends with `/` and matches only directories. */
	readonly directoryOnly: boolean;

	/**
	 * Whether the rule has a `/` at its start or in its middle and matches
	 * only paths relative to the gitignore file's directory; otherwise it
	 * matches a name at any depth.
	 */
	readonly anchored: boolean;

	/** The compiled pattern, or null when it is malformed. */
	readonly #tokens: readonly Token[] | null;

	private constructor(
		tokens: readonly Token[] | null,
		fields: {
			line: number;
			pattern: string;
			negated: boolean;
			directoryOnly: boolean;
			anchored: boolean;
		}
	) {
		this.#tokens = tokens;
		this.line = fields.line;
		this.pattern = fields.pattern;
		this.negated = fields.negated;
		this.directoryOnly = fields.directoryOnly;
		this.anchored = fields.anchored;
	}

	/**
	 * Returns the rule written on `line` as `raw`, or null for a blank line or
	 * a comment. With `ignoreCase`, letters match in any case.
	 */
	static parse(
		line: number,
		raw: string,
		options: GitignoreParseOptions = {}
	): GitignoreRule | null {
		const ignoreCase = options.ignoreCase ?? false;
		const written = trimGitignoreTrailingSpaces(raw);
		if (written.length === 0 || written.startsWith('#')) return null;
		let text = written;
		const negated = text.startsWith('!');
		if (negated) text = text.slice(1);
		const directoryOnly = text.endsWith('/');
		if (directoryOnly) text = text.slice(0, -1);
		const anchored = text.includes('/');
		if (text.startsWith('/')) text = text.slice(1);
		const tokens = text.length === 0 ? null : globToTokens(text, ignoreCase);
		// A rule without a slash matches a name at any depth.
		const compiled = tokens === null || anchored ? tokens : [directoriesToken, ...tokens];
		return new GitignoreRule(compiled, {
			line,
			pattern: written,
			negated,
			directoryOnly,
			anchored
		});
	}

	/**
	 * Whether the pattern is well formed; a rule with an unclosed `[`, an
	 * unknown POSIX class or a trailing lone backslash matches nothing.
	 */
	get isValid(): boolean {
		return this.#tokens !== null;
	}

	/**
	 * Returns whether the rule matches `path`, a slash-separated path relative
	 * to the gitignore file's directory, which is a directory when
	 * `isDirectory`.
	 *
	 * Only the path itself is compared: {@link GitignoreMatcher.match} also
	 * looks at the directories that hold it. The time it takes grows with the
	 * length of the pattern times the length of `path`, whatever the pattern.
	 */
	matches(path: string, options: GitignorePathOptions = {}): boolean {
		const tokens = this.#tokens;
		return (
			(!this.directoryOnly || (options.isDirectory ?? false)) &&
			tokens !== null &&
			wildmatch(tokens, path)
		);
	}
}

/** The rule that decides whether a path is ignored. */
export class GitignoreMatch {
	/** The last rule that matches {@link path}. */
	readonly rule: GitignoreRule;

	/**
	 * The path {@link rule} matches: the path asked about, or a directory that
	 * holds it and is ignored, since nothing inside an ignored directory can be
	 * re-included.
	 */
	readonly path: string;

	/** Creates a match of `rule` on `path`. */
	constructor(rule: GitignoreRule, path: string) {
		this.rule = rule;
		this.path = path;
	}

	/**
	 * Whether the path asked about is ignored: false when {@link rule} is a
	 * negated rule that re-includes it.
	 */
	get isIgnored(): boolean {
		return !this.rule.negated;
	}
}

/**
 * Tells whether paths are ignored by the rules of a gitignore file.
 *
 * {@link parse} reads the rules: blank lines and lines starting with `#` are
 * skipped; trailing spaces are dropped unless escaped with a backslash; a
 * leading `!` negates the rule, and a backslash makes `#` and `!` literal; a
 * trailing `/` matches only directories; a `/` at the start or in the middle
 * anchors the rule to the gitignore file's directory, otherwise it matches a
 * name at any depth. In a pattern, `*` matches anything but `/`, `?` one
 * character but `/`, and `[...]` one character of a class with ranges, `!`
 * or `^` negation and POSIX classes such as `[:digit:]`. A leading `**` and
 * slash matches in all directories, a trailing slash and `**` everything
 * inside, and a middle `**` between slashes zero or more directories; other runs of asterisks act as
 * `*`.
 *
 * {@link match} finds the rule that decides a path: the last matching rule
 * wins, and a file inside an ignored directory can't be re-included.
 */
export class GitignoreMatcher {
	/** The rules, in the order they were written, without blank lines and comments. */
	readonly rules: readonly GitignoreRule[];

	/** Creates a matcher with `rules`, in the order they were written. */
	constructor(rules: Iterable<GitignoreRule>) {
		this.rules = Object.freeze([...rules]);
	}

	/**
	 * Returns a matcher with the rules written in `text`, one a line, skipping
	 * a leading byte order mark. With `ignoreCase`, letters match in any case.
	 */
	static parse(text: string, options: GitignoreParseOptions = {}): GitignoreMatcher {
		const lines = text.split('\n');
		if (lines[0]!.startsWith('﻿')) lines[0] = lines[0]!.slice(1);
		const rules: GitignoreRule[] = [];
		for (let i = 0; i < lines.length; i++) {
			const rule = GitignoreRule.parse(i + 1, lines[i]!, options);
			if (rule !== null) rules.push(rule);
		}
		return new GitignoreMatcher(rules);
	}

	/**
	 * Returns the rule that decides whether `path` is ignored, or null when no
	 * rule matches it.
	 *
	 * `path` is slash-separated and relative to the gitignore file's
	 * directory; it is a directory when `isDirectory` or when it ends with
	 * `/`. The directories that hold it are checked first, from the
	 * outermost: when one is ignored, the result is its rule and its path.
	 */
	match(path: string, options: GitignorePathOptions = {}): GitignoreMatch | null {
		const directory = (options.isDirectory ?? false) || path.endsWith('/');
		const parts = path.split('/').filter((part) => part.length > 0);
		if (parts.length > 0 && parts[0] === '.') parts.shift();
		for (let depth = 1; depth <= parts.length; depth++) {
			const sub = parts.slice(0, depth).join('/');
			const last = depth === parts.length;
			const rule = this.#lastMatch(sub, !last || directory);
			if (rule === null) continue;
			if (last || !rule.negated) return new GitignoreMatch(rule, sub);
		}
		return null;
	}

	/** Returns whether `path` is ignored, as decided by {@link match}. */
	isIgnored(path: string, options: GitignorePathOptions = {}): boolean {
		return this.match(path, options)?.isIgnored ?? false;
	}

	/** Returns the last rule that matches `path` itself, or null. */
	#lastMatch(path: string, isDirectory: boolean): GitignoreRule | null {
		for (let i = this.rules.length - 1; i >= 0; i--) {
			const rule = this.rules[i]!;
			if (rule.matches(path, { isDirectory })) return rule;
		}
		return null;
	}
}

/** An inclusive range of UTF-16 code units. */
type Range = readonly [number, number];

/** Returns the inclusive range from `from` to `to`, given as characters. */
function span(from: string, to: string): Range {
	return [from.charCodeAt(0), to.charCodeAt(0)];
}

/** The POSIX character classes a bracket expression may hold, as ranges. */
const posixClasses: Readonly<Record<string, readonly Range[]>> = {
	alnum: [span('a', 'z'), span('A', 'Z'), span('0', '9')],
	alpha: [span('a', 'z'), span('A', 'Z')],
	blank: [span(' ', ' '), span('\t', '\t')],
	cntrl: [
		[0x00, 0x1f],
		[0x7f, 0x7f]
	],
	digit: [span('0', '9')],
	graph: [[0x21, 0x7e]],
	lower: [span('a', 'z')],
	print: [[0x20, 0x7e]],
	punct: [span('!', '/'), span(':', '@'), span('[', '`'), span('{', '~')],
	space: [span(' ', ' '), span('\t', '\r')],
	upper: [span('A', 'Z')],
	xdigit: [span('0', '9'), span('a', 'f'), span('A', 'F')]
};

/** Returns the single code unit `unit` maps to in lower case, or `unit`. */
function lowerUnit(unit: number): number {
	const lower = String.fromCharCode(unit).toLowerCase();
	return lower.length === 1 ? lower.charCodeAt(0) : unit;
}

/** Returns the single code unit `unit` maps to in upper case, or `unit`. */
function upperUnit(unit: number): number {
	const upper = String.fromCharCode(unit).toUpperCase();
	return upper.length === 1 ? upper.charCodeAt(0) : unit;
}

/** Returns a test of a code unit against `test`, in any case when `ignoreCase`. */
function caseTest(test: (unit: number) => boolean, ignoreCase: boolean): (unit: number) => boolean {
	if (!ignoreCase) return test;
	return (u) => test(u) || test(lowerUnit(u)) || test(upperUnit(u));
}

/** Returns a token that matches the single character `c`, in any case when `ignoreCase`. */
function literal(c: string, ignoreCase: boolean): Token {
	const unit = c.charCodeAt(0);
	return { kind: ONE, test: caseTest((u) => u === unit, ignoreCase) };
}

/**
 * Returns `glob` as tokens, or null when it has an unclosed `[`, an unknown
 * POSIX class or a trailing lone backslash. With `ignoreCase`, letters match
 * in any case.
 */
function globToTokens(glob: string, ignoreCase: boolean): Token[] | null {
	const out: Token[] = [];
	let i = 0;
	while (i < glob.length) {
		const c = glob[i]!;
		if (c === '\\') {
			if (i + 1 === glob.length) return null;
			out.push(literal(glob[i + 1]!, ignoreCase));
			i += 2;
		} else if (c === '*') {
			let end = i;
			while (end < glob.length && glob[end] === '*') end++;
			const atStart = i === 0 || glob[i - 1] === '/';
			const atEnd = end === glob.length || glob[end] === '/';
			if (end - i === 2 && atStart && atEnd) {
				if (end === glob.length) {
					// A trailing "**" matches everything inside.
					out.push(restToken);
					i = end;
				} else {
					// "**/" matches zero or more directories.
					out.push(directoriesToken);
					i = end + 1;
				}
			} else {
				out.push(starToken);
				i = end;
			}
		} else if (c === '?') {
			out.push({ kind: ONE, test: (u) => u !== SLASH });
			i++;
		} else if (c === '[') {
			const parsed = bracket(glob, i);
			if (parsed === null) return null;
			const { ranges, negated } = parsed;
			const inRanges = (u: number): boolean =>
				ranges.some(([from, to]) => u >= from && u <= to);
			const inClass = caseTest(inRanges, ignoreCase);
			out.push({
				kind: ONE,
				test: (u) => u !== SLASH && inClass(u) !== negated
			});
			i = parsed.end;
		} else {
			out.push(literal(c, ignoreCase));
			i++;
		}
	}
	return out;
}

/**
 * Returns the bracket expression of `glob` that opens at `start` as the
 * ranges of code units it lists, whether it is negated, and the index after
 * its closing `]`, or null when it is unclosed or names an unknown POSIX
 * class.
 */
function bracket(
	glob: string,
	start: number
): { ranges: readonly Range[]; negated: boolean; end: number } | null {
	let i = start + 1;
	let negated = false;
	if (i < glob.length && (glob[i] === '!' || glob[i] === '^')) {
		negated = true;
		i++;
	}
	const ranges: Range[] = [];
	let first = true;
	while (i < glob.length) {
		let c = glob[i]!;
		if (c === ']' && !first) return { ranges, negated, end: i + 1 };
		first = false;
		if (c === '[' && i + 1 < glob.length && glob[i + 1] === ':') {
			const close = glob.indexOf(':]', i + 2);
			if (close < 0) return null;
			const name = glob.slice(i + 2, close);
			const posix = Object.hasOwn(posixClasses, name) ? posixClasses[name] : undefined;
			if (posix === undefined) return null;
			ranges.push(...posix);
			i = close + 2;
			continue;
		}
		if (c === '\\') {
			if (i + 1 === glob.length) return null;
			i++;
			c = glob[i]!;
		}
		i++;
		if (i + 1 < glob.length && glob[i] === '-' && glob[i + 1] !== ']') {
			let to = glob[i + 1]!;
			i += 2;
			if (to === '\\') {
				if (i === glob.length) return null;
				to = glob[i]!;
				i++;
			}
			// A reversed range matches nothing.
			if (to.charCodeAt(0) < c.charCodeAt(0)) continue;
			ranges.push(span(c, to));
		} else {
			ranges.push(span(c, c));
		}
	}
	return null;
}

/**
 * Returns whether `tokens` match the whole of `path`.
 *
 * Every pair of a token and a position in `path` is decided at most once, so
 * the time grows with the number of tokens times the length of `path`, and
 * the recursion is at most as deep as the number of tokens.
 */
function wildmatch(tokens: readonly Token[], path: string): boolean {
	const n = path.length;
	const width = n + 1;
	// 0: not decided yet, 1: matches, 2: doesn't match.
	const memo = new Uint8Array((tokens.length + 1) * width);

	// Records `result` for token `t` at the positions from `from` to `to` that
	// `next` walks through.
	const fill = (
		t: number,
		from: number,
		to: number,
		next: (p: number) => number,
		result: boolean
	): void => {
		const value = result ? 1 : 2;
		for (let p = from; ; p = next(p)) {
			memo[t * width + p] = value;
			if (p >= to) break;
		}
	};

	const nextChar = (x: number): number => x + 1;
	const nextDirectory = (x: number): number => path.indexOf('/', x) + 1;

	// Tries the rest of the pattern from token `t` at each position `next`
	// walks through from `p`, stopping at a position already decided or where
	// `canAdvance` refuses.
	const scan = (
		t: number,
		p: number,
		next: (x: number) => number,
		canAdvance: (q: number) => boolean
	): boolean => {
		let q = p;
		let result = false;
		for (;;) {
			if (q !== p && memo[t * width + q] !== 0) {
				result = memo[t * width + q] === 1;
				break;
			}
			if (go(t + 1, q)) {
				result = true;
				break;
			}
			if (!canAdvance(q)) break;
			q = next(q);
		}
		fill(t, p, q, next, result);
		return result;
	};

	const go = (t: number, p: number): boolean => {
		const key = t * width + p;
		if (memo[key] !== 0) return memo[key] === 1;
		if (t === tokens.length) return p === n;
		const token = tokens[t]!;
		switch (token.kind) {
			case ONE: {
				const result = p < n && token.test(path.charCodeAt(p)) && go(t + 1, p + 1);
				memo[key] = result ? 1 : 2;
				return result;
			}
			case REST:
				memo[key] = 1;
				return true;
			case STAR:
				// Tries the rest after each run of characters without a slash.
				return scan(t, p, nextChar, (q) => q !== n && path.charCodeAt(q) !== SLASH);
			case DIRECTORIES:
				// Tries the rest here and after each later slash.
				return scan(t, p, nextDirectory, (q) => nextDirectory(q) !== 0);
		}
	};

	return go(0, 0);
}
