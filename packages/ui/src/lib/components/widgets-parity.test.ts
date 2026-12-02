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

// The pure rules behind widgets, checked against the widgets.json fixture of oito2_ui.

import { describe, expect, it } from 'vitest';
import parity from '../../fixtures/parity/widgets.json';
import { en } from '../l10n/en.js';
import { ptBR } from '../l10n/pt-br.js';
import {
	breadcrumbButtonWidth,
	breadcrumbSeparatorWidth,
	collapseBreadcrumb
} from './breadcrumb/breadcrumb-collapse.js';
import { firstDayOfWeek } from './calendar/calendar-math.js';
import { arrangeAlerts } from './info/alert-stack.js';
import { infoTypeSeverity, type InfoType } from './info/info-type.js';
import { usageFraction, usageTone } from './progress/usage-bar.js';
import { scheduleDayOfRow, scheduleIndexOf } from './schedule/week-schedule.js';
import {
	defaultTrendThreshold,
	describeSparkline,
	sparklineStats
} from './sparkline/sparkline-stats.js';
import { nextSort } from './table/sort.js';
import { ColumnWidth, resolveColumnWidths } from './table/table-column.js';
import type { SortDescriptor } from '../collections/async-list-controller.svelte.js';

/** Reads a fixture number written as a JSON number, "NaN", "Infinity" or "-Infinity". */
function numberOf(value: number | string): number {
	return typeof value === 'number' ? value : Number(value);
}

describe('alerts match oito2_ui', () => {
	it('rank each type by the same severity', () => {
		for (const { type, severity } of parity.infoSeverity) {
			expect(infoTypeSeverity(type as InfoType), type).toBe(severity);
		}
	});

	it('arrange a stack the same way', () => {
		for (const { types, maxVisible, expanded, leaving, visible, hidden } of parity.alertStack) {
			const result = arrangeAlerts(types as InfoType[], {
				maxVisible,
				expanded,
				leaving: new Set(leaving)
			});
			expect(result, JSON.stringify({ types, maxVisible, expanded, leaving })).toEqual({
				visible,
				hidden
			});
		}
	});
});

describe('tables match oito2_ui', () => {
	it('cycle the sort the same way', () => {
		for (const { current, activated, next } of parity.sortCycle) {
			expect(nextSort(current as SortDescriptor | null, activated)).toEqual(next);
		}
	});

	it('resolve the column widths the same way', () => {
		for (const { columns, available, overrides, widths } of parity.columnWidths) {
			const sized = columns.map(({ id, width }) => ({
				id,
				width:
					'fixed' in width
						? ColumnWidth.fixed(width.fixed as number)
						: ColumnWidth.flex(width.flex, { min: width.min })
			}));
			const result = resolveColumnWidths(
				sized,
				available,
				overrides as Record<string, number>
			);
			expect(result.length).toBe(widths.length);
			result.forEach((width, i) => expect(width).toBeCloseTo(widths[i] as number, 9));
		}
	});
});

describe('usage bars match oito2_ui', () => {
	it('compute the same fraction and tone', () => {
		for (const { value, total, warningAt, dangerAt, fraction, tone } of parity.usageBar) {
			const result = usageFraction(value, total);
			expect(result, `${value} of ${total}`).toBeCloseTo(fraction, 12);
			expect(usageTone(result, { warningAt, dangerAt }), `${value} of ${total}`).toBe(tone);
		}
	});
});

describe('breadcrumbs match oito2_ui', () => {
	it('use the same measures', () => {
		expect(breadcrumbSeparatorWidth).toBe(parity.breadcrumb.separatorWidth);
		expect(breadcrumbButtonWidth).toBe(parity.breadcrumb.buttonWidth);
	});

	it('collapse the same segments', () => {
		for (const item of parity.breadcrumb.cases) {
			const { collapsedStart, collapsedEnd, lastTruncated } = collapseBreadcrumb(
				item.widths,
				{
					maxWidth: item.maxWidth,
					buttonWidth: item.buttonWidth,
					minSegmentWidth: item.minSegmentWidth,
					editWidth: item.editWidth
				}
			);
			const hidden = (i: number) => i >= collapsedStart && i < collapsedEnd;
			const indexes = item.widths.map((_, i) => i);
			const label = JSON.stringify(item);
			expect(
				indexes.filter((i) => !hidden(i)),
				label
			).toEqual(item.visible);
			expect(indexes.filter(hidden), label).toEqual(item.collapsed);
			expect(lastTruncated, label).toBe(item.lastTruncated);
		}
	});
});

describe('weekly schedules match oito2_ui', () => {
	it('index the slots the same way', () => {
		for (const { day, slot, slotsPerDay, index } of parity.weekSchedule.indexOf) {
			expect(scheduleIndexOf(day, slot, slotsPerDay)).toBe(index);
		}
	});

	it('order the days the same way in each locale', () => {
		for (const [locale, { firstDayOfWeekIndex, days }] of Object.entries(
			parity.weekSchedule.dayOrder
		)) {
			expect(firstDayOfWeek(locale), locale).toBe(firstDayOfWeekIndex);
			expect(
				days.map((_, row) => scheduleDayOfRow(row, firstDayOfWeekIndex)),
				locale
			).toEqual(days);
		}
	});
});

describe('sparklines match oito2_ui', () => {
	it('use the same default trend threshold', () => {
		expect(defaultTrendThreshold).toBe(parity.sparkline.defaultTrendThreshold);
	});

	it('compute the same statistics and summaries', () => {
		for (const { values, trendThreshold, stats, summary } of parity.sparkline.cases) {
			const numbers = values.map(numberOf);
			const result = sparklineStats(numbers, trendThreshold);
			const label = JSON.stringify(values);
			expect(result, label).toEqual(stats);
			expect(describeSparkline(result, en), label).toBe(summary.en);
			expect(describeSparkline(result, ptBR), label).toBe(summary['pt-BR']);
		}
	});
});
