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

/** Returns the index in a schedule of `day` (Monday 0) at `slot`, with `slotsPerDay` slots a day. */
export function scheduleIndexOf(day: number, slot: number, slotsPerDay = 24): number {
	return day * slotsPerDay + slot;
}

/**
 * Returns the day, Monday 0, shown on `row` of a weekly grid whose first row is
 * `firstDayOfWeek`, counted from Sunday 0.
 */
export function scheduleDayOfRow(row: number, firstDayOfWeek: number): number {
	return (firstDayOfWeek + row + 6) % 7;
}
