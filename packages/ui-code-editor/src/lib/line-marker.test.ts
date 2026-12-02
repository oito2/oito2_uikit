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
import {
	lineMarkerInfoType,
	lineMarkerTypes,
	markersInRange,
	type LineMarker
} from './line-marker.js';

describe('line markers', () => {
	it('take the icon and color of an info type', () => {
		expect(lineMarkerTypes.map(lineMarkerInfoType)).toEqual([
			'danger',
			'warning',
			'information'
		]);
	});

	it('keep only the markers inside the code, ordered by line, from a map or a record', () => {
		const error: LineMarker = { type: 'error', message: 'x' };
		const info: LineMarker = { type: 'info', message: 'y' };
		expect(markersInRange({ 3: info, 1: error, 9: info }, 4)).toEqual([
			[1, error],
			[3, info]
		]);
		expect(
			markersInRange(
				new Map([
					[2, info],
					[0, error],
					[1.5, error]
				]),
				4
			)
		).toEqual([[2, info]]);
	});
});
