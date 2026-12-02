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

import { Highlighter, type HighlightOptions, type HighlightTokens } from './highlighter.js';

/** A request to the highlight worker: the code to tokenize and its language. */
export interface BackgroundRequest {
	readonly id: number;
	readonly code: string;
	readonly language: string | null;
	readonly autoDetect: boolean;
}

/** The answer of the highlight worker: the tokens of a request, or the error message. */
export type BackgroundResponse =
	| { readonly id: number; readonly tokens: HighlightTokens | null }
	| { readonly id: number; readonly error: string };

/** Tokenizes code off the UI thread, resolving to its tokens or `null` to keep plain text. */
export type BackgroundTokenizer = (
	highlighter: Highlighter,
	code: string,
	options: HighlightOptions
) => Promise<HighlightTokens | null>;

interface PendingRequest {
	readonly request: BackgroundRequest;
	readonly resolve: (tokens: HighlightTokens | null) => void;
	readonly reject: (error: Error) => void;
}

/** The shared worker: `undefined` until first needed, `null` once it can't be used. */
let worker: Worker | null | undefined;
const pending = new Map<number, PendingRequest>();
let nextId = 0;
let replacement: BackgroundTokenizer | null = null;

/** Waits until the browser has painted the current frame, so plain text shows first. */
function afterPaint(): Promise<void> {
	return new Promise((resolve) => {
		if (typeof requestAnimationFrame === 'function')
			requestAnimationFrame(() => setTimeout(resolve, 0));
		else setTimeout(resolve, 0);
	});
}

/** Tokenizes on the UI thread once the plain text has painted. */
async function tokenizeHere(
	highlighter: Highlighter,
	code: string,
	options: HighlightOptions
): Promise<HighlightTokens | null> {
	await afterPaint();
	return highlighter.tokenize(code, options);
}

/**
 * Returns the shared highlight worker, starting it on first use, or `null` where workers
 * aren't available. When the worker fails to load or crashes, it is dropped and the
 * requests it held are tokenized on the UI thread instead.
 */
function sharedWorker(): Worker | null {
	if (worker !== undefined) return worker;
	if (typeof Worker !== 'function') return (worker = null);
	let started: Worker;
	try {
		started = new Worker(new URL('./highlight-worker.js', import.meta.url), {
			type: 'module',
			name: 'oito2-highlight'
		});
	} catch {
		return (worker = null);
	}
	started.addEventListener('message', (event: MessageEvent<BackgroundResponse>) => {
		const response = event.data;
		const entry = pending.get(response.id);
		if (!entry) return;
		pending.delete(response.id);
		if ('error' in response) entry.reject(new Error(response.error));
		else entry.resolve(response.tokens);
	});
	started.addEventListener('error', (event) => {
		event.preventDefault();
		started.terminate();
		worker = null;
		const held = [...pending.values()];
		pending.clear();
		for (const { request, resolve, reject } of held)
			tokenizeHere(Highlighter.instance, request.code, {
				language: request.language,
				autoDetect: request.autoDetect
			}).then(resolve, reject);
	});
	return (worker = started);
}

/**
 * Tokenizes `code` off the UI thread when it can: the shared `Highlighter.instance` posts
 * it to a Web Worker, while another highlighter, or a platform without workers, tokenizes it
 * on the UI thread once the plain text has painted.
 */
export const tokenizeInBackground: BackgroundTokenizer = (highlighter, code, options) => {
	if (replacement) return replacement(highlighter, code, options);
	const target = highlighter === Highlighter.instance ? sharedWorker() : null;
	if (target === null) return tokenizeHere(highlighter, code, options);
	return new Promise((resolve, reject) => {
		const request: BackgroundRequest = {
			id: nextId++,
			code,
			language: options.language ?? null,
			autoDetect: options.autoDetect ?? false
		};
		pending.set(request.id, { request, resolve, reject });
		target.postMessage(request);
	});
};

/**
 * Replaces the background tokenizer, for tests; `null` restores the Web Worker. Not part
 * of the public API.
 */
export function setBackgroundTokenizer(tokenizer: BackgroundTokenizer | null): void {
	replacement = tokenizer;
}
