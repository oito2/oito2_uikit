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

/** Returns the used fraction of `total`, 0 when `total` isn't positive; above 1 when over quota. */
export function usageFraction(value: number, total: number): number {
	return total <= 0 ? 0 : value / total;
}

/**
 * Returns the tone of a used `fraction`: `danger` from `dangerAt` or over quota,
 * `warning` from `warningAt`, and `null` below.
 */
export function usageTone(
	fraction: number,
	options: { warningAt?: number; dangerAt?: number } = {}
): 'warning' | 'danger' | null {
	const { warningAt = 0.7, dangerAt = 0.9 } = options;
	if (fraction > 1 || fraction >= dangerAt) return 'danger';
	if (fraction >= warningAt) return 'warning';
	return null;
}
