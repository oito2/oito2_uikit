// Copyright (C) 2026  OITO2
//
// This program is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// This program is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with this program.  If not, see <https://www.gnu.org/licenses/>.

import type { IconComponent } from '../components/icon.js';
import { freedesktopIcons } from './freedesktop-icons.js';

/** The icon names of MIME types that their top-level type doesn't tell. */
const mimeTypes: Readonly<Record<string, string>> = {
	'inode/directory': 'folder',
	'inode/mount-point': 'folder',
	'text/html': 'text-html',
	'application/xhtml+xml': 'text-html',
	'application/pdf': 'x-office-document',
	'application/rtf': 'x-office-document',
	'text/rtf': 'x-office-document',
	'application/msword': 'x-office-document',
	'application/epub+zip': 'x-office-document',
	'text/csv': 'x-office-spreadsheet',
	'text/tab-separated-values': 'x-office-spreadsheet',
	'text/calendar': 'x-office-calendar',
	'application/ics': 'x-office-calendar',
	'text/vcard': 'x-office-address-book',
	'text/x-vcard': 'x-office-address-book',
	'text/directory': 'x-office-address-book',
	'image/vnd.dxf': 'x-office-drawing',
	'application/json': 'text-x-generic',
	'application/xml': 'text-x-generic',
	'application/yaml': 'text-x-generic',
	'application/toml': 'text-x-generic',
	'application/sql': 'text-x-generic',
	'application/zip': 'package-x-generic',
	'application/gzip': 'package-x-generic',
	'application/vnd.rar': 'package-x-generic',
	'application/java-archive': 'package-x-generic',
	'application/vnd.debian.binary-package': 'package-x-generic',
	'application/vnd.android.package-archive': 'package-x-generic',
	'application/vnd.flatpak': 'package-x-generic',
	'application/vnd.snap': 'package-x-generic',
	'application/zstd': 'package-x-generic',
	'application/vnd.ms-fontobject': 'font-x-generic',
	'application/vnd.microsoft.portable-executable': 'application-x-executable',
	'application/vnd.appimage': 'application-x-executable'
};

/** The subtypes, without an `x-` prefix, of archives and packages. */
const archives = new Set([
	'7z-compressed',
	'ace-compressed',
	'archive',
	'arj',
	'bzip',
	'bzip2',
	'bzip-compressed-tar',
	'bzip2-compressed-tar',
	'compress',
	'compressed-tar',
	'cpio',
	'gtar',
	'gzip',
	'lha',
	'lz4',
	'lzip',
	'lzma',
	'lzma-compressed-tar',
	'rar',
	'rar-compressed',
	'redhat-package-manager',
	'rpm',
	'stuffit',
	'tar',
	'tarz',
	'xz',
	'xz-compressed-tar',
	'zip',
	'zip-compressed',
	'zstd-compressed-tar'
]);

/** The subtypes, without an `x-` prefix, of executable programs. */
const executables = new Set([
	'dosexec',
	'elf',
	'executable',
	'mach-binary',
	'ms-dos-executable',
	'msdownload',
	'msi',
	'pie-executable',
	'sharedlib'
]);

/** The subtypes, without an `x-` prefix, of scripts. */
const scripts = new Set([
	'awk',
	'bat',
	'csh',
	'ecmascript',
	'fish',
	'javascript',
	'ksh',
	'lua',
	'perl',
	'php',
	'powershell',
	'python',
	'python3',
	'r',
	'ruby',
	'sh',
	'shellscript',
	'tcl',
	'zsh'
]);

/**
 * Returns the freedesktop.org icon name for a `mimeType`, such as `application/pdf` or
 * `image/png`; any parameters after a `;` and the case are ignored.
 *
 * Office formats, such as the OpenDocument and Microsoft Office types, map to the
 * `x-office-*` names and their templates, PDF and RTF to `x-office-document`, archives and
 * packages to `package-x-generic`, programs to `application-x-executable`, scripts to
 * `text-x-script` and `inode/directory` to `folder`. Other types fall back to the name of
 * their top-level type, as `image/*` to `image-x-generic`, and then to `text-x-generic` for
 * text and `application-x-generic` for the rest.
 */
export function freedesktopIconNameForMimeType(mimeType: string): string {
	const mime = (mimeType.split(';')[0] ?? '').trim().toLowerCase();
	const exact = Object.hasOwn(mimeTypes, mime) ? mimeTypes[mime] : undefined;
	if (exact) return exact;
	const slash = mime.indexOf('/');
	const type = slash < 0 ? mime : mime.slice(0, slash);
	const subtype = slash < 0 ? '' : mime.slice(slash + 1);
	const bare = subtype.startsWith('x-') ? subtype.slice(2) : subtype;
	const template = subtype.includes('template');
	const withTemplate = (name: string) => (template ? `${name}-template` : name);
	if (
		subtype.includes('spreadsheet') ||
		subtype.includes('ms-excel') ||
		subtype.startsWith('vnd.sun.xml.calc')
	) {
		return withTemplate('x-office-spreadsheet');
	}
	if (
		subtype.includes('presentation') ||
		subtype.includes('ms-powerpoint') ||
		subtype.startsWith('vnd.sun.xml.impress')
	) {
		return withTemplate('x-office-presentation');
	}
	if (
		subtype.includes('wordprocessing') ||
		subtype.includes('opendocument.text') ||
		subtype.includes('ms-word') ||
		subtype.startsWith('vnd.sun.xml.writer')
	) {
		return withTemplate('x-office-document');
	}
	if (
		subtype.includes('opendocument.graphics') ||
		subtype.includes('visio') ||
		subtype.startsWith('vnd.sun.xml.draw')
	) {
		return withTemplate('x-office-drawing');
	}
	if (type === 'application' || type === 'text') {
		if (scripts.has(bare)) return 'text-x-script';
		if (subtype.endsWith('+json') || subtype.endsWith('+xml')) return 'text-x-generic';
	}
	if (type === 'application') {
		if (archives.has(bare)) return 'package-x-generic';
		if (executables.has(bare)) return 'application-x-executable';
		if (bare.startsWith('font-')) return 'font-x-generic';
	}
	switch (type) {
		case 'audio':
			return 'audio-x-generic';
		case 'font':
			return 'font-x-generic';
		case 'image':
			return 'image-x-generic';
		case 'text':
			return withTemplate('text-x-generic');
		case 'video':
			return 'video-x-generic';
		default:
			return 'application-x-generic';
	}
}

/** Returns the icon for a `mimeType`, as `freedesktopIconNameForMimeType` names it. */
export function freedesktopIconForMimeType(mimeType: string): IconComponent {
	return freedesktopIcons[freedesktopIconNameForMimeType(mimeType)] as IconComponent;
}
