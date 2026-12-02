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

import type { Localizations } from '../../l10n/localizations.js';

/** The direction of a series from its first to its last value. */
export type SparklineTrend = 'rising' | 'steady' | 'falling';

/** The default trend threshold: a tenth of the range of the values. */
export const defaultTrendThreshold = 0.1;

/** The statistics of the finite values of a series. */
export interface SparklineStats {
	/** The number of finite values. */
	readonly count: number;
	/** The lowest finite value. */
	readonly min: number;
	/** The highest finite value. */
	readonly max: number;
	/** The first finite value. */
	readonly first: number;
	/** The last finite value. */
	readonly last: number;
	/** The position of the first `min` in the values. */
	readonly minIndex: number;
	/** The position of the first `max` in the values. */
	readonly maxIndex: number;
	/** The position of `last` in the values. */
	readonly lastIndex: number;
	/** The direction from `first` to `last`. */
	readonly trend: SparklineTrend;
}

/**
 * Returns the trend of a series from its `first` to its `last` value, measured against its
 * range from `min` to `max`: `rising` when the last value exceeds the first by more than
 * `threshold` times the range, `falling` when it is below the first by more than that, and
 * `steady` otherwise, which includes a range of zero.
 */
export function sparklineTrend(
	first: number,
	last: number,
	min: number,
	max: number,
	threshold = defaultTrendThreshold
): SparklineTrend {
	const range = max - min;
	if (!(range > 0)) return 'steady';
	const change = last - first;
	const limit = threshold * range;
	if (change > limit) return 'rising';
	if (change < -limit) return 'falling';
	return 'steady';
}

/**
 * Returns the statistics of the finite `values`, or `null` when none is finite. Values that
 * aren't finite (NaN and the infinities) are skipped; the indexes are positions in `values`.
 */
export function sparklineStats(
	values: readonly number[],
	trendThreshold = defaultTrendThreshold
): SparklineStats | null {
	let count = 0;
	let min = 0;
	let max = 0;
	let first = 0;
	let last = 0;
	let minIndex = -1;
	let maxIndex = -1;
	let lastIndex = -1;
	values.forEach((value, i) => {
		if (!Number.isFinite(value)) return;
		if (count === 0) {
			first = min = max = value;
			minIndex = maxIndex = i;
		} else {
			if (value < min) {
				min = value;
				minIndex = i;
			}
			if (value > max) {
				max = value;
				maxIndex = i;
			}
		}
		last = value;
		lastIndex = i;
		count++;
	});
	if (count === 0) return null;
	return {
		count,
		min,
		max,
		first,
		last,
		minIndex,
		maxIndex,
		lastIndex,
		trend: sparklineTrend(first, last, min, max, trendThreshold)
	};
}

/**
 * Returns the text summary of a series in `strings`: "No data" without `stats`, "Value 5"
 * for one value, otherwise the minimum, maximum, last value and trend, such as "Minimum 3,
 * maximum 12, last 8, rising". Without `format`, values are decimal numbers of the locale
 * of `strings`, with up to three fraction digits.
 */
export function describeSparkline(
	stats: SparklineStats | null,
	strings: Localizations,
	format?: (value: number) => string
): string {
	if (!stats) return strings.noData;
	const formatValue =
		format ??
		new Intl.NumberFormat(strings.locale.replace('_', '-'), { maximumFractionDigits: 3 })
			.format;
	if (stats.count === 1) return strings.sparklineValue(formatValue(stats.last));
	const trend = {
		rising: strings.trendRising,
		steady: strings.trendSteady,
		falling: strings.trendFalling
	}[stats.trend];
	return strings.sparklineSummary(
		formatValue(stats.min),
		formatValue(stats.max),
		formatValue(stats.last),
		trend
	);
}
