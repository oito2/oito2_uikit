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
  The icon of a line marker in the gutter of a `CodeEditor`, colored by its kind, with the
  message as a tooltip on hover.
-->
<script lang="ts">
	import { Tooltip, infoTypeIcons } from '@oito2/ui';
	import { lineMarkerInfoType, type LineMarker } from './line-marker.js';

	interface Props {
		/** The marker. */
		marker: LineMarker;
	}

	let { marker }: Props = $props();

	let Icon = $derived(infoTypeIcons[lineMarkerInfoType(marker.type)]);
</script>

<Tooltip.Root>
	<Tooltip.Trigger>
		{#snippet child({ props })}
			<span {...props} class="oito2-code-editor-marker-icon" data-type={marker.type}>
				<Icon size={14} aria-hidden="true" />
			</span>
		{/snippet}
	</Tooltip.Trigger>
	<Tooltip.Content>{marker.message}</Tooltip.Content>
</Tooltip.Root>

<style>
	@layer oito2 {
		.oito2-code-editor-marker-icon {
			display: inline-flex;
			align-items: center;
			justify-content: center;
			width: 18px;
			height: 100%;
			color: var(--oito2-color-info);
		}

		[data-type='error'] {
			color: var(--oito2-color-error-text);
		}

		[data-type='warning'] {
			color: var(--oito2-color-warning);
		}
	}
</style>
