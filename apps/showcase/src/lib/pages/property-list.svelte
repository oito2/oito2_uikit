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
	import { InfoBadge, PropertyList } from '@oito2/ui';
</script>

<main class="showcase-page">
	<p>
		<code>PropertyList</code> shows labels and values in two aligned columns, such as the details
		of a file or an account. Values can be selected with the pointer, and a copyable value has a copy
		button that shows while the pointer is over its row or the button has the focus, and always on
		touch devices.
	</p>

	<section aria-labelledby="property-list-basic">
		<h2 id="property-list-basic">File details</h2>
		<p>
			A <code>PropertyList.Group</code> without a heading holds the
			<code>PropertyList.Item</code>s of a list without groups. <code>copyable</code> adds the copy
			button.
		</p>
		<div class="demo">
			<PropertyList.Root>
				<PropertyList.Group>
					<PropertyList.Item label="Name" value="report.pdf" />
					<PropertyList.Item label="Size" value="2.4 MB" />
					<PropertyList.Item label="Location" value="/home/ana/Documents" copyable />
				</PropertyList.Group>
			</PropertyList.Root>
		</div>
	</section>

	<section aria-labelledby="property-list-groups">
		<h2 id="property-list-groups">Groups</h2>
		<p>
			Each group takes an optional <code>heading</code>. The label column is as wide as the
			widest label of every group, up to 40% of the width; <code>labelAlign="end"</code>
			aligns the labels against their values. Children replace the text value, and
			<code>copyText</code> sets what the copy button copies.
		</p>
		<div class="demo wide">
			<PropertyList.Root labelAlign="end">
				<PropertyList.Group heading="General">
					<PropertyList.Item label="Name" value="report.pdf" />
					<PropertyList.Item label="Type" value="PDF document" />
					<PropertyList.Item label="Size" value="2.4 MB (2,412,544 bytes)" />
					<PropertyList.Item label="Location" value="/home/ana/Documents" copyable />
				</PropertyList.Group>
				<PropertyList.Group heading="Sync">
					<PropertyList.Item label="Status">
						<InfoBadge type="success" label="Synced" />
					</PropertyList.Item>
					<PropertyList.Item label="Modified" value="Nov 17, 10:42" />
					<PropertyList.Item label="Checksum" value="sha256:9f86d081884c7d65" copyable />
				</PropertyList.Group>
			</PropertyList.Root>
		</div>
	</section>

	<section aria-labelledby="property-list-narrow">
		<h2 id="property-list-narrow">Narrow</h2>
		<p>
			Narrower than <code>stackedBelow</code> (360 pixels by default), each label sits above its
			value.
		</p>
		<div class="demo narrow">
			<PropertyList.Root>
				<PropertyList.Group>
					<PropertyList.Item label="Account" value="ana@example.com" />
					<PropertyList.Item label="Folder" value="/home/ana/Cloud" copyable />
				</PropertyList.Group>
			</PropertyList.Root>
		</div>
	</section>
</main>

<style>
	.demo {
		max-width: 420px;
	}

	.demo.wide {
		max-width: 460px;
	}

	.demo.narrow {
		max-width: 220px;
	}
</style>
