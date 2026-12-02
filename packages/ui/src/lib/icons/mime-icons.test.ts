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
import parity from '../../fixtures/parity/mime_icons.json';
import { freedesktopIcons } from './freedesktop-icons.js';
import { freedesktopIconForMimeType, freedesktopIconNameForMimeType } from './mime-icons.js';

describe('freedesktopIconNameForMimeType matches oito2_ui', () => {
	it('picks the same icon for every MIME type', () => {
		for (const { mimeType, iconName } of parity.forMimeType) {
			expect(freedesktopIconNameForMimeType(mimeType), mimeType).toBe(iconName);
		}
	});

	it('draws every name it picks', () => {
		for (const { mimeType, iconName } of parity.forMimeType) {
			expect(freedesktopIconForMimeType(mimeType), mimeType).toBe(freedesktopIcons[iconName]);
			expect(freedesktopIcons[iconName], iconName).toBeDefined();
		}
	});
});
