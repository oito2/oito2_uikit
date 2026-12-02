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

<!-- Test helper: the components of the N8 fixes, one at a time, chosen by `show`. -->
<script lang="ts">
	import '../lib/styles/styles.css';
	import ThemeProvider from '../lib/theme/ThemeProvider.svelte';
	import { ListCollection } from '../lib/collections/list-collection.js';
	import * as Carousel from '../lib/components/carousel/carousel/index.js';
	import ColorPicker from '../lib/components/color-picker/ColorPicker.svelte';
	import * as Dialog from '../lib/components/dialog/dialog/index.js';
	import Marquee from '../lib/components/marquee/Marquee.svelte';
	import Sparkline from '../lib/components/sparkline/Sparkline.svelte';
	import * as Splitter from '../lib/components/split/splitter/index.js';
	import SearchField from '../lib/components/text/SearchField.svelte';
	import TagsField from '../lib/components/text/TagsField.svelte';

	interface Props {
		show: 'search' | 'carousel' | 'tags' | 'color' | 'marquee' | 'sparkline' | 'splitter';
		page?: number;
		color?: string;
		tags?: string[];
		max?: number;
		open?: boolean;
	}

	let {
		show,
		page = $bindable(0),
		color = $bindable('#3584E480'),
		tags = $bindable([]),
		max = 10,
		open = $bindable(true)
	}: Props = $props();

	const colors = new ListCollection(['red', 'green', 'blue']);
</script>

<ThemeProvider mode="light" highContrast={false} accent="blue" data-testid="gallery">
	{#if show === 'search'}
		<Dialog.Root bind:open>
			<Dialog.Content>
				<Dialog.TitleBar>Find</Dialog.TitleBar>
				<SearchField aria-label="Search" />
			</Dialog.Content>
		</Dialog.Root>
	{:else if show === 'carousel'}
		<Carousel.Root bind:page aria-label="Photos">
			<Carousel.Viewport height={80}>
				<Carousel.Item><button type="button">Inside one</button></Carousel.Item>
				<Carousel.Item>Slide two</Carousel.Item>
				<Carousel.Item>Slide three</Carousel.Item>
			</Carousel.Viewport>
		</Carousel.Root>
	{:else if show === 'tags'}
		<TagsField
			bind:value={tags}
			label="Tags"
			suggestions={colors}
			tagValidator={(tag) => tag !== 'green'}
		/>
	{:else if show === 'color'}
		<ColorPicker bind:value={color} showAlpha={false} swatches={['#E62D42', '#3584E4']} />
	{:else if show === 'marquee'}
		<div style="width: 120px">
			<Marquee pauseOnHover={false} data-testid="marquee">
				<span>A long line of text that does not fit in the marquee</span>
			</Marquee>
		</div>
	{:else if show === 'sparkline'}
		<Sparkline values={[1, 3, 2]} {max} label="Speed" />
	{:else if show === 'splitter'}
		<div style="display: flex; width: 600px; height: 120px">
			<Splitter.Root style="flex: 1">
				<Splitter.Pane initialFraction={0.5} collapsible>
					<input aria-label="Note" />
				</Splitter.Pane>
				<Splitter.Pane>Right</Splitter.Pane>
			</Splitter.Root>
		</div>
	{/if}
</ThemeProvider>
