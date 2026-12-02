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

import { describe, expect, it } from 'vitest';
import fixture from '../fixtures/parity/gitignore.json' with { type: 'json' };
import { GitignoreMatcher, trimGitignoreTrailingSpaces } from './gitignore-matcher.js';

/** The name of the rule set whose patterns would backtrack exponentially. */
const pathologicalName = 'pathological patterns take linear time';

describe('trimGitignoreTrailingSpaces', () => {
	it.each(fixture.trimTrailingSpaces)('trims $line', ({ line, result }) => {
		expect(trimGitignoreTrailingSpaces(line)).toBe(result);
	});
});

describe('GitignoreMatcher', () => {
	describe.each(fixture.ruleSets)('$name', (set) => {
		const matcher = GitignoreMatcher.parse(set.text, { ignoreCase: set.ignoreCase });

		it('parses the rules', () => {
			expect(
				matcher.rules.map((rule) => ({
					line: rule.line,
					pattern: rule.pattern,
					negated: rule.negated,
					directoryOnly: rule.directoryOnly,
					anchored: rule.anchored,
					isValid: rule.isValid
				}))
			).toEqual(set.rules);
		});

		it.each(set.paths)('decides $path (directory: $isDirectory)', (query) => {
			const options = { isDirectory: query.isDirectory };
			const match = matcher.match(query.path, options);
			expect(
				match === null
					? null
					: {
							line: match.rule.line,
							pattern: match.rule.pattern,
							negated: match.rule.negated,
							path: match.path
						}
			).toEqual(query.match);
			expect(matcher.isIgnored(query.path, options)).toBe(query.isIgnored);
		});
	});

	it('decides the pathological paths in well under 200 ms', () => {
		const set = fixture.ruleSets.find((candidate) => candidate.name === pathologicalName);
		expect(set).toBeDefined();
		const matcher = GitignoreMatcher.parse(set!.text, { ignoreCase: set!.ignoreCase });
		const started = performance.now();
		for (const query of set!.paths) {
			matcher.isIgnored(query.path, { isDirectory: query.isDirectory });
		}
		expect(performance.now() - started).toBeLessThan(200);
	});

	it('treats a newline in the path as an ordinary character', () => {
		const matcher = GitignoreMatcher.parse('a*b\n');
		expect(matcher.isIgnored('a\nb')).toBe(true);
		expect(matcher.isIgnored('a\nc')).toBe(false);
	});
});
