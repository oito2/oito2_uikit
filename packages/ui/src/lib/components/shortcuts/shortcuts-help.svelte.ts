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

/** Whether the app's `ShortcutsHelp` is open, for `openShortcutsHelp()`. */
export const shortcutsHelp = $state({ open: false });

/**
 * Opens the app's `ShortcutsHelp`, the one without an `open` prop. It opens nothing while
 * the help is already open, so pressing F1 again doesn't stack a second one.
 */
export function openShortcutsHelp(): void {
	shortcutsHelp.open = true;
}
