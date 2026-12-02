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

// The Web Worker that tokenizes code for a CodeBlock off the UI thread, with the languages
// of the shared Highlighter.instance.

import type { BackgroundRequest, BackgroundResponse } from './background-highlight.js';
import { Highlighter } from './highlighter.js';

/** The parts of the worker's global scope this module uses. */
const scope = globalThis as unknown as {
	addEventListener(
		type: 'message',
		listener: (event: MessageEvent<BackgroundRequest>) => void
	): void;
	postMessage(message: BackgroundResponse, transfer: Transferable[]): void;
};

// Answers each request with the tokens of its code, handing over their buffers, or with the
// message of the error tokenizing threw.
scope.addEventListener('message', (event) => {
	const { id, code, language, autoDetect } = event.data;
	try {
		const tokens = Highlighter.instance.tokenize(code, { language, autoDetect });
		scope.postMessage(
			{ id, tokens },
			tokens === null ? [] : [tokens.ends.buffer, tokens.scopes.buffer]
		);
	} catch (error) {
		scope.postMessage(
			{ id, error: error instanceof Error ? error.message : String(error) },
			[]
		);
	}
});
