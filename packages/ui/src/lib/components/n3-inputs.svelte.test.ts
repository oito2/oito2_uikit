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

import { el } from '@oito2/ui-test-utils';
import axe from 'axe-core';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import N3InputsHarness from '../../tests/N3InputsHarness.svelte';
import { scheduleIndexOf } from './schedule/week-schedule.js';

/** A week of hourly slots, all `value`. */
function week(value = 'on', slots = 24): string[] {
	return Array.from({ length: 7 * slots }, () => value);
}

/** Returns the cell of the grid with the accessible name `name`. */
function cell(name: string): HTMLElement {
	return el(page.getByRole('gridcell', { name, exact: true }));
}

/** Dispatches a pointer event of `type` at the center of `target`. */
function pointer(type: string, target: HTMLElement) {
	const rect = target.getBoundingClientRect();
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			pointerId: 1,
			button: 0,
			isPrimary: true,
			clientX: rect.left + rect.width / 2,
			clientY: rect.top + rect.height / 2
		})
	);
}

/** Returns the accessible name of the active cell of the grid. */
function activeCell(): string | null {
	const grid = el(page.getByRole('grid'));
	const id = grid.getAttribute('aria-activedescendant');
	return id ? (document.getElementById(id)?.getAttribute('aria-label') ?? null) : null;
}

async function runAxe(): Promise<string[]> {
	await document.fonts.ready;
	const result = await axe.run(page.getByTestId('gallery').element());
	return result.violations.map(
		(v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`
	);
}

describe('WeekScheduleGrid', () => {
	it('paints a cell on click with the value the legend picked', async () => {
		const props = $state({ show: 'grid' as const, schedule: week(), log: [] as string[] });
		render(N3InputsHarness, props);
		const limited = page.getByRole('button', { name: 'Limited' });
		await limited.click();
		await expect.element(limited).toHaveAttribute('aria-pressed', 'true');
		expect(props.log).toEqual(['brush limited']);
		const target = cell('Monday 09:00–10:00, Unlimited');
		pointer('pointerdown', target);
		pointer('pointerup', target);
		expect(props.schedule[scheduleIndexOf(0, 9)]).toBe('limited');
		expect(props.schedule.filter((v) => v === 'limited')).toHaveLength(1);
		await expect
			.element(page.getByRole('gridcell', { name: 'Monday 09:00–10:00, Limited' }))
			.toBeInTheDocument();
	});

	it('paints the rectangle of a drag, previewing it while dragging', async () => {
		const props = $state({ show: 'grid' as const, schedule: week(), log: [] as string[] });
		render(N3InputsHarness, props);
		await page.getByRole('button', { name: 'Paused' }).click();
		const start = cell('Monday 09:00–10:00, Unlimited');
		const end = cell('Tuesday 11:00–12:00, Unlimited');
		pointer('pointerdown', start);
		pointer('pointermove', end);
		await expect.poll(() => end.hasAttribute('data-marked')).toBe(true);
		expect(props.schedule.every((v) => v === 'on')).toBe(true);
		pointer('pointerup', end);
		const painted = props.schedule.map((v, i) => (v === 'off' ? i : -1)).filter((i) => i >= 0);
		expect(painted).toEqual([
			scheduleIndexOf(0, 9),
			scheduleIndexOf(0, 10),
			scheduleIndexOf(0, 11),
			scheduleIndexOf(1, 9),
			scheduleIndexOf(1, 10),
			scheduleIndexOf(1, 11)
		]);
		expect(props.log).toEqual(['brush off', 'value 168']);
	});

	it('moves, extends, picks the legend value and paints with the keyboard', async () => {
		const props = $state({ show: 'grid' as const, schedule: week(), log: [] as string[] });
		render(N3InputsHarness, props);
		el(page.getByRole('grid')).focus();
		await expect.poll(activeCell).toBe('Sunday 00:00–01:00, Unlimited');
		await userEvent.keyboard('2');
		expect(props.log).toEqual(['brush limited']);
		await userEvent.keyboard('{ArrowDown}{Shift>}{ArrowRight}{ArrowRight}{/Shift}');
		await expect.poll(activeCell).toBe('Monday 02:00–03:00, Unlimited');
		await expect
			.poll(
				() => el(page.getByRole('grid')).querySelectorAll('[aria-selected="true"]').length
			)
			.toBe(3);
		await userEvent.keyboard('{Enter}');
		expect(props.schedule.slice(0, 4)).toEqual(['limited', 'limited', 'limited', 'on']);
		await userEvent.keyboard('{Escape}3 ');
		expect(props.schedule.slice(0, 4)).toEqual(['limited', 'limited', 'off', 'on']);
		await userEvent.keyboard('{End}');
		await expect.poll(activeCell).toBe('Monday 23:00–00:00, Unlimited');
		await userEvent.keyboard('{Home}');
		await expect.poll(activeCell).toBe('Monday 00:00–01:00, Limited');
		await userEvent.keyboard('9');
		expect(props.log).toEqual(['brush limited', 'value 168', 'brush off', 'value 168']);
	});

	it('starts the week on the locale first day', async () => {
		const props = $state({ show: 'grid' as const, schedule: week(), locale: 'en' });
		render(N3InputsHarness, props);
		const first = () => el(page.getByRole('gridcell').first()).getAttribute('aria-label');
		expect(first()).toBe('Sunday 00:00–01:00, Unlimited');
		props.locale = 'en-GB';
		await expect.poll(first).toBe('Monday 00:00–01:00, Unlimited');
		await expect.element(page.getByRole('rowheader').first()).toHaveAccessibleName('Monday');
	});

	it('clamps the active cell and drops the selection when the slot count changes', async () => {
		const props = $state({ show: 'grid' as const, schedule: week(), slotsPerDay: 24 });
		render(N3InputsHarness, props);
		el(page.getByRole('grid')).focus();
		await userEvent.keyboard('{End}{Shift>}{ArrowLeft}{/Shift}');
		await expect.poll(activeCell).toBe('Sunday 22:00–23:00, Unlimited');
		expect(el(page.getByRole('grid')).querySelectorAll('[aria-selected="true"]')).toHaveLength(
			2
		);
		props.schedule = week('on', 12);
		props.slotsPerDay = 12;
		await expect.poll(activeCell).toBe('Sunday 22:00–00:00, Unlimited');
		expect(el(page.getByRole('grid')).querySelectorAll('[aria-selected="true"]')).toHaveLength(
			0
		);
		await userEvent.keyboard('{Enter}');
		expect(props.schedule[scheduleIndexOf(6, 11, 12)]).toBe('on');
		expect(props.schedule.filter((v) => v === 'on')).toHaveLength(84);
	});

	it('follows a controlled value and keeps its own when uncontrolled', async () => {
		const props = $state({ show: 'grid' as const, schedule: week() });
		render(N3InputsHarness, props);
		const next = week();
		next[scheduleIndexOf(2, 5)] = 'off';
		props.schedule = next;
		await expect
			.element(page.getByRole('gridcell', { name: 'Wednesday 05:00–06:00, Paused' }))
			.toBeInTheDocument();
	});

	it('paints from its default value when uncontrolled', async () => {
		const log: string[] = [];
		render(N3InputsHarness, { show: 'grid', defaultSchedule: week(), log });
		const target = cell('Friday 12:00–13:00, Unlimited');
		pointer('pointerdown', target);
		pointer('pointerup', target);
		await expect
			.element(page.getByRole('gridcell', { name: 'Friday 12:00–13:00, Unlimited' }))
			.toBeInTheDocument();
		await page.getByRole('button', { name: 'Paused' }).click();
		pointer('pointerdown', target);
		pointer('pointerup', target);
		await expect
			.element(page.getByRole('gridcell', { name: 'Friday 12:00–13:00, Paused' }))
			.toBeInTheDocument();
		expect(log).toEqual(['brush off', 'value 168']);
	});

	it('does not paint when read-only', async () => {
		const props = $state({ show: 'grid' as const, schedule: week(), readonly: true });
		render(N3InputsHarness, props);
		await expect.element(page.getByRole('grid')).toHaveAttribute('aria-readonly', 'true');
		expect(page.getByRole('button', { name: 'Paused' }).elements()).toHaveLength(0);
		const target = cell('Monday 09:00–10:00, Unlimited');
		pointer('pointerdown', target);
		pointer('pointerup', target);
		el(page.getByRole('grid')).focus();
		await userEvent.keyboard('3{Enter}');
		expect(props.schedule.every((v) => v === 'on')).toBe(true);
	});

	it('has no axe violations', async () => {
		render(N3InputsHarness, { show: 'grid', schedule: week() });
		expect(await runAxe()).toEqual([]);
	});
});

describe('PasswordField strength meter', () => {
	it('is absent without showStrength', async () => {
		const props = $state({ show: 'password' as const, password: '' });
		render(N3InputsHarness, props);
		await page.getByLabelText('Password', { exact: true }).fill('password');
		expect(page.getByRole('meter').elements()).toHaveLength(0);
		expect(page.getByText('Very weak').elements()).toHaveLength(0);
	});

	it('shows the level and the first hint while the field is not empty', async () => {
		const props = $state({ show: 'password' as const, password: '', showStrength: true });
		render(N3InputsHarness, props);
		const field = page.getByLabelText('Password', { exact: true });
		expect(page.getByRole('meter').elements()).toHaveLength(0);
		await field.fill('password');
		const meter = page.getByRole('meter', { name: 'Password strength' });
		await expect.element(meter).toHaveAttribute('aria-valuenow', '0');
		await expect.element(meter).toHaveAttribute('aria-valuetext', 'Very weak');
		const level = page.getByText('Very weak');
		await expect.element(level).toBeVisible();
		expect(el(level).closest('[role="status"]')?.textContent?.trim()).toBe(
			'Password strength: Very weak'
		);
		await expect.element(page.getByText('Avoid common passwords')).toBeVisible();
		expect(el(meter).querySelectorAll('[data-filled]')).toHaveLength(1);
		await field.fill('correct-Horse-battery-staple-91!');
		await expect.element(meter).toHaveAttribute('aria-valuenow', '4');
		await expect.element(page.getByText('Strong', { exact: true })).toBeVisible();
		expect(el(meter).querySelectorAll('[data-filled]')).toHaveLength(4);
		expect(page.getByText(/^Avoid|^Add|^Mix/).elements()).toHaveLength(0);
		await field.fill('');
		await expect.element(meter).not.toBeInTheDocument();
	});

	it('treats the user inputs as easy to guess', async () => {
		const props = $state({
			show: 'password' as const,
			password: '',
			showStrength: true,
			strengthUserInputs: ['zebulonquartz']
		});
		render(N3InputsHarness, props);
		await page.getByLabelText('Password', { exact: true }).fill('zebulonquartz');
		await expect.element(page.getByText('Avoid your name or email')).toBeVisible();
	});

	it('has no axe violations', async () => {
		render(N3InputsHarness, { show: 'password', password: 'password', showStrength: true });
		expect(await runAxe()).toEqual([]);
	});
});
