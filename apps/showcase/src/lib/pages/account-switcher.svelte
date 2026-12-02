<!--
  Copyright (C) 2026  OITO2

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU General Public License for more details.

  You should have received a copy of the GNU General Public License
  along with this program.  If not, see <https://www.gnu.org/licenses/>.
-->

<script lang="ts">
	import { AccountSwitcher, Menu, type Account } from '@oito2/ui';

	const accounts: Account[] = [
		{ id: 'ana', name: 'Ana Souza', subtitle: 'ana@example.com', status: 'online', count: 3 },
		{
			id: 'ana-work',
			name: 'Ana Souza',
			subtitle: 'ana@company.example',
			status: 'busy',
			count: 128
		},
		{ id: 'bruno', name: 'Bruno Lima', subtitle: 'bruno@example.org', status: 'away' },
		{ id: 'carla', name: 'Carla Dias', subtitle: 'carla@nextcloud.example', count: 1 },
		{ id: 'diego', name: 'Diego Rocha', subtitle: 'diego@example.net' }
	];

	let current = $state(accounts[0] as Account);
	let event = $state('');
</script>

<main class="showcase-page">
	<p>
		<code>AccountSwitcher</code> shows the account in use and opens a menu to switch to another
		one. Each <code>Account</code> has a <code>name</code>, an optional <code>subtitle</code>,
		<code>status</code> and <code>count</code> of pending items. Choosing an account calls
		<code>onSelect</code>; the switcher doesn't change <code>current</code> itself.
	</p>

	<section aria-labelledby="account-switcher-full">
		<h2 id="account-switcher-full">Side pane</h2>
		<div style:width="280px">
			<AccountSwitcher
				{accounts}
				{current}
				onSelect={(account) => {
					current = account;
					event = `Switched to ${account.subtitle}`;
				}}
				onAdd={() => (event = 'Add account')}
			>
				{#snippet actions()}
					<Menu.Item onSelect={() => (event = 'Manage accounts')}
						>Manage accounts</Menu.Item
					>
				{/snippet}
			</AccountSwitcher>
		</div>
		<p class="note" aria-live="polite">{event}</p>
	</section>

	<section aria-labelledby="account-switcher-compact">
		<h2 id="account-switcher-compact">Compact, for a navigation rail</h2>
		<div class="row">
			<AccountSwitcher
				{accounts}
				{current}
				compact
				onSelect={(account) => (current = account)}
			/>
			<div style:width="120px">
				<AccountSwitcher {accounts} {current} onSelect={(account) => (current = account)} />
			</div>
		</div>
		<p class="note">
			Below 160 pixels, or with <code>compact</code>, only the avatar shows, with the count as
			a badge and the name as a tooltip.
		</p>
	</section>
</main>
