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
import parity from '../../../fixtures/parity/l10n.json';
import { en } from '../../l10n/en.js';
import { ptBR } from '../../l10n/pt-br.js';
import { firstDayOfWeek, formatMonthYear, weekdayNames } from '../calendar/calendar-math.js';
import {
	formatCompactDate,
	formatTime,
	parseCompactDate,
	parseDate,
	parseTime,
	uses12HourClock
} from './date-time.js';

/** Reads a `yyyy-mm-dd` fixture date as the local date at midnight, years below 100 included. */
function localDate(iso: string): Date {
	const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
	const date = new Date(2000, 0, 1);
	date.setFullYear(year, month - 1, day);
	return date;
}

/** Writes `date` as the fixtures do, `yyyy-mm-dd` with a four-digit year. */
function isoDate(date: Date | null): string | null {
	if (!date) return null;
	const pad = (value: number, length: number) => String(value).padStart(length, '0');
	return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

describe('parseCompactDate', () => {
	it('reads the non-Latin digits and direction marks the locale writes', () => {
		const date = new Date(2026, 1, 3);
		for (const locale of ['ar-EG', 'bn', 'en-u-nu-thai', 'fa-u-ca-gregory']) {
			expect(parseCompactDate(formatCompactDate(date, locale), locale)).toEqual(date);
		}
	});

	it('also reads Latin digits in a locale with other digits', () => {
		expect(parseCompactDate('3/2/2026', 'ar-EG')).toEqual(new Date(2026, 1, 3));
	});
});

describe.each([
	['en', en],
	['pt-BR', ptBR]
] as const)('%s dates match oito2_ui', (locale, strings) => {
	const expected = parity[locale].dates;

	it('starts the week on the same day, with the same narrow weekday names', () => {
		expect(firstDayOfWeek(locale)).toBe(expected.firstDayOfWeekIndex);
		expect(weekdayNames(locale, 0, 'narrow')).toEqual(expected.narrowWeekdays);
	});

	it('titles each month the same way', () => {
		for (const { date, result } of expected.monthYear) {
			expect(formatMonthYear(localDate(date), locale), date).toBe(result);
		}
	});

	it('writes compact dates the same way', () => {
		for (const { date, result } of expected.compactDate) {
			expect(formatCompactDate(localDate(date), locale), date).toBe(result);
		}
	});

	it('parses compact dates the same way, the year as written', () => {
		for (const { text, result } of expected.parseCompactDate) {
			expect(isoDate(parseCompactDate(text, locale)), JSON.stringify(text)).toBe(result);
		}
	});

	it('parses entered dates the same way, expanding years of one or two digits', () => {
		const reference = localDate(expected.parseDateReference);
		for (const { text, result } of expected.parseDate) {
			expect(isoDate(parseDate(text, locale, reference)), JSON.stringify(text)).toBe(result);
		}
	});

	it('writes times of day the same way', () => {
		for (const { hour, minute, h12, h24 } of expected.timeOfDay) {
			const time = { hour, minute };
			const options = { am: strings.am, pm: strings.pm };
			expect(formatTime(time, { ...options, use24Hour: !uses12HourClock(locale) })).toBe(h12);
			expect(formatTime(time, { ...options, use24Hour: true })).toBe(h24);
		}
	});

	it('parses entered times the same way', () => {
		for (const { text, result } of expected.parseTime) {
			const time = parseTime(text, strings.am, strings.pm);
			expect(time && [time.hour, time.minute], JSON.stringify(text)).toEqual(result);
		}
	});
});
