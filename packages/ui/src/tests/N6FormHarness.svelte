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

<!-- Test helper: a form with checked fields, its error summary and an unsaved changes guard. -->
<script lang="ts">
	import '../lib/styles/styles.css';
	import * as Field from '../lib/components/field/field/index.js';
	import TextField from '../lib/components/field/TextField.svelte';
	import Form from '../lib/components/form/Form.svelte';
	import { FormController } from '../lib/components/form/form-controller.svelte.js';
	import FormErrorSummary from '../lib/components/form/FormErrorSummary.svelte';
	import PasswordField from '../lib/components/text/PasswordField.svelte';
	import PinEntry from '../lib/components/text/PinEntry.svelte';
	import TagsField from '../lib/components/text/TagsField.svelte';
	import UnsavedChangesGuard from '../lib/components/unsaved-changes/UnsavedChangesGuard.svelte';
	import UnsavedChangesScope from '../lib/components/unsaved-changes/UnsavedChangesScope.svelte';
	import type { UnsavedChangesController } from '../lib/components/unsaved-changes/unsaved-changes.svelte.js';
	import ThemeProvider from '../lib/theme/ThemeProvider.svelte';
	import WindowScope from '../lib/window/WindowScope.svelte';
	import type { WindowController } from '../lib/window/window-controller.js';

	interface Props {
		form: FormController;
		unsaved?: UnsavedChangesController;
		window?: WindowController | null;
		log?: string[];
		onSave?: () => boolean | Promise<boolean>;
	}

	let { form, unsaved, window = null, log = [], onSave }: Props = $props();

	let name = $state('Ana');
	let password = $state('');
	let tags = $state<readonly string[]>([]);
	let pin = $state('');
</script>

<ThemeProvider mode="light" data-testid="gallery">
	<WindowScope controller={window}>
		<UnsavedChangesScope controller={unsaved}>
			<UnsavedChangesGuard {form} {onSave}>
				<Form
					controller={form}
					onSubmit={() => void log.push(`submit:${name}`)}
					aria-label="Profile"
				>
					<FormErrorSummary />
					<Field.Root
						required
						validator={(value) => (value.length < 3 ? 'Too short' : null)}
					>
						<Field.Label>Name</Field.Label>
						<TextField bind:value={name} />
						<Field.Error />
					</Field.Root>
					<Field.Root required>
						<Field.Label>Password</Field.Label>
						<PasswordField bind:value={password} />
						<Field.Error />
					</Field.Root>
					<Field.Root required label="Tags">
						<Field.Label>Tags</Field.Label>
						<TagsField bind:value={tags} />
						<Field.Error />
					</Field.Root>
					<Field.Root required label="Code">
						<PinEntry bind:value={pin} length={4} />
						<Field.Error />
					</Field.Root>
					<button type="submit">Send</button>
				</Form>
			</UnsavedChangesGuard>
		</UnsavedChangesScope>
	</WindowScope>
</ThemeProvider>
