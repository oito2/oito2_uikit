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

import { commonPasswords, commonWords } from './password-strength-data.js';

/**
 * Every suggestion that makes a password stronger, in the order
 * `estimatePasswordStrength` reports them:
 *
 * - `avoidCommon`: the password is one of the most common passwords or contains one.
 * - `avoidPersonalInfo`: the password contains the user's name, email or another given input.
 * - `avoidWords`: the password is a common English or Portuguese word or contains one.
 * - `avoidDates`: the password contains a year or a date.
 * - `avoidSequences`: the password contains a run such as "abcd", "4321" or "qwerty".
 * - `avoidRepeats`: the password repeats a character or a group, such as "aaaa" or "abab".
 * - `addLength`: the password is short.
 * - `mixCharacters`: the password uses only one or two kinds of characters.
 */
export const passwordHints = [
	'avoidCommon',
	'avoidPersonalInfo',
	'avoidWords',
	'avoidDates',
	'avoidSequences',
	'avoidRepeats',
	'addLength',
	'mixCharacters'
] as const;

/** A suggestion that makes a password stronger. */
export type PasswordHint = (typeof passwordHints)[number];

/** The rating of a password: 0 very weak, 1 weak, 2 fair, 3 good and 4 strong. */
export type PasswordLevel = 0 | 1 | 2 | 3 | 4;

/**
 * How hard a password is to guess: a `level` from 0 (very weak) to 4
 * (strong) and the `hints` that would make it stronger, most useful first;
 * `hints` is empty for a strong password.
 */
export interface PasswordStrength {
	readonly level: PasswordLevel;
	readonly hints: readonly PasswordHint[];
}

/** The options of `estimatePasswordStrength`. */
export interface PasswordStrengthOptions {
	/** Words an attacker may know, such as the user's name or email. */
	readonly userInputs?: readonly string[];
}

/** A part of a password that an attacker tries early, from `start` to `end` in characters. */
interface Match {
	readonly start: number;
	readonly end: number;
	readonly bits: number;
	readonly hint: PasswordHint;
}

/**
 * Look-alike digits and symbols and the letters they stand for; "1" reads
 * as "i" here and as "l" in a second reading.
 */
const leet: Readonly<Record<string, string>> = {
	'0': 'o',
	'1': 'i',
	'3': 'e',
	'4': 'a',
	'5': 's',
	'7': 't',
	'8': 'b',
	'@': 'a',
	$: 's',
	'!': 'i',
	'|': 'l'
};

/** Accented lowercase letters and the plain letters they fold to. */
const accents: Readonly<Record<string, string>> = {
	á: 'a',
	à: 'a',
	â: 'a',
	ã: 'a',
	ä: 'a',
	é: 'e',
	è: 'e',
	ê: 'e',
	ë: 'e',
	í: 'i',
	ì: 'i',
	î: 'i',
	ï: 'i',
	ó: 'o',
	ò: 'o',
	ô: 'o',
	õ: 'o',
	ö: 'o',
	ú: 'u',
	ù: 'u',
	û: 'u',
	ü: 'u',
	ç: 'c',
	ñ: 'n'
};

/** The most digits and symbols a common password or word may have before and after it. */
const maxAffix = 6;

/** The longest part of a password looked up in the word lists. */
const maxWordLength = 24;

/** The keyboard rows a password run may follow, in both directions. */
const keyboardRows = [
	'qwertyuiop',
	'asdfghjkl',
	'zxcvbnm',
	'1234567890',
	'qazwsxedcrfvtgbyhnujmikolp'
];

/** Matches a date: day, month and year, year first, or eight digits, not next to another digit. */
const datePattern =
	/(?<!\d)(?:\d{1,2}[-/.]\d{1,2}[-/.](?:\d{4}|\d{2})|(?:19|20)\d{2}[-/.]\d{1,2}[-/.]\d{1,2}|(?:19|20)\d{2}[01]\d[0-3]\d|[0-3]\d[01]\d(?:19|20)\d{2})(?!\d)/g;

/** Matches a year from 1900 to 2099, not next to another digit. */
const yearPattern = /(?<!\d)(?:19|20)\d{2}(?!\d)/g;

/** Splits user inputs into words at every character that is not a letter or a digit. */
const separatorPattern = /[^\p{L}\p{N}]+/u;

/** Returns the base-2 logarithm of `value`. */
function log2(value: number): number {
	return Math.log(value) / Math.LN2;
}

/** Returns whether `a` and `b` hold the same strings in the same order. */
function sameList(a: readonly string[], b: readonly string[]): boolean {
	return a.length === b.length && a.every((value, i) => value === b[i]);
}

/**
 * Rates `password` on the device with a heuristic and returns its level
 * from 0 to 4 and the hints that would make it stronger.
 *
 * The rating adds up the bits an attacker would need for each part of the
 * password: characters drawn from the kinds the password uses (lowercase,
 * uppercase, digits, symbols and others) cost the most, while parts an
 * attacker tries first cost little: a very common password, a common
 * English or Portuguese word, a word of `userInputs` such as the user's
 * name or the parts of an email, a year or a date, an alphabetical,
 * numeric or keyboard run, and repeated characters or groups. Words are
 * also found with accents removed and with look-alike digits and symbols
 * read as letters, whatever their case.
 *
 * A common password with at most six digits or symbols before or after it
 * is level 0, and a common word with such affixes is at most level 1. A
 * password with a year or a date not next to another digit is at most
 * level 2. Below 8 characters the level is at most 1.
 *
 * Each character counts once, also one outside the Basic Multilingual
 * Plane, such as an emoji. Returns level 0 without hints for an empty
 * password.
 */
export function estimatePasswordStrength(
	password: string,
	options: PasswordStrengthOptions = {}
): PasswordStrength {
	if (password.length === 0) return { level: 0, hints: [] };
	const userInputs = options.userInputs ?? [];
	const chars = Array.from(password);
	const lower = chars.map((c) => c.toLowerCase());
	const all = readings(lower);
	const hints = new Set<PasswordHint>();

	const core = coreKind(all);
	// One UTF-16 code unit for each character, so the indexes of the regular
	// expressions and of `plain` match the indexes of `chars`.
	const plain = lower.map((c) => (c.length === 1 ? c : '�')).join('');
	const perChar = log2(alphabetSize(chars));
	const matches: Match[] = [
		...words(chars, all, userInputs),
		...dates(plain),
		...runs(lower),
		...keyboardRuns(plain),
		...repeats(lower, perChar)
	];

	// Takes the longest matches first, without overlaps.
	sortList(matches, (a, b) => b.end - b.start - (a.end - a.start));
	const covered = new Array<boolean>(chars.length).fill(false);
	let bits = 0;
	for (const match of matches) {
		let overlaps = false;
		for (let i = match.start; i < match.end; i++) {
			if (covered[i]) {
				overlaps = true;
				break;
			}
		}
		if (overlaps) continue;
		for (let i = match.start; i < match.end; i++) covered[i] = true;
		bits += match.bits;
		hints.add(match.hint);
	}
	bits += covered.filter((c) => !c).length * perChar;

	if (core === 'avoidCommon') {
		hints.add('avoidCommon');
		if (chars.length < 12) hints.add('addLength');
		return { level: 0, hints: ordered(hints) };
	}

	let level: PasswordLevel = bits < 28 ? 0 : bits < 36 ? 1 : bits < 50 ? 2 : bits < 64 ? 3 : 4;
	if (chars.length < 8) level = Math.min(level, 1) as PasswordLevel;
	if (hints.has('avoidDates')) level = Math.min(level, 2) as PasswordLevel;
	if (core === 'avoidWords') {
		level = Math.min(level, 1) as PasswordLevel;
		hints.add('avoidWords');
	}
	if (level === 4) return { level: 4, hints: [] };
	if (chars.length < 12) hints.add('addLength');
	if (kinds(chars) < 3) hints.add('mixCharacters');
	return { level, hints: ordered(hints) };
}

/** Returns the hints of `hints` in the order of `passwordHints`. */
function ordered(hints: ReadonlySet<PasswordHint>): PasswordHint[] {
	return passwordHints.filter((hint) => hints.has(hint));
}

/**
 * Returns the ways to read the lowercase characters of `lower`: with
 * accents folded, then also with look-alike digits and symbols read as
 * letters, once with "1" as "i" and once as "l". Every reading has one
 * entry for each character of `lower`.
 */
function readings(lower: readonly string[]): string[][] {
	const folded = lower.map((c) => accents[c] ?? c);
	const asI = folded.map((c) => leet[c] ?? c);
	const asL = folded.map((c) => (c === '1' ? 'l' : (leet[c] ?? c)));
	const result = [folded];
	if (!sameList(asI, folded)) result.push(asI);
	if (!sameList(asL, asI)) result.push(asL);
	return result;
}

/** Returns whether the first code unit of `c` is a letter from "a" to "z". */
function isLetter(c: string): boolean {
	const code = c.charCodeAt(0);
	return code >= 0x61 && code <= 0x7a;
}

/** Returns the index of the last entry of `list` that is a letter, or -1. */
function lastLetterIndex(list: readonly string[]): number {
	for (let i = list.length - 1; i >= 0; i--) {
		if (isLetter(list[i] as string)) return i;
	}
	return -1;
}

/**
 * Returns `avoidCommon` when one of `all` is a common password, and
 * `avoidWords` when one is a common word, either alone or between at most
 * `maxAffix` digits and symbols; otherwise returns null.
 *
 * The affixes are cut where the first and last letters of each reading
 * are, so "P@ssw0rd!" and "4dmin" read as "password" and "admin".
 */
function coreKind(all: readonly string[][]): PasswordHint | null {
	const length = (all[0] as string[]).length;
	const starts = new Set<number>([0]);
	const ends = new Set<number>([length]);
	for (const reading of all) {
		const first = reading.findIndex(isLetter);
		if (first < 0) continue;
		starts.add(first);
		ends.add(lastLetterIndex(reading) + 1);
	}
	let kind: PasswordHint | null = null;
	for (const start of starts) {
		for (const end of ends) {
			if (end - start < 3 || start + length - end > maxAffix) continue;
			for (const reading of all) {
				const core = reading.slice(start, end).join('');
				if (commonPasswords.has(core)) return 'avoidCommon';
				if (end - start >= 4 && commonWords.has(core)) kind = 'avoidWords';
			}
		}
	}
	return kind;
}

/**
 * Returns the kind of `c` from its first code unit: 0 lowercase, 1
 * uppercase, 2 digit, 3 ASCII symbol or space, 4 any other character.
 */
function kindOf(c: string): number {
	const code = c.charCodeAt(0);
	if (code >= 0x61 && code <= 0x7a) return 0;
	if (code >= 0x41 && code <= 0x5a) return 1;
	if (code >= 0x30 && code <= 0x39) return 2;
	if (code >= 0x20 && code < 0x7f) return 3;
	return 4;
}

/** Returns how many kinds of characters `chars` holds. */
function kinds(chars: readonly string[]): number {
	return new Set(chars.map(kindOf)).size;
}

/** Returns the number of characters an attacker would try for each position of `chars`. */
function alphabetSize(chars: readonly string[]): number {
	const sizes = [26, 26, 10, 33, 100];
	let sum = 0;
	for (const kind of new Set(chars.map(kindOf))) sum += sizes[kind] as number;
	return sum;
}

/**
 * Finds the parts of `all` that are words an attacker tries early: the
 * words of `userInputs`, split at every character that is not a letter or
 * a digit and three characters or longer, the common passwords and the
 * common words, both four characters or longer.
 *
 * A match costs a bit more when its `chars` use uppercase letters, and a
 * bit more when it was found only with look-alike characters read as
 * letters.
 */
function words(
	chars: readonly string[],
	all: readonly string[][],
	userInputs: readonly string[]
): Match[] {
	const user = new Set<string>();
	for (const input of userInputs) {
		for (const word of input.toLowerCase().split(separatorPattern)) {
			if (Array.from(word).length >= 3) user.add(word);
		}
	}
	const matches: Match[] = [];
	all.forEach((reading, r) => {
		for (let start = 0; start < reading.length; start++) {
			const last = Math.min(reading.length, start + maxWordLength);
			for (let end = start + 3; end <= last; end++) {
				const part = reading.slice(start, end).join('');
				let found: [number, PasswordHint] | null = null;
				if (user.has(part)) found = [4, 'avoidPersonalInfo'];
				else if (end - start < 4) found = null;
				else if (commonPasswords.has(part)) found = [8, 'avoidCommon'];
				else if (commonWords.has(part)) found = [11, 'avoidWords'];
				if (found === null) continue;
				const upper = chars.slice(start, end).some((c) => c !== c.toLowerCase()) ? 1 : 0;
				const leetCost = r > 0 ? 1 : 0;
				matches.push({ start, end, bits: found[0] + upper + leetCost, hint: found[1] });
			}
		}
	});
	return matches;
}

/**
 * Finds dates, such as "14/03/1990", "1990-03-14", "14031990" or
 * "19900314", and years from 1900 to 2099 inside `plain`, anywhere but
 * next to another digit. `plain` has one code unit for each character.
 */
function dates(plain: string): Match[] {
	const matches: Match[] = [];
	for (const m of plain.matchAll(datePattern)) {
		matches.push({ start: m.index, end: m.index + m[0].length, bits: 15, hint: 'avoidDates' });
	}
	for (const m of plain.matchAll(yearPattern)) {
		matches.push({ start: m.index, end: m.index + m[0].length, bits: 7, hint: 'avoidDates' });
	}
	return matches;
}

/**
 * Finds runs of three or more characters whose first code units rise or
 * fall by one at each step, such as "abcd" or "4321".
 */
function runs(lower: readonly string[]): Match[] {
	const code = (i: number) => (lower[i] as string).charCodeAt(0);
	const matches: Match[] = [];
	let start = 0;
	while (start < lower.length - 2) {
		const step = code(start + 1) - code(start);
		let end = start + 1;
		if (step === 1 || step === -1) {
			while (end < lower.length && code(end) - code(end - 1) === step) end++;
		}
		if (end - start >= 3) {
			matches.push({ start, end, bits: 5 + log2(end - start), hint: 'avoidSequences' });
			start = end;
		} else {
			start++;
		}
	}
	return matches;
}

/**
 * Finds runs of three or more neighboring keys of a keyboard row, in
 * either direction, inside `plain`, which has one code unit for each
 * character.
 */
function keyboardRuns(plain: string): Match[] {
	const matches: Match[] = [];
	for (const row of keyboardRows) {
		for (const line of [row, row.split('').reverse().join('')]) {
			let i = 0;
			while (i < plain.length - 2) {
				let length = 0;
				const at = line.indexOf(plain[i] as string);
				if (at >= 0) {
					while (
						i + length < plain.length &&
						at + length < line.length &&
						plain[i + length] === line[at + length]
					) {
						length++;
					}
				}
				if (length >= 3) {
					matches.push({
						start: i,
						end: i + length,
						bits: 6 + log2(length),
						hint: 'avoidSequences'
					});
					i += length;
				} else {
					i++;
				}
			}
		}
	}
	return matches;
}

/**
 * Finds a character repeated three or more times in a row, and a group of
 * characters repeated right after itself, such as "abcabc"; each
 * repetition costs little more than the first copy at `perChar` bits a
 * character.
 */
function repeats(lower: readonly string[], perChar: number): Match[] {
	const matches: Match[] = [];
	let i = 0;
	while (i < lower.length) {
		let end = i + 1;
		while (end < lower.length && lower[end] === lower[i]) end++;
		if (end - i >= 3) {
			matches.push({ start: i, end, bits: perChar + log2(end - i), hint: 'avoidRepeats' });
		}
		i = end;
	}
	for (let size = 2; size <= Math.floor(lower.length / 2); size++) {
		for (let start = 0; start + size * 2 <= lower.length; start++) {
			const unit = lower.slice(start, start + size);
			let end = start + size;
			while (end + size <= lower.length && sameList(lower.slice(end, end + size), unit)) {
				end += size;
			}
			if (end - start >= size * 2) {
				matches.push({
					start,
					end,
					bits: size * perChar + log2(Math.floor((end - start) / size)),
					hint: 'avoidRepeats'
				});
			}
		}
	}
	return matches;
}

/** The longest range `sortList` sorts by insertion. */
const insertionSortThreshold = 32;

/**
 * Sorts `list` in place by `compare`: by insertion for short ranges and by
 * a dual-pivot quicksort for longer ones. Matches of equal length keep the
 * order this algorithm gives them, which decides which of them is taken.
 */
function sortList<T>(list: T[], compare: (a: T, b: T) => number): void {
	sortRange(list, 0, list.length - 1, compare);
}

/** Sorts the entries of `list` from `left` to `right`, both included. */
function sortRange<T>(
	list: T[],
	left: number,
	right: number,
	compare: (a: T, b: T) => number
): void {
	if (right - left <= insertionSortThreshold) insertionSort(list, left, right, compare);
	else dualPivotQuicksort(list, left, right, compare);
}

/** Sorts the entries of `list` from `left` to `right` by insertion. */
function insertionSort<T>(
	list: T[],
	left: number,
	right: number,
	compare: (a: T, b: T) => number
): void {
	for (let i = left + 1; i <= right; i++) {
		const el = list[i] as T;
		let j = i;
		while (j > left && compare(list[j - 1] as T, el) > 0) {
			list[j] = list[j - 1] as T;
			j--;
		}
		list[j] = el;
	}
}

/**
 * Sorts the entries of `list` from `left` to `right` with a dual-pivot
 * quicksort, taking the pivots from five sampled entries.
 */
function dualPivotQuicksort<T>(
	a: T[],
	left: number,
	right: number,
	compare: (a: T, b: T) => number
): void {
	const at = (i: number) => a[i] as T;
	const sixth = Math.floor((right - left + 1) / 6);
	const index1 = left + sixth;
	const index5 = right - sixth;
	const index3 = Math.floor((left + right) / 2);
	const index2 = index3 - sixth;
	const index4 = index3 + sixth;

	let el1 = at(index1);
	let el2 = at(index2);
	let el3 = at(index3);
	let el4 = at(index4);
	let el5 = at(index5);

	// Sorts the five sampled entries with a sorting network.
	if (compare(el1, el2) > 0) [el1, el2] = [el2, el1];
	if (compare(el4, el5) > 0) [el4, el5] = [el5, el4];
	if (compare(el1, el3) > 0) [el1, el3] = [el3, el1];
	if (compare(el2, el3) > 0) [el2, el3] = [el3, el2];
	if (compare(el1, el4) > 0) [el1, el4] = [el4, el1];
	if (compare(el3, el4) > 0) [el3, el4] = [el4, el3];
	if (compare(el2, el5) > 0) [el2, el5] = [el5, el2];
	if (compare(el2, el3) > 0) [el2, el3] = [el3, el2];
	if (compare(el4, el5) > 0) [el4, el5] = [el5, el4];

	const pivot1 = el2;
	const pivot2 = el4;

	a[index1] = el1;
	a[index3] = el3;
	a[index5] = el5;
	a[index2] = at(left);
	a[index4] = at(right);

	let less = left + 1;
	let great = right - 1;

	const pivotsAreEqual = compare(pivot1, pivot2) === 0;
	if (pivotsAreEqual) {
		const pivot = pivot1;
		for (let k = less; k <= great; k++) {
			const ak = at(k);
			let comp = compare(ak, pivot);
			if (comp === 0) continue;
			if (comp < 0) {
				if (k !== less) {
					a[k] = at(less);
					a[less] = ak;
				}
				less++;
			} else {
				for (;;) {
					comp = compare(at(great), pivot);
					if (comp > 0) {
						great--;
						continue;
					} else if (comp < 0) {
						a[k] = at(less);
						a[less++] = at(great);
						a[great--] = ak;
						break;
					} else {
						a[k] = at(great);
						a[great--] = ak;
						break;
					}
				}
			}
		}
	} else {
		for (let k = less; k <= great; k++) {
			const ak = at(k);
			if (compare(ak, pivot1) < 0) {
				if (k !== less) {
					a[k] = at(less);
					a[less] = ak;
				}
				less++;
			} else if (compare(ak, pivot2) > 0) {
				for (;;) {
					if (compare(at(great), pivot2) > 0) {
						great--;
						if (great < k) break;
						continue;
					}
					if (compare(at(great), pivot1) < 0) {
						a[k] = at(less);
						a[less++] = at(great);
						a[great--] = ak;
					} else {
						a[k] = at(great);
						a[great--] = ak;
					}
					break;
				}
			}
		}
	}

	// Moves the pivots into their final positions.
	a[left] = at(less - 1);
	a[less - 1] = pivot1;
	a[right] = at(great + 1);
	a[great + 1] = pivot2;

	sortRange(a, left, less - 2, compare);
	sortRange(a, great + 2, right, compare);

	if (pivotsAreEqual) return;

	if (less < index1 && great > index5) {
		while (compare(at(less), pivot1) === 0) less++;
		while (compare(at(great), pivot2) === 0) great--;

		for (let k = less; k <= great; k++) {
			const ak = at(k);
			if (compare(ak, pivot1) === 0) {
				if (k !== less) {
					a[k] = at(less);
					a[less] = ak;
				}
				less++;
			} else if (compare(ak, pivot2) === 0) {
				for (;;) {
					if (compare(at(great), pivot2) === 0) {
						great--;
						if (great < k) break;
						continue;
					}
					if (compare(at(great), pivot1) < 0) {
						a[k] = at(less);
						a[less++] = at(great);
						a[great--] = ak;
					} else {
						a[k] = at(great);
						a[great--] = ak;
					}
					break;
				}
			}
		}
	}
	sortRange(a, less, great, compare);
}
