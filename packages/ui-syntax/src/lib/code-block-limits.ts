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

/**
 * The default `maxHighlightLength` of a `CodeBlock`: 20 000 UTF-16 code units. Longer code
 * shows as plain text, since highlighting takes longer than the length grows.
 */
export const defaultMaxHighlightLength = 20_000;

/**
 * The default `backgroundHighlightLength` of a `CodeBlock`: 5 000 UTF-16 code units. Longer
 * code, up to `maxHighlightLength`, is highlighted off the UI thread.
 */
export const defaultBackgroundHighlightLength = 5_000;
