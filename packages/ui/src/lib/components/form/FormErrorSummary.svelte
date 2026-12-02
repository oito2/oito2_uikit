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

<!--
  @component
  The errors of a `Form` in a danger `Alert`, such as "Fix 2 errors to continue", with one
  link per error that scrolls to its field and focuses it. It shows after a validation that
  found errors and goes away once every error is fixed; as an alert, assistive technologies
  announce it when it appears.
-->
<script lang="ts">
	import { useLocale } from '../../l10n/locale.js';
	import Alert from '../info/Alert.svelte';
	import { useForm, type FormController } from './form-controller.svelte.js';

	interface Props {
		/** The form controller; defaults to the one of the enclosing `Form`. */
		controller?: FormController;
		/** The headline; defaults to the localized "Fix N errors to continue". */
		title?: string;
	}

	let { controller, title }: Props = $props();

	const locale = useLocale();
	const form = useForm();
	let current = $derived(controller ?? form?.current ?? null);
	let errors = $derived(current?.showsErrors ? current.errors : []);
</script>

{#if errors.length > 0}
	<Alert type="danger" title={title ?? locale.strings.formErrorSummary(errors.length)}>
		{#snippet message()}
			<ul class="oito2-form-error-summary">
				{#each errors as error, index (index)}
					<li>
						<button
							type="button"
							class="oito2-form-error-link"
							title={locale.strings.goToField}
							onclick={() => error.reveal()}
						>
							{error.label ? `${error.label}: ${error.message}` : error.message}
						</button>
					</li>
				{/each}
			</ul>
		{/snippet}
	</Alert>
{/if}

<style>
	@layer oito2 {
		.oito2-form-error-summary {
			margin: 0;
			padding: 0;
			list-style: none;
		}

		.oito2-form-error-link {
			padding: 0;
			border: none;
			background: none;
			color: inherit;
			font: inherit;
			letter-spacing: inherit;
			text-align: start;
			text-decoration: underline;
			cursor: pointer;
		}

		.oito2-form-error-link:focus-visible {
			outline: 2px solid currentColor;
			outline-offset: 1px;
			border-radius: 2px;
		}
	}
</style>
