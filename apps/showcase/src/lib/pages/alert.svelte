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
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import {
		Alert,
		AlertStack,
		Button,
		infoTypes,
		type AlertStackItem,
		type InfoType
	} from '@oito2/ui';

	let showUpdate = $state(true);

	let alerts = $state<AlertStackItem[]>([
		{ id: 1, type: 'information', title: 'Alert 1', message: 'An information message.' },
		{ id: 2, type: 'warning', title: 'Alert 2', message: 'A warning message.' }
	]);
	let next = 3;

	/** Adds an alert of `type` to the stack. */
	function add(type: InfoType) {
		const id = next++;
		alerts.push({ id, type, title: `Alert ${id}`, message: `A ${type} message.` });
	}

	const addable: InfoType[] = ['danger', 'warning', 'information', 'success'];
</script>

<main class="showcase-page">
	<p>
		<code>Alert</code> shows an inline message about the state of a page or a task, tinted by
		its kind, with actions and a dismiss button. Use it for a state that stays until it is
		solved or dismissed, such as an offline mode or a failed sync; for a short notice of
		something that just happened, use a toast. <code>AlertStack</code> groups alerts ordered by urgency.
	</p>

	<section aria-labelledby="alert-preview">
		<h2 id="alert-preview">Actions and dismissal</h2>
		<p>
			The <code>actions</code> snippet holds text buttons, which take the kind color. With
			<code>onDismiss</code>, a "Dismiss" button shows at the end; remove the alert when it is
			called.
		</p>
		<div class="column demo">
			<Alert
				type="danger"
				title="Sync failed"
				message="The server didn't answer in time."
				onDismiss={() => {}}
			>
				{#snippet actions()}
					<Button variant="text">Retry</Button>
					<Button variant="text">Details</Button>
				{/snippet}
			</Alert>
			{#if showUpdate}
				<Alert
					type="information"
					title="Update available"
					message="Version 2.0 is ready to install."
					onDismiss={() => (showUpdate = false)}
				>
					{#snippet icon()}<RefreshCw aria-hidden="true" />{/snippet}
					{#snippet actions()}<Button variant="text">Restart now</Button>{/snippet}
				</Alert>
			{:else}
				<div class="row">
					<Button variant="outlined" onclick={() => (showUpdate = true)}>
						Show the alert again
					</Button>
				</div>
			{/if}
		</div>
	</section>

	<section aria-labelledby="alert-types">
		<h2 id="alert-types">Types</h2>
		<p>
			The kind picks the icon and the tint, as in <code>InfoBox</code>. Danger alerts are
			announced at once and warnings politely; the other kinds are not announced.
		</p>
		<div class="column demo">
			{#each infoTypes as type (type)}
				<Alert {type} title={type} message="A short message about the state." />
			{/each}
		</div>
	</section>

	<section aria-labelledby="alert-compact">
		<h2 id="alert-compact">Compact</h2>
		<p>
			<code>compact</code> puts the icon, the title, the message, the actions and the dismiss button
			on one row, for toolbars and narrow panes. The text wraps when it doesn't fit.
		</p>
		<div class="demo wide">
			<Alert
				type="warning"
				compact
				title="Offline"
				message="Changes sync when you reconnect."
				onDismiss={() => {}}
			>
				{#snippet actions()}<Button variant="text">Retry</Button>{/snippet}
			</Alert>
		</div>
	</section>

	<section aria-labelledby="alert-stack">
		<h2 id="alert-stack">Stack</h2>
		<p>
			<code>AlertStack</code> orders its <code>alerts</code> by urgency (danger, warning,
			important, information, then success) and, within a kind, in the order they were added.
			At most
			<code>maxVisible</code> show, 3 by default; a button shows the others and hides them again.
			Alerts grow in and shrink out, at once when motion is reduced.
		</p>
		<div class="column demo">
			<div class="row">
				{#each addable as type (type)}
					<Button variant="outlined" onclick={() => add(type)}>Add {type}</Button>
				{/each}
			</div>
			<AlertStack
				{alerts}
				onDismiss={(id) => (alerts = alerts.filter((alert) => alert.id !== id))}
			/>
		</div>
	</section>
</main>

<style>
	.demo {
		max-width: 420px;
	}

	.demo.wide {
		max-width: 520px;
	}
</style>
