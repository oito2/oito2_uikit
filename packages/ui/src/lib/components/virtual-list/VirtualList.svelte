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
  A scrolling list of the items of `collection` that renders only the rows in view, for
  lists of thousands of items, with the selection kept in `controller` (or in a controller
  of its own, made from `mode` and `defaultValues`). Give it a height.

  It selects and answers the keyboard as a `ListBox.Root`: the list takes the focus as a
  whole and marks its active row; the arrow keys, Home, End, Page Up and Page Down move the
  active row, which a single-selection list also selects. In a multiple-selection list
  Space toggles the active row, Shift with the movement keys extends the selection and
  Control (Command on Apple platforms) with A selects all; clicks follow the desktop
  conventions of `SelectionController.click`. Typing letters jumps to the next matching
  label. Enter or a double click calls `onActivate`. Disabled items can't be selected or
  activated. Groups aren't shown as headings.

  Every row is `rowHeight` tall, the control height of the density by default, or as tall
  as its content with `variableHeight`. Rows are keyed by their item value.

  `onReachEnd` runs when the end of the list comes within `reachEndThreshold` pixels of the
  view, once until the user scrolls away from the end or the number of items changes. With
  `loader`, such as an `AsyncListController`, it also loads the next page, and the list
  ends with a loading row while a page loads, or with an error row and a "Retry" button
  when it failed; the app builds `collection` from the loader's items.

  With `onReorder`, the user reorders the items: by dragging a row (or its grip, with
  `dragHandle`), with a line marking the drop and the list scrolling near its edges, or with
  Alt+Up and Alt+Down on the active row.

  `class` and `style` apply to the scrolling frame; the other attributes, such as
  `aria-label`, to the list inside it.
-->
<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { ListCollection } from '../../collections/list-collection.js';
	import type {
		SelectionController,
		SelectionMode
	} from '../../collections/selection-controller.svelte.js';
	import type { VirtualListLoader } from './virtual-list.js';
	import VirtualListBase from './VirtualListBase.svelte';

	interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
		/** The items. */
		collection: ListCollection<T>;
		/** The selection over `collection`; the list keeps its own when left out. */
		controller?: SelectionController<T>;
		/** How many items the list's own controller selects. Defaults to `single`. */
		mode?: SelectionMode;
		/** The values the list's own controller selects at first. */
		defaultValues?: Iterable<string>;
		/** Called with the selected values, in collection order, whenever they change. */
		onValuesChange?: (values: readonly string[]) => void;
		/** Called on Enter or a double click on an enabled item. */
		onActivate?: (item: T) => void;
		/**
		 * The content of a row, given the item and whether it is selected; the item label by
		 * default. It renders only for the rows in view, so it must be cheap.
		 */
		item?: Snippet<[T, boolean]>;
		/**
		 * The height of every row in pixels; by default the control height of the density, or
		 * a touch target tall in the touch density. A height set here is kept in both.
		 * With `variableHeight`, the estimated height of the rows not rendered yet.
		 */
		rowHeight?: number;
		/**
		 * Whether each row is as tall as its content, at least 32 pixels, instead of
		 * `rowHeight`. Moving the active row to one far away scrolls to an estimated
		 * position first.
		 */
		variableHeight?: boolean;
		/** The rows rendered beyond each edge of the view. Defaults to 8. */
		overscan?: number;
		/** Called when the end of the list comes within `reachEndThreshold` of the view. */
		onReachEnd?: () => void;
		/** How close to the end of the list, in pixels, `onReachEnd` runs. Defaults to 200. */
		reachEndThreshold?: number;
		/**
		 * The controller the items load through, such as an `AsyncListController`: the list
		 * loads its next page when the end comes near and shows its loading and error states
		 * after the last row.
		 */
		loader?: VirtualListLoader;
		/** Shown above the first row, scrolling with the rows. */
		header?: Snippet;
		/** Shown after the last row, scrolling with the rows. */
		footer?: Snippet;
		/** Shown when there are no items and nothing is loading; a "No items" text by default. */
		empty?: Snippet;
		/** Whether the rows of a multiple-selection list show a check mark when selected. Defaults to true. */
		showCheckmarks?: boolean;
		/**
		 * Called when the user moves an item, with its index in `collection.items` and the
		 * index it ends at once taken out of its place: moving the first of three items to the
		 * end reports `(0, 2)`. The items can be dragged, moved one place with Alt+Up and
		 * Alt+Down, and each move is announced; disabled items don't move. The list doesn't
		 * change `collection`: the app moves the item. The items can't be reordered when left out.
		 */
		onReorder?: (from: number, to: number) => void;
		/**
		 * Whether only a grip at the start of each row drags it, instead of the whole row,
		 * with `onReorder`. Defaults to false: a mouse drags a row once it moves a few pixels,
		 * a touch after a long press.
		 */
		dragHandle?: boolean;
		/** The scrolling frame. */
		ref?: HTMLDivElement | null;
		/** The focusable list inside the frame. */
		listRef?: HTMLDivElement | null;
	}

	let { ref = $bindable(null), listRef = $bindable(null), ...rest }: Props = $props();
</script>

<VirtualListBase bind:ref bind:listRef {...rest} />
