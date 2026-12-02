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

import { emit } from '@tauri-apps/api/event';
import { clearMocks, mockIPC, mockWindows } from '@tauri-apps/api/mocks';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { afterEach, describe, expect, it } from 'vitest';
import { NativeWindowController } from './native-window-controller.svelte.js';

/**
 * Mocks a main window whose state commands answer from `state`, recording every command.
 * While `gate.current` is set, `is_maximized` answers only after it resolves.
 */
function mockWindow(
	state: { maximized: boolean; fullscreen: boolean; focused: boolean },
	gate: { current: Promise<void> | null } = { current: null }
) {
	const calls: { cmd: string; args: unknown }[] = [];
	mockWindows('main');
	mockIPC(
		(cmd, args) => {
			calls.push({ cmd, args });
			if (cmd === 'plugin:window|is_maximized') {
				return gate.current ? gate.current.then(() => state.maximized) : state.maximized;
			}
			if (cmd === 'plugin:window|is_fullscreen') return state.fullscreen;
			if (cmd === 'plugin:window|is_focused') return state.focused;
			return null;
		},
		{ shouldMockEvents: true }
	);
	return calls;
}

afterEach(() => clearMocks());

describe('NativeWindowController', () => {
	it('reads the window state and mirrors it on the root element', async () => {
		mockWindow({ maximized: true, fullscreen: false, focused: false });
		const controller = await NativeWindowController.attach(getCurrentWindow(), {
			canShowMenu: true,
			decorations: 'gtk-headerless'
		});
		expect(controller.state).toEqual({
			isMaximized: true,
			isFullScreen: false,
			isActive: false,
			canShowMenu: true
		});
		const root = document.documentElement;
		expect(root.dataset.oito2Decorations).toBe('gtk-headerless');
		expect(root.hasAttribute('data-oito2-window-maximized')).toBe(true);
		expect(root.hasAttribute('data-oito2-window-inactive')).toBe(true);
		controller.dispose();
		expect(root.dataset.oito2Decorations).toBeUndefined();
		expect(root.hasAttribute('data-oito2-window-maximized')).toBe(false);
		expect(root.hasAttribute('data-oito2-window-inactive')).toBe(false);
	});

	it('runs the window actions through the Tauri window API', async () => {
		const calls = mockWindow({ maximized: false, fullscreen: false, focused: true });
		const controller = await NativeWindowController.attach(getCurrentWindow(), {
			canShowMenu: true,
			decorations: 'undecorated'
		});
		calls.length = 0;
		await controller.minimize();
		await controller.toggleMaximize();
		await controller.startDrag();
		await controller.startResize('SouthEast');
		await controller.close();
		expect(calls.map((call) => call.cmd)).toEqual([
			'plugin:window|minimize',
			'plugin:window|toggle_maximize',
			'plugin:window|start_dragging',
			'plugin:window|start_resize_dragging',
			'plugin:window|close'
		]);
		controller.dispose();
	});

	it('shows the native window menu only where the platform has one', async () => {
		const calls = mockWindow({ maximized: false, fullscreen: false, focused: true });
		const withMenu = await NativeWindowController.attach(getCurrentWindow(), {
			canShowMenu: true,
			decorations: 'undecorated'
		});
		calls.length = 0;
		await withMenu.showMenu({ x: 40, y: 12 });
		expect(calls).toEqual([
			{ cmd: 'plugin:oito2-window|show_window_menu', args: { x: 40, y: 12 } }
		]);
		withMenu.dispose();
		const withoutMenu = await NativeWindowController.attach(getCurrentWindow(), {
			canShowMenu: false,
			decorations: 'native'
		});
		calls.length = 0;
		await withoutMenu.showMenu({ x: 40, y: 12 });
		expect(calls).toEqual([]);
		withoutMenu.dispose();
	});

	it('shows the menu where the pointer last was when no position is given', async () => {
		const calls = mockWindow({ maximized: false, fullscreen: false, focused: true });
		const controller = await NativeWindowController.attach(getCurrentWindow(), {
			canShowMenu: true,
			decorations: 'undecorated'
		});
		document.dispatchEvent(new PointerEvent('pointermove', { clientX: 120, clientY: 30 }));
		calls.length = 0;
		await controller.showMenu();
		expect(calls).toEqual([
			{ cmd: 'plugin:oito2-window|show_window_menu', args: { x: 120, y: 30 } }
		]);
		controller.dispose();
		document.dispatchEvent(new PointerEvent('pointermove', { clientX: 7, clientY: 8 }));
		calls.length = 0;
		await controller.showMenu();
		expect(calls).toEqual([
			{ cmd: 'plugin:oito2-window|show_window_menu', args: { x: 120, y: 30 } }
		]);
	});

	it('follows resize and focus events', async () => {
		const state = { maximized: false, fullscreen: false, focused: true };
		mockWindow(state);
		const controller = await NativeWindowController.attach(getCurrentWindow(), {
			canShowMenu: false,
			decorations: 'native'
		});
		state.maximized = true;
		await emit('tauri://resize', { width: 800, height: 600 });
		await expect.poll(() => controller.state.isMaximized).toBe(true);
		await emit('tauri://blur');
		await expect.poll(() => controller.state.isActive).toBe(false);
		await emit('tauri://focus');
		await expect.poll(() => controller.state.isActive).toBe(true);
		controller.dispose();
	});

	it('applies a slow state read that a focus event overtakes', async () => {
		const state = { maximized: false, fullscreen: false, focused: true };
		const gate: { current: Promise<void> | null } = { current: null };
		mockWindow(state, gate);
		const controller = await NativeWindowController.attach(getCurrentWindow(), {
			canShowMenu: false,
			decorations: 'native'
		});
		let release: () => void = () => {};
		gate.current = new Promise((resolve) => (release = resolve));
		state.maximized = true;
		await emit('tauri://resize', { width: 800, height: 600 });
		await emit('tauri://blur');
		await expect.poll(() => controller.state.isActive).toBe(false);
		expect(controller.state.isMaximized).toBe(false);
		release();
		await expect.poll(() => controller.state.isMaximized).toBe(true);
		expect(controller.state.isActive).toBe(true);
		controller.dispose();
	});
	it('asks the close handlers, the last added first, before the window closes', async () => {
		const calls = mockWindow({ maximized: false, fullscreen: false, focused: true });
		const controller = await NativeWindowController.attach(getCurrentWindow(), {
			canShowMenu: false,
			decorations: 'undecorated'
		});
		const asked: string[] = [];
		const answers = { first: true, second: false };
		const removeFirst = controller.addCloseHandler(async () => {
			asked.push('first');
			return answers.first;
		});
		const removeSecond = controller.addCloseHandler(async () => {
			asked.push('second');
			return answers.second;
		});
		const destroyed = () => calls.filter((call) => call.cmd === 'plugin:window|destroy').length;
		// The listener starts asynchronously; a request is sent until a handler is asked.
		await expect
			.poll(async () => {
				await emit('tauri://close-requested');
				return asked.length;
			})
			.toBeGreaterThan(0);
		expect(asked[0]).toBe('second');
		expect(asked).not.toContain('first');
		expect(destroyed()).toBe(0);

		asked.length = 0;
		answers.second = true;
		await emit('tauri://close-requested');
		await expect.poll(() => destroyed()).toBe(1);
		expect(asked).toEqual(['second', 'first']);

		removeSecond();
		asked.length = 0;
		await (async () => {
			removeFirst();
		})();
		expect(asked).toEqual([]);

		const throwing = controller.addCloseHandler(async () => {
			throw new Error('broken');
		});
		const errors: unknown[] = [];
		const consoleError = console.error;
		console.error = (...args: unknown[]) => errors.push(args);
		try {
			await expect
				.poll(async () => {
					await emit('tauri://close-requested');
					return errors.length;
				})
				.toBeGreaterThan(0);
			expect(destroyed()).toBe(1);
		} finally {
			console.error = consoleError;
			throwing();
			controller.dispose();
		}
	});

	it('destroys the window without asking', async () => {
		const calls = mockWindow({ maximized: false, fullscreen: false, focused: true });
		const controller = await NativeWindowController.attach(getCurrentWindow(), {
			canShowMenu: false,
			decorations: 'undecorated'
		});
		calls.length = 0;
		await controller.destroy();
		expect(calls.map((call) => call.cmd)).toEqual(['plugin:window|destroy']);
		controller.dispose();
	});
});
