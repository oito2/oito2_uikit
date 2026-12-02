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
  The current account of an app with a menu to switch to another one, made for the top of a
  navigation rail or a side pane.

  The button shows the avatar of `current` with its status, its name, its subtitle and its
  pending count. When `compact`, or when it is narrower than 160 pixels, it shows only the
  avatar, with the count as a badge and the name as a tooltip.

  Activating the button opens a menu that lists `accounts`, with a check mark on the current
  one, then an "Add account" item when `onAdd` is given, and `actions`. Choosing an account
  calls `onSelect`; the switcher doesn't change `current` itself.
-->
<script lang="ts">
	import ChevronsUpDown from '@lucide/svelte/icons/chevrons-up-down';
	import UserPlus from '@lucide/svelte/icons/user-plus';
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import { mergeProps } from '../../internal/merge-props.js';
	import { useLocale } from '../../l10n/locale.js';
	import Avatar from '../avatar/Avatar.svelte';
	import { avatarStatusLabel } from '../avatar/avatar.js';
	import type { IconComponent } from '../icon.js';
	import * as Menu from '../menu/menu/index.js';
	import { setMenuRadio } from '../menu/menu-radio.svelte.js';
	import Badge from '../surfaces/Badge.svelte';
	import * as Tooltip from '../tooltip/index.js';
	import { describeAccount, type Account } from './account-switcher.js';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** The accounts listed in the menu, in order. */
		accounts: readonly Account[];
		/** The account in use, matched with `accounts` by `id`. */
		current: Account;
		/** Called with the account chosen in the menu. */
		onSelect?: (account: Account) => void;
		/** Called by the "Add account" menu item; leave it out to hide the item. */
		onAdd?: () => void;
		/** More menu items after "Add account", usually `Menu.Item`s. */
		actions?: Snippet;
		/** Whether the button shows only the avatar; leave it out to decide by the width available. */
		compact?: boolean;
		/** The largest count shown in full; larger counts show as `99+`. Defaults to 99. */
		maxCount?: number;
		/** The smallest width of the menu in pixels. Defaults to 280. */
		menuWidth?: number;
		/** Whether the menu is open. */
		open?: boolean;
		/** The element. */
		ref?: HTMLDivElement | null;
	}

	let {
		accounts,
		current,
		onSelect,
		onAdd,
		actions,
		compact,
		maxCount = 99,
		menuWidth = 280,
		open = $bindable(false),
		ref = $bindable(null),
		class: className,
		...rest
	}: Props = $props();

	/** The width below which the switcher is compact when `compact` is left out. */
	const compactWidth = 160;

	const locale = useLocale();
	const id = $props.id();

	let width = $state(Infinity);
	let isCompact = $derived(compact ?? width < compactWidth);
	let currentCount = $derived(current.count ?? 0);

	setMenuRadio({
		get value() {
			return current.id;
		},
		select(id) {
			const account = accounts.find((candidate) => candidate.id === id);
			if (account) onSelect?.(account);
		}
	});
</script>

<div
	bind:this={ref}
	bind:clientWidth={width}
	class={['oito2-account-switcher', className]}
	data-compact={isCompact ? '' : undefined}
	{...rest}
>
	{#if isCompact}
		<span class="compact-visual" aria-hidden="true">
			<Badge
				content={currentCount > 0 ? currentCount : undefined}
				max={maxCount}
				visible={currentCount > 0}
			>
				<Avatar
					name={current.name}
					src={current.src}
					status={current.status}
					size={36}
					label=""
				/>
			</Badge>
		</span>
	{/if}
	<Menu.Root bind:open>
		<Menu.Trigger>
			{#snippet child({ props: menuProps })}
				<Tooltip.Root disabled={!isCompact}>
					<Tooltip.Trigger>
						{#snippet child({ props: tooltipProps })}
							<button
								type="button"
								class="button"
								data-oito2-touch-target=""
								aria-label={isCompact
									? locale.strings.switchAccount(
											describeAccount(current, locale.strings)
										)
									: undefined}
								{...mergeProps(menuProps, {
									...tooltipProps,
									'aria-describedby': isCompact ? undefined : `${id}-description`
								})}
							>
								{#if isCompact}
									<!-- The avatar is drawn outside the button, so the button holds no visible text and the label names the whole account. -->
								{:else}
									<!-- The name comes from the visible text, with the status and the pending count spelled out. -->
									<Avatar
										name={current.name}
										src={current.src}
										status={current.status}
										size={32}
										label=""
									/>
									<span class="texts">
										<span class="name"
											>{current.name}{#if current.status}<span
													class="visually-hidden"
													>, {avatarStatusLabel(
														current.status,
														locale.strings
													)}</span
												>{/if}</span
										>
										{#if current.subtitle}<span class="subtitle"
												>{current.subtitle}</span
											>{/if}
									</span>
									{#if currentCount > 0}
										<Badge
											content={currentCount}
											max={maxCount}
											aria-hidden="true"
										/>
										<span class="visually-hidden"
											>{locale.strings.pendingCount(currentCount)}</span
										>
									{/if}
									<ChevronsUpDown class="chevron" size={20} aria-hidden="true" />
									<span
										id="{id}-description"
										class="visually-hidden"
										aria-hidden="true"
										>{locale.strings.switchAccount(current.name)}</span
									>
								{/if}
							</button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>{current.name}</Tooltip.Content>
				</Tooltip.Root>
			{/snippet}
		</Menu.Trigger>
		<Menu.Content style="min-width: {menuWidth}px">
			<div role="group" aria-label={locale.strings.accounts}>
				{#each accounts as account (account.id)}
					<Menu.RadioItem
						value={account.id}
						textValue={account.name}
						aria-label={describeAccount(account, locale.strings)}
					>
						<span class="oito2-account-switcher-item">
							<Avatar
								name={account.name}
								src={account.src}
								status={account.status}
								size={28}
								label=""
							/>
							<span class="texts">
								<span class="name">{account.name}</span>
								{#if account.subtitle}<span class="subtitle"
										>{account.subtitle}</span
									>{/if}
							</span>
							{#if (account.count ?? 0) > 0}
								<Badge content={account.count} max={maxCount} aria-hidden="true" />
							{/if}
						</span>
					</Menu.RadioItem>
				{/each}
			</div>
			{#if onAdd || actions}<Menu.Separator />{/if}
			{#if onAdd}
				<Menu.Item icon={UserPlus as IconComponent} onSelect={() => onAdd?.()}>
					{locale.strings.addAccount}
				</Menu.Item>
			{/if}
			{@render actions?.()}
		</Menu.Content>
	</Menu.Root>
</div>

<style>
	@layer oito2 {
		.oito2-account-switcher {
			position: relative;
			display: block;
			min-width: 0;
			padding: var(--oito2-space-xxs) var(--oito2-space-sm);
		}

		.button {
			position: relative;
			display: flex;
			align-items: center;
			gap: var(--oito2-space-sm);
			box-sizing: border-box;
			width: 100%;
			margin: 0;
			padding: var(--oito2-space-xs) var(--oito2-space-sm);
			border: none;
			border-radius: var(--oito2-radius-medium);
			outline: none;
			background: transparent;
			color: var(--oito2-color-on-surface);
			font: inherit;
			text-align: start;
			cursor: pointer;
			-webkit-tap-highlight-color: transparent;
		}

		.visually-hidden {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}

		[data-compact] .button {
			width: calc(36px + 2 * var(--oito2-space-xxs));
			height: calc(36px + 2 * var(--oito2-space-xxs));
			padding: 0;
		}

		/* Sits over the compact button without taking pointer events, so clicks reach it. */
		.compact-visual {
			position: absolute;
			inset-block-start: calc(2 * var(--oito2-space-xxs));
			inset-inline-start: calc(var(--oito2-space-sm) + var(--oito2-space-xxs));
			z-index: 1;
			display: flex;
			pointer-events: none;
		}

		.button::before {
			content: '';
			position: absolute;
			inset: 0;
			border-radius: inherit;
			background: var(--oito2-color-on-surface);
			opacity: 0;
			pointer-events: none;
		}

		.button:hover::before,
		.button[aria-expanded='true']::before {
			opacity: 0.08;
		}

		.button:active::before {
			opacity: 0.1;
		}

		.button:focus-visible {
			outline: var(--oito2-size-focus-border-width) solid var(--oito2-color-primary-text);
			outline-offset: 0;
		}

		.texts {
			display: flex;
			flex: 1;
			flex-direction: column;
			min-width: 0;
		}

		.name,
		.subtitle {
			overflow: hidden;
			text-overflow: ellipsis;
			white-space: nowrap;
		}

		.button .name {
			font: var(--oito2-type-label-large);
			font-weight: 600;
			letter-spacing: var(--oito2-type-label-large-tracking);
		}

		.subtitle {
			color: var(--oito2-color-on-surface-variant);
			font: var(--oito2-type-body-small);
			letter-spacing: var(--oito2-type-body-small-tracking);
		}

		.button :global(.chevron) {
			flex: none;
			width: var(--oito2-icon-size);
			height: var(--oito2-icon-size);
			color: var(--oito2-color-on-surface-variant);
		}

		.oito2-account-switcher-item {
			display: flex;
			align-items: center;
			gap: var(--oito2-space-sm);
			min-width: 0;
			padding-block: var(--oito2-space-xs);
		}
	}
</style>
