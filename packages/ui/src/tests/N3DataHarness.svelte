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

<!-- Test helper: the usage bars, the account switcher, the sparklines and the breadcrumb. -->
<script lang="ts">
	import '../lib/styles/styles.css';
	import ThemeProvider from '../lib/theme/ThemeProvider.svelte';
	import AccountSwitcher from '../lib/components/account-switcher/AccountSwitcher.svelte';
	import type { Account } from '../lib/components/account-switcher/account-switcher.js';
	import Breadcrumb from '../lib/components/breadcrumb/Breadcrumb.svelte';
	import type { BreadcrumbItem } from '../lib/components/breadcrumb/breadcrumb.js';
	import * as Menu from '../lib/components/menu/menu/index.js';
	import UsageBar from '../lib/components/progress/UsageBar.svelte';
	import Sparkline from '../lib/components/sparkline/Sparkline.svelte';

	interface Props {
		show: 'usage' | 'accounts' | 'sparkline' | 'breadcrumb' | 'all';
		log?: string[];
		width?: number;
		compact?: boolean;
		items?: BreadcrumbItem[];
		value?: string;
		mode?: 'light' | 'dark';
		highContrast?: boolean;
	}

	let {
		show,
		log = [],
		width = 480,
		compact,
		items = [
			{ label: 'Computer' },
			{ label: 'home' },
			{ label: 'ana' },
			{ label: 'Documents' },
			{ label: 'Reports' }
		],
		value = $bindable(),
		mode = 'light',
		highContrast = false
	}: Props = $props();

	const accounts: Account[] = [
		{ id: 'ana', name: 'Ana Souza', subtitle: 'ana@example.com', status: 'online', count: 3 },
		{ id: 'bruno', name: 'Bruno Lima', subtitle: 'bruno@example.org', count: 120 },
		{ id: 'carla', name: 'Carla Dias' }
	];
	let current = $state(accounts[0] as Account);
</script>

<ThemeProvider {mode} {highContrast} accent="blue" data-testid="gallery">
	<main style:width="{width}px">
		{#if show === 'usage' || show === 'all'}
			<UsageBar title="Personal" value={0.42} data-testid="usage-low" />
			<UsageBar title="Work" value={7.5} total={10} data-testid="usage-warning" />
			<UsageBar
				title="Shared"
				bytes
				value={14_200_000_000}
				total={15_000_000_000}
				data-testid="usage-danger"
			/>
			<UsageBar title="Archive" value={18} total={15} compact data-testid="usage-over" />
		{/if}
		{#if show === 'accounts' || show === 'all'}
			<AccountSwitcher
				{accounts}
				{current}
				{compact}
				onSelect={(account) => {
					log.push(`select:${account.id}`);
					current = account;
				}}
				onAdd={() => log.push('add')}
			>
				{#snippet actions()}
					<Menu.Item onSelect={() => log.push('manage')}>Manage accounts</Menu.Item>
				{/snippet}
			</AccountSwitcher>
		{/if}
		{#if show === 'sparkline' || show === 'all'}
			<Sparkline values={[3, 5, 4, 8, 6, 9, 7, 12, 10, 11]} data-testid="spark-line" />
			<Sparkline
				values={[4, 6, NaN, 3, 7, Infinity, 5]}
				type="area"
				tone="success"
				label="Download speed"
				showMin
				showMax
				showLast
				data-testid="spark-gaps"
			/>
			<Sparkline values={[2, -1, 3, -4]} type="bars" width={120} data-testid="spark-bars" />
			<Sparkline values={[NaN, Infinity]} width={120} data-testid="spark-empty" />
		{/if}
		{#if show === 'breadcrumb' || show === 'all'}
			<Breadcrumb
				{items}
				bind:value
				onSelect={(index) => log.push(`select:${index}`)}
				onSubmit={(text) => log.push(`submit:${text}`)}
			/>
		{/if}
	</main>
</ThemeProvider>
