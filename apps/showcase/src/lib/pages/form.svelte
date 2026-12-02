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
	import { beforeNavigate, goto } from '$app/navigation';
	import {
		Button,
		Field,
		Form,
		FormController,
		FormErrorSummary,
		PasswordField,
		PinEntry,
		TagsField,
		TextField,
		UnsavedChangesGuard,
		toast
	} from '@oito2/ui';

	const form = new FormController();
	let name = $state('Ana');
	let email = $state('');
	let password = $state('');
	let tags = $state<readonly string[]>([]);
	let code = $state('');
	let guard: ReturnType<typeof UnsavedChangesGuard> | undefined = $state();
	let leaving = false;

	/** Saves the profile: marks the values clean, as after a save. */
	function save() {
		form.markClean();
		toast({ title: 'Profile saved', type: 'success' });
	}

	// Asks the guard before leaving the page through the app's own navigation.
	beforeNavigate((navigation) => {
		if (leaving || navigation.type === 'leave' || !navigation.to || !form.isDirty) return;
		const target = navigation.to.url;
		navigation.cancel();
		void guard?.confirmLeave().then((leave) => {
			if (!leave) return;
			leaving = true;
			// The target is a URL the router already resolved for this navigation.
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			void goto(target);
		});
	});
</script>

<main class="showcase-page">
	<p>
		<code>Form</code> groups fields under a <code>FormController</code>: a
		<code>Field.Root</code>
		with
		<code>required</code> or a <code>validator</code> checks its control and shows the error
		once the control loses the focus. Submitting validates every field, focuses the first
		invalid one and sums the errors up in a <code>FormErrorSummary</code>, with links to the
		fields.
		<code>UnsavedChangesGuard</code> asks before the changes are lost: leaving this page,
		switching pages of a <code>MasterDetail</code> or <code>NavigationPage</code>, closing the
		window or reloading.
	</p>

	<section aria-labelledby="form-profile">
		<h2 id="form-profile">A profile</h2>
		<p class="note" role="status">
			{form.isDirty ? 'Unsaved changes' : 'No unsaved changes'}
		</p>
		<UnsavedChangesGuard
			bind:this={guard}
			{form}
			onSave={() => {
				const valid = form.validate();
				if (valid) save();
				return valid;
			}}
		>
			<Form controller={form} onSubmit={save} aria-label="Profile" class="form-page">
				<FormErrorSummary />
				<Field.Root
					required
					validator={(value) =>
						value.trim().length < 3 ? 'Use at least 3 letters' : null}
				>
					<Field.Label>Name</Field.Label>
					<TextField bind:value={name} autocomplete="name" />
					<Field.Error />
				</Field.Root>
				<Field.Root
					validator={(value) =>
						value === '' || /^[^@\s]+@[^@\s]+$/.test(value)
							? null
							: 'Not an email address'}
				>
					<Field.Label>Email</Field.Label>
					<TextField bind:value={email} type="email" autocomplete="email" />
					<Field.Helper>Optional.</Field.Helper>
					<Field.Error />
				</Field.Root>
				<Field.Root required>
					<Field.Label>Password</Field.Label>
					<PasswordField bind:value={password} autocomplete="new-password" />
					<Field.Error />
				</Field.Root>
				<Field.Root required>
					<Field.Label>Interests</Field.Label>
					<TagsField bind:value={tags} placeholder="Type and press Enter" />
					<Field.Error />
				</Field.Root>
				<Field.Root required label="Code">
					<PinEntry bind:value={code} length={4} numeric />
					<Field.Error />
				</Field.Root>
				<div class="row">
					<Button type="submit">Save</Button>
					<Button type="button" variant="text" onclick={() => form.reset()}
						>Discard changes</Button
					>
				</div>
			</Form>
		</UnsavedChangesGuard>
	</section>
</main>

<style>
	:global(.form-page) {
		display: grid;
		gap: var(--oito2-space-md);
		max-width: 420px;
	}
</style>
