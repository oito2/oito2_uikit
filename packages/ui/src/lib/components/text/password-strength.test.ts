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
import parity from '../../../fixtures/parity/password_strength.json';
import { estimatePasswordStrength, passwordHints } from './password-strength.js';

describe('estimatePasswordStrength', () => {
	it('lists the hints in the fixture order', () => {
		expect([...passwordHints]).toEqual(parity.hints);
	});

	for (const sample of parity.samples) {
		const label = sample.userInputs.length > 0 ? ' with user inputs' : '';
		it(`rates ${JSON.stringify(sample.password)}${label}`, () => {
			const strength = estimatePasswordStrength(sample.password, {
				userInputs: sample.userInputs
			});
			expect({ level: strength.level, hints: strength.hints }).toEqual({
				level: sample.level,
				hints: sample.hints
			});
		});
	}

	it('rates an empty password as level 0 without hints', () => {
		expect(estimatePasswordStrength('')).toEqual({ level: 0, hints: [] });
	});
});
