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
import { avatarStatusLabel, type AvatarStatus } from '../avatar/avatar.js';

/** An account of an `AccountSwitcher`. */
export interface Account {
	/** The identifier that tells this account from the others. */
	readonly id: string;
	/** The account name, shown in full and as the avatar initials. */
	readonly name: string;
	/** A secondary line, such as the email address or the server. */
	readonly subtitle?: string | null;
	/** The URL of the avatar picture; the initials of `name` show without it. */
	readonly src?: string | null;
	/** The presence status shown on the avatar. */
	readonly status?: AvatarStatus | null;
	/** The number of pending items, such as unread messages; zero shows no badge. */
	readonly count?: number;
}

/**
 * Returns the accessible description of `account` in `strings`: its name, status, subtitle
 * and pending count, joined by commas.
 */
export function describeAccount(account: Account, strings: Localizations): string {
	const parts = [account.name];
	if (account.status) parts.push(avatarStatusLabel(account.status, strings));
	if (account.subtitle) parts.push(account.subtitle);
	if ((account.count ?? 0) > 0) parts.push(strings.pendingCount(account.count ?? 0));
	return parts.join(', ');
}
