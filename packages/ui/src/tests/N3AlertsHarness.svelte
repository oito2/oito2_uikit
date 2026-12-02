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

<!-- Test helper: the alerts, the alert stack and the property list, one at a time. -->
<script lang="ts">
	import '../lib/styles/styles.css';
	import ThemeProvider from '../lib/theme/ThemeProvider.svelte';
	import Button from '../lib/components/button/Button.svelte';
	import InfoBadge from '../lib/components/info/InfoBadge.svelte';
	import Alert from '../lib/components/info/Alert.svelte';
	import AlertStack, { type AlertStackItem } from '../lib/components/info/AlertStack.svelte';
	import { infoTypes } from '../lib/components/info/info-type.js';
	import * as PropertyList from '../lib/components/property-list/index.js';

	interface Props {
		show: 'alerts' | 'stack' | 'property-list';
		log?: string[];
		alerts?: AlertStackItem[];
		maxVisible?: number;
		width?: number;
		mode?: 'light' | 'dark';
		highContrast?: boolean;
	}

	let {
		show,
		log = [],
		alerts = $bindable([]),
		maxVisible,
		width = 480,
		mode = 'light',
		highContrast = false
	}: Props = $props();
</script>

<ThemeProvider {mode} {highContrast} accent="blue" data-testid="gallery">
	<main style:width="{width}px">
		{#if show === 'alerts'}
			{#each infoTypes as type (type)}
				<Alert
					{type}
					title="Title {type}"
					message="Message {type}"
					data-testid="alert-{type}"
				/>
			{/each}
			<Alert
				type="danger"
				title="Sync failed"
				message="The server didn't answer in time."
				onDismiss={() => log.push('dismiss')}
				data-testid="dismissible"
			>
				{#snippet actions()}
					<Button variant="text" onclick={() => log.push('retry')}>Retry</Button>
				{/snippet}
			</Alert>
			<Alert
				type="warning"
				compact
				title="Offline"
				message="Changes sync when you reconnect."
				onDismiss={() => log.push('compact')}
				data-testid="compact"
			>
				{#snippet actions()}
					<Button variant="text">Reconnect</Button>
				{/snippet}
			</Alert>
		{:else if show === 'stack'}
			<AlertStack
				{alerts}
				{maxVisible}
				data-testid="stack"
				onDismiss={(id) => {
					log.push(`dismiss:${id}`);
					alerts = alerts.filter((item) => item.id !== id);
				}}
			/>
		{:else}
			<PropertyList.Root labelAlign="end" data-testid="properties">
				<PropertyList.Group heading="General">
					<PropertyList.Item label="Name" value="report.pdf" />
					<PropertyList.Item label="Location" value="/home/ana/Documents" copyable />
				</PropertyList.Group>
				<PropertyList.Group heading="Sync">
					<PropertyList.Item label="Status" copyText="Synced">
						<InfoBadge type="success" label="Synced" />
					</PropertyList.Item>
					<PropertyList.Item label="Last modified on the server" value="Nov 17, 10:42" />
				</PropertyList.Group>
			</PropertyList.Root>
		{/if}
	</main>
</ThemeProvider>
