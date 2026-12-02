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
  A password text field with a button that shows or hides the text and a warning below it
  while Caps Lock is on. Password managers fill it through `autocomplete`; use
  `new-password` for a field that sets a new password. Inside a `Field.Root` it takes the
  field's label, description and error. Bind `value`, or set `defaultValue` and listen
  to `onValueChange`; likewise `visible`, `defaultVisible` and `onVisibleChange`.
  With `showStrength`, a meter below the field rates the password while it isn't empty:
  four segments tinted from the danger to the success tone, the level name and the first
  suggestion that would make it stronger. Assistive technologies hear the level when it
  changes, not on every key.
-->
<script lang="ts">
	import Eye from '@lucide/svelte/icons/eye';
	import EyeOff from '@lucide/svelte/icons/eye-off';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { Controllable } from '../../internal/controllable.svelte.js';
	import { useLocale } from '../../l10n/locale.js';
	import IconButton from '../button/IconButton.svelte';
	import TextField from '../field/TextField.svelte';
	import type { IconComponent } from '../icon.js';
	import {
		estimatePasswordStrength,
		type PasswordHint,
		type PasswordStrength,
		type PasswordStrengthOptions
	} from './password-strength.js';

	interface Props extends Omit<
		HTMLInputAttributes,
		'children' | 'value' | 'defaultValue' | 'type'
	> {
		/** The text. */
		value?: string;
		/** The text of an uncontrolled field at first. Defaults to empty. */
		defaultValue?: string;
		/** Called whenever the text changes. */
		onValueChange?: (value: string) => void;
		/** Whether the text shows instead of dots. */
		visible?: boolean;
		/** Whether the text of an uncontrolled field shows at first. Defaults to false. */
		defaultVisible?: boolean;
		/** Called when the text is shown or hidden. */
		onVisibleChange?: (visible: boolean) => void;
		/** Whether a warning shows below the focused field while Caps Lock is on. Defaults to true. */
		capsLockWarning?: boolean;
		/** Whether a strength meter shows below the field while it isn't empty. Defaults to false. */
		showStrength?: boolean;
		/**
		 * Rates the password for the strength meter, given `strengthUserInputs` as
		 * `userInputs`. Defaults to `estimatePasswordStrength`.
		 */
		strengthEstimator?: (
			password: string,
			options: PasswordStrengthOptions
		) => PasswordStrength;
		/** Words the estimator treats as easy to guess, such as the user's name and email. */
		strengthUserInputs?: readonly string[];
		/** Whether the value is invalid. */
		invalid?: boolean;
		/** The input element. */
		ref?: HTMLInputElement | null;
	}

	let {
		value = $bindable(),
		defaultValue = '',
		onValueChange,
		visible = $bindable(),
		defaultVisible = false,
		onVisibleChange,
		capsLockWarning = true,
		showStrength = false,
		strengthEstimator = estimatePasswordStrength,
		strengthUserInputs = [],
		autocomplete = 'current-password',
		disabled,
		ref = $bindable(null),
		class: className,
		onkeydown,
		onkeyup,
		onblur,
		'aria-describedby': describedBy,
		...rest
	}: Props = $props();

	const text = new Controllable<string>({
		value: () => value,
		defaultValue: () => defaultValue,
		onChange: (next) => {
			value = next;
			onValueChange?.(next);
		}
	});
	const shown = new Controllable<boolean>({
		value: () => visible,
		defaultValue: () => defaultVisible,
		onChange: (next) => {
			visible = next;
			onVisibleChange?.(next);
		}
	});

	const locale = useLocale();
	const id = $props.id();
	let capsLock = $state(false);
	let warning = $derived(capsLockWarning && capsLock);

	let strength = $derived(
		showStrength && text.current.length > 0
			? strengthEstimator(text.current, { userInputs: strengthUserInputs })
			: null
	);
	let levelName = $derived.by(() => {
		if (!strength) return '';
		const strings = locale.strings;
		return [
			strings.passwordVeryWeak,
			strings.passwordWeak,
			strings.passwordFair,
			strings.passwordGood,
			strings.passwordStrong
		][strength.level];
	});
	let hint = $derived(strength?.hints[0] ? hintText(strength.hints[0]) : null);

	/** Returns the localized suggestion of `hint`. */
	function hintText(hint: PasswordHint): string {
		const strings = locale.strings;
		switch (hint) {
			case 'avoidCommon':
				return strings.passwordAvoidCommon;
			case 'avoidPersonalInfo':
				return strings.passwordAvoidPersonalInfo;
			case 'avoidWords':
				return strings.passwordAvoidWords;
			case 'avoidDates':
				return strings.passwordAvoidDates;
			case 'avoidSequences':
				return strings.passwordAvoidSequences;
			case 'avoidRepeats':
				return strings.passwordAvoidRepeats;
			case 'addLength':
				return strings.passwordAddLength;
			case 'mixCharacters':
				return strings.passwordMixCharacters;
		}
	}

	/** Reads Caps Lock from a key event. */
	function check(event: KeyboardEvent) {
		capsLock = event.getModifierState?.('CapsLock') ?? false;
	}
</script>

{#snippet toggle()}
	<IconButton
		class="oito2-field-button"
		icon={(shown.current ? EyeOff : Eye) as IconComponent}
		label={shown.current ? locale.strings.hidePassword : locale.strings.showPassword}
		disabled={disabled ?? false}
		onclick={() => (shown.current = !shown.current)}
	/>
{/snippet}

<div class={['oito2-password-field', className]}>
	<TextField
		bind:ref
		bind:value={() => text.current, (next) => (text.current = String(next ?? ''))}
		trimForRequired={false}
		type={shown.current ? 'text' : 'password'}
		{autocomplete}
		autocapitalize="off"
		spellcheck={false}
		{disabled}
		trailing={toggle}
		aria-describedby={[describedBy, warning ? `${id}-caps` : undefined]
			.filter(Boolean)
			.join(' ') || undefined}
		onkeydown={(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) => {
			check(event);
			onkeydown?.(event);
		}}
		onkeyup={(event: KeyboardEvent & { currentTarget: EventTarget & HTMLInputElement }) => {
			check(event);
			onkeyup?.(event);
		}}
		onblur={(event: FocusEvent & { currentTarget: EventTarget & HTMLInputElement }) => {
			capsLock = false;
			onblur?.(event);
		}}
		{...rest}
	/>
	<span class="caps" id="{id}-caps" role="status">
		{#if warning}
			<TriangleAlert size={14} aria-hidden="true" />{locale.strings.capsLockOn}
		{/if}
	</span>
	{#if showStrength}
		<div class="strength">
			{#if strength}
				<div
					class="meter"
					role="meter"
					aria-label={locale.strings.passwordStrength}
					aria-valuemin={0}
					aria-valuemax={4}
					aria-valuenow={strength.level}
					aria-valuetext={levelName}
					data-level={strength.level}
				>
					{#each [1, 2, 3, 4] as segment (segment)}
						<span
							class="segment"
							data-filled={segment <= Math.max(1, strength.level) ? '' : undefined}
						></span>
					{/each}
				</div>
			{/if}
			<div class="strength-texts">
				<!-- Only the level is a live region, so it speaks when the level changes, not on every key. -->
				<span class="level" role="status" data-level={strength?.level}>
					{#if strength}
						<span class="visually-hidden">{locale.strings.passwordStrength}:</span>
						<span>{levelName}</span>
					{/if}
				</span>
				{#if hint}<span class="hint">{hint}</span>{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	@layer oito2 {
		.oito2-password-field {
			display: flex;
			flex-direction: column;
			gap: var(--oito2-space-xxs);
			min-width: 0;
		}

		.caps {
			display: flex;
			align-items: center;
			gap: 4px;
			color: var(--oito2-color-warning);
			font: var(--oito2-type-body-small);
			letter-spacing: var(--oito2-type-body-small-tracking);
		}

		.caps:empty {
			display: none;
		}

		.strength {
			display: flex;
			flex-direction: column;
			gap: var(--oito2-space-xs);
		}

		.meter {
			--oito2-password-tone: var(--oito2-color-error-text);
			display: flex;
			margin-block-start: var(--oito2-space-xs);
			gap: var(--oito2-space-xs);
		}

		.meter[data-level='2'] {
			--oito2-password-tone: var(--oito2-color-warning);
		}

		.meter[data-level='3'],
		.meter[data-level='4'] {
			--oito2-password-tone: var(--oito2-color-success);
		}

		.segment {
			flex: 1;
			height: 4px;
			border-radius: 2px;
			background: var(--oito2-color-surface-container-highest);
			transition: background-color 150ms;
		}

		.segment[data-filled] {
			background: var(--oito2-password-tone);
		}

		@media (prefers-reduced-motion: reduce) {
			.segment {
				transition: none;
			}
		}

		/* The same, inside a theme whose system settings ask for reduced motion. */
		:global([data-oito2-reduce-motion]) .segment {
			transition: none;
		}

		.strength-texts {
			display: flex;
			align-items: flex-start;
			gap: var(--oito2-space-sm);
		}

		.level {
			flex: none;
			color: var(--oito2-color-info-box-text-danger);
			font: var(--oito2-type-label-medium);
			font-weight: 600;
			letter-spacing: var(--oito2-type-label-medium-tracking);
		}

		.level[data-level='2'] {
			color: var(--oito2-color-info-box-text-warning);
		}

		.level[data-level='3'],
		.level[data-level='4'] {
			color: var(--oito2-color-info-box-text-success);
		}

		.hint {
			flex: 1;
			min-width: 0;
			color: var(--oito2-color-on-surface-variant);
			font: var(--oito2-type-body-small);
			letter-spacing: var(--oito2-type-body-small-tracking);
		}

		.visually-hidden {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
	}
</style>
