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

// Public API of @oito2/ui.

// Tokens
export {
	neutralPalettes,
	radius,
	sizes,
	spacing,
	statusPalettes,
	surfacesOf,
	typography,
	type NeutralPalette,
	type StatusPalette,
	type TextStyle,
	type TextStyleName
} from './tokens/values.js';

// Foundation
export { formatHex, parseHex, type Rgba } from './foundation/color.js';
export {
	desktopEnvironments,
	detectDesktopEnvironment,
	type DesktopEnvironment,
	type DesktopEnvironmentSources
} from './foundation/desktop-environment.js';
export {
	Platform,
	detectOperatingSystem,
	isTauriWebview,
	operatingSystems,
	type Density,
	type OperatingSystem
} from './foundation/platform.js';
export {
	WindowButtonLayout,
	resolveWindowControlStyle,
	windowControlStyles,
	type WindowButton,
	type WindowControlStyle
} from './foundation/window-button-layout.js';
export {
	appliedTextScale,
	fallbackSystemSettings,
	type SystemSettings
} from './foundation/system-settings.js';
export {
	setSystemSettings,
	useSystemSettings,
	type SystemSettingsRef
} from './foundation/system-scope.js';
export { default as SystemScope } from './foundation/SystemScope.svelte';

// Localization and formatting
export { en } from './l10n/en.js';
export { ptBR } from './l10n/pt-br.js';
export { timeUnits, type Localizations, type TimeUnit } from './l10n/localizations.js';
export {
	localizationsFor,
	setLocale,
	supportedLocales,
	useLocale,
	type LocaleRef
} from './l10n/locale.js';
export { default as LocaleProvider } from './l10n/LocaleProvider.svelte';
export { Format, useFormat, type ByteUnits, type FormatRef } from './format/format.js';

// Color themes
export * from './theme/index.js';
export { setTheme, useTheme, type ThemeRef } from './theme/theme-context.js';
export { default as ThemeProvider } from './theme/ThemeProvider.svelte';

export {
	ListCollection,
	type ListCollectionOptions,
	type ListGroup
} from './collections/list-collection.js';
export {
	TreeCollection,
	isTreeBranch,
	treeNodeLabel,
	type TreeEntry,
	type TreeNode
} from './collections/tree-collection.js';
export {
	SelectionController,
	type SelectionControllerOptions,
	type SelectionMode
} from './collections/selection-controller.svelte.js';
export {
	AsyncListController,
	type AsyncListControllerOptions,
	type AsyncListPage,
	type AsyncListRequest,
	type SortDescriptor
} from './collections/async-list-controller.svelte.js';

export {
	KeyChord,
	Shortcut,
	usesCommandKey,
	type KeyChordModifiers
} from './shortcuts/shortcut.js';
export {
	availableCommands,
	isCommandEnabled,
	shortcutConflicts,
	shortcutsHelpAlternateShortcut,
	shortcutsHelpCommand,
	shortcutsHelpShortcut,
	shortcutsOf,
	useCommands,
	type Command,
	type CommandsRef
} from './shortcuts/commands.js';
export { default as Commands } from './shortcuts/Commands.svelte';

export { focusBorder, type FocusBorderOptions } from './attachments/focus-border.js';
export { edgeFocus, type EdgeFocusOptions } from './attachments/edge-focus.js';
export {
	draggable,
	type DraggableOptions,
	type DraggablePosition
} from './attachments/draggable.js';
export { undershoot, type UndershootOptions } from './attachments/undershoot.js';
export { pageTransition, type PageTransitionParams } from './transitions/page-transition.js';

export type { IconComponent, IconProps } from './components/icon.js';
export { default as Button } from './components/button/Button.svelte';
export { default as IconButton } from './components/button/IconButton.svelte';
export { default as BackButton } from './components/button/BackButton.svelte';
export { default as CloseButton } from './components/button/CloseButton.svelte';
export { default as Fab } from './components/button/Fab.svelte';

export { nextCheckedState, type CheckedState } from './components/toggles/toggle-state.js';
export { default as Checkbox } from './components/toggles/Checkbox.svelte';
export { default as Switch } from './components/toggles/Switch.svelte';
export * as RadioGroup from './components/toggles/radio-group/index.js';
export { default as ToggleButton } from './components/toggles/ToggleButton.svelte';
export { default as CheckButton } from './components/toggles/CheckButton.svelte';
export { default as RadioButton } from './components/toggles/RadioButton.svelte';
export { default as SwitchButton } from './components/toggles/SwitchButton.svelte';
export { default as CheckboxListTile } from './components/toggles/CheckboxListTile.svelte';
export { default as RadioListTile } from './components/toggles/RadioListTile.svelte';
export { default as SwitchListTile } from './components/toggles/SwitchListTile.svelte';
export { default as ListTile } from './components/list/ListTile.svelte';

export { default as CircularProgress } from './components/progress/CircularProgress.svelte';
export { default as LinearProgress } from './components/progress/LinearProgress.svelte';

export * as Card from './components/surfaces/card/index.js';
export { default as Chip } from './components/surfaces/Chip.svelte';
export { default as Badge } from './components/surfaces/Badge.svelte';
export { default as Separator } from './components/surfaces/Separator.svelte';

export * as Field from './components/field/field/index.js';
export { default as Form } from './components/form/Form.svelte';
export { default as FormErrorSummary } from './components/form/FormErrorSummary.svelte';
export { default as UnsavedChangesGuard } from './components/unsaved-changes/UnsavedChangesGuard.svelte';
export { default as UnsavedChangesScope } from './components/unsaved-changes/UnsavedChangesScope.svelte';
export {
	UnsavedChangesController,
	useUnsavedChanges,
	type LeaveHandler
} from './components/unsaved-changes/unsaved-changes.svelte.js';
export {
	FormController,
	useForm,
	type FormError,
	type FormField,
	type FormValidateOptions
} from './components/form/form-controller.svelte.js';
export type { FieldControlReport } from './components/field/field-context.js';
export { default as TextField } from './components/field/TextField.svelte';
export { default as TextArea } from './components/field/TextArea.svelte';
export * as Tooltip from './components/tooltip/index.js';
export * as Dialog from './components/dialog/dialog/index.js';
export { default as AlertDialog } from './components/dialog/AlertDialog.svelte';
export { default as ScrollArea } from './components/scroll/ScrollArea.svelte';
export * as Menu from './components/menu/menu/index.js';
export * as Select from './components/select/select/index.js';
export { default as Slider } from './components/slider/Slider.svelte';
export {
	sliderFraction,
	snapSliderValue,
	type SliderMark
} from './components/slider/slider-math.js';

export {
	defaultWindowState,
	isWindowCloseGuard,
	setWindowController,
	useWindowController,
	type WindowCloseGuard,
	type WindowCloseHandler,
	type WindowController,
	type WindowControllerRef,
	type WindowState
} from './window/window-controller.js';
export {
	titleBarHeight,
	windowControlLabel,
	windowControlWidth,
	type WindowControlLabels,
	type WindowControlType
} from './window/window-control.js';
export { dragRegionAttribute, titleBarGestures } from './window/title-bar-gestures.js';
export { default as WindowScope } from './window/WindowScope.svelte';
export { default as WindowControl } from './window/WindowControl.svelte';
export { default as WindowControls } from './window/WindowControls.svelte';
export { default as TitleBar } from './window/TitleBar.svelte';
export { default as WindowTitleBar } from './window/WindowTitleBar.svelte';
export { default as DialogTitleBar } from './window/DialogTitleBar.svelte';
export { default as HeaderBar } from './window/HeaderBar.svelte';

export { default as BorderContainer } from './components/layout/BorderContainer.svelte';
export * as Section from './components/layout/section/index.js';
export { default as Tile } from './components/layout/Tile.svelte';
export { default as TileList } from './components/layout/TileList.svelte';
export {
	default as Watermark,
	type WatermarkAlignment
} from './components/layout/Watermark.svelte';
export { default as SelectableContainer } from './components/surfaces/SelectableContainer.svelte';
export { default as Banner } from './components/surfaces/Banner.svelte';
export {
	infoTypeIcons,
	infoTypeLabel,
	infoTypeSeverity,
	infoTypes,
	type InfoType
} from './components/info/info-type.js';
export { arrangeAlerts, type AlertArrangement } from './components/info/alert-stack.js';
export { default as InfoBox } from './components/info/InfoBox.svelte';
export { default as InfoBadge } from './components/info/InfoBadge.svelte';
export type { ExpandButtonPosition } from './components/expandable/expandable-state.svelte.js';
export * as Expandable from './components/expandable/expandable/index.js';
export * as Accordion from './components/expandable/accordion/index.js';
export * as ExpansionPanel from './components/expandable/accordion/index.js';
export {
	pageIndicatorGeometry,
	type PageIndicatorGeometry,
	type PageIndicatorLayout,
	type PageIndicatorMetrics
} from './components/navigation/page-indicator-layout.js';
export { default as PageIndicator } from './components/navigation/PageIndicator.svelte';
export * as Tabs from './components/tabs/tabs/index.js';
export type { TabsVariant } from './components/tabs/tabs-state.svelte.js';
export {
	navigationLayout,
	navigationRailWidths,
	type NavigationItem,
	type NavigationLayout,
	type NavigationLayoutOptions,
	type NavigationRailStyle
} from './components/navigation/navigation-state.svelte.js';
export * as NavigationRail from './components/navigation/rail/index.js';
export * as NavigationBar from './components/navigation/bar/index.js';
export * as NavigationPage from './components/navigation/page/index.js';
export {
	paginationItems,
	type PaginationItemsOptions
} from './components/pagination/pagination-items.js';
export { default as Pagination } from './components/pagination/Pagination.svelte';
export { stepState, type StepState } from './components/steps/steps-state.svelte.js';
export * as Steps from './components/steps/steps/index.js';
export { tocActiveIndex, type TocEntry, type TocMeasure } from './components/toc/toc-active.js';
export { default as TableOfContents } from './components/toc/TableOfContents.svelte';
export { default as PanedView, type PaneSide } from './components/split/PanedView.svelte';
export {
	fitSplitter,
	moveDivider,
	toggleDivider,
	type SplitterLayout,
	type SplitterPaneLimits
} from './components/split/splitter-sizes.js';
export * as Splitter from './components/split/splitter/index.js';
export * as MasterDetail from './components/master-detail/master-detail/index.js';
export { PageController } from './components/navigation/page-controller.svelte.js';
export {
	CarouselController,
	type CarouselOptions
} from './components/carousel/carousel-controller.svelte.js';
export * as Carousel from './components/carousel/carousel/index.js';

export { default as Swap } from './components/controls/Swap.svelte';
export { default as OptionButton } from './components/controls/OptionButton.svelte';
export { default as ColorDisk } from './components/controls/ColorDisk.svelte';
export { default as SplitButton } from './components/controls/SplitButton.svelte';
export { toggleValues } from './components/choice/toggle-group/toggle-group-state.svelte.js';
export * as ToggleGroup from './components/choice/toggle-group/index.js';
export * as SegmentGroup from './components/choice/segment-group/index.js';
export * as ChoiceChipBar from './components/choice/choice-chip-bar/index.js';
export { default as SearchField } from './components/text/SearchField.svelte';
export { default as SearchTitleField } from './components/text/SearchTitleField.svelte';
export { default as PasswordField } from './components/text/PasswordField.svelte';
export {
	estimatePasswordStrength,
	passwordHints,
	type PasswordHint,
	type PasswordLevel,
	type PasswordStrength,
	type PasswordStrengthOptions
} from './components/text/password-strength.js';
export { default as CopyButton } from './components/text/CopyButton.svelte';
export { default as CopyField } from './components/text/CopyField.svelte';
export {
	highlightRanges,
	type HighlightOptions,
	type TextRange
} from './components/text/highlight-ranges.js';
export { default as HighlightedText } from './components/text/HighlightedText.svelte';
export { default as EditableLabel } from './components/text/EditableLabel.svelte';
export { default as PinEntry } from './components/text/PinEntry.svelte';
export { addTags, splitTags, type TagRules } from './components/text/tags.js';
export { default as TagsField } from './components/text/TagsField.svelte';
export { ComboboxState } from './components/combobox/combobox-state.svelte.js';
export * as Combobox from './components/combobox/combobox/index.js';
export * as Autocomplete from './components/combobox/combobox/index.js';
export {
	dateOnly,
	formatCompactDate,
	formatTime,
	parseCompactDate,
	parseDate,
	parseTime,
	uses12HourClock,
	type TimeOfDay
} from './components/entries/date-time.js';
export { formatNumber, normalizeNumber, parseNumber } from './components/entries/number-format.js';
export { default as DateEntry } from './components/entries/DateEntry.svelte';
export { default as TimeEntry } from './components/entries/TimeEntry.svelte';
export { default as DateTimeEntry } from './components/entries/DateTimeEntry.svelte';
export { default as SegmentedEntry } from './components/entries/SegmentedEntry.svelte';
export { default as NumberEntry } from './components/entries/NumberEntry.svelte';
export {
	alignRating,
	angleOf,
	ratingAt,
	snapAngle,
	wrapAngle
} from './components/rating/rating-math.js';
export { default as Rating } from './components/rating/Rating.svelte';
export { default as AngleSlider } from './components/rating/AngleSlider.svelte';

export {
	PopoverController,
	popoverPlacement,
	type PopoverAlignment,
	type PopoverPlacement
} from './components/popover/popover-state.svelte.js';
export * as Popover from './components/popover/popover/index.js';
export * as HoverCard from './components/hover-card/hover-card/index.js';
export * as ContextMenu from './components/context-menu/context-menu/index.js';
export {
	ContextMenuController,
	type ContextMenuOpenOptions
} from './components/context-menu/context-menu-controller.svelte.js';
export {
	addDays,
	addMonths,
	daysInMonth,
	firstDayOfWeek,
	formatMonthYear,
	isoWeekNumber,
	monthWeeks,
	sameDay,
	weekdayNames,
	type DateRange
} from './components/calendar/calendar-math.js';
export { scheduleDayOfRow, scheduleIndexOf } from './components/schedule/week-schedule.js';
export { default as Calendar } from './components/calendar/Calendar.svelte';
export { default as DatePicker } from './components/calendar/DatePicker.svelte';
export {
	formatHexColor,
	hslToRgb,
	hsvToRgb,
	parseHexColor,
	rgbToHsl,
	rgbToHsv,
	type ColorFormat,
	type HslColor,
	type HsvColor,
	type RgbaColor
} from './components/color-picker/color-math.js';
export { default as ColorPicker } from './components/color-picker/ColorPicker.svelte';
export { default as ColorPickerButton } from './components/color-picker/ColorPickerButton.svelte';
export { settleSnap, type SheetSide } from './components/sheet/sheet-state.svelte.js';
export * as Sheet from './components/sheet/sheet/index.js';
export {
	toast,
	toaster,
	ToasterStore,
	type Toast,
	type ToastHandle,
	type ToasterPlacement
} from './components/toast/toaster.svelte.js';
export { default as Toaster } from './components/toast/Toaster.svelte';
export { default as FloatingPanel } from './components/floating-panel/FloatingPanel.svelte';
export { TourController, type TourStep } from './components/tour/tour-controller.svelte.js';
export { default as Tour } from './components/tour/Tour.svelte';
export { default as ShortcutLabel } from './components/shortcuts/ShortcutLabel.svelte';
export { default as ShortcutRecorder } from './components/shortcuts/ShortcutRecorder.svelte';
export { openCommandPalette, rankCommands } from './components/shortcuts/command-palette.svelte.js';
export { default as CommandPalette } from './components/shortcuts/CommandPalette.svelte';
export { openShortcutsHelp } from './components/shortcuts/shortcuts-help.svelte.js';
export { default as ShortcutsHelp } from './components/shortcuts/ShortcutsHelp.svelte';
export { default as ShortcutsHelpView } from './components/shortcuts/ShortcutsHelpView.svelte';

export * as ListBox from './components/list-box/list-box/index.js';
export { default as VirtualList } from './components/virtual-list/VirtualList.svelte';
export type { VirtualListLoader } from './components/virtual-list/virtual-list.js';
export { default as DataTable } from './components/data-table/DataTable.svelte';
export { ListBoxState } from './components/list-box/list-box-state.svelte.js';
export {
	TreeController,
	type TreeControllerOptions
} from './components/tree/tree-controller.svelte.js';
export { treeCheckStates, type TreeCheckState } from './components/tree/tree-check.js';
export { default as TreeView } from './components/tree/TreeView.svelte';
export { jsonTree, jsonValueText, type JsonEntry } from './components/tree/json-tree.js';
export { default as JsonTreeView } from './components/tree/JsonTreeView.svelte';
export {
	avatarColor,
	avatarStatusLabel,
	initials,
	type AvatarShape,
	type AvatarStatus
} from './components/avatar/avatar.js';
export { default as Avatar } from './components/avatar/Avatar.svelte';
export { default as AvatarGroup } from './components/avatar/AvatarGroup.svelte';
export { default as Marquee } from './components/marquee/Marquee.svelte';
export {
	formatDuration,
	TimerController,
	type TimerControllerOptions
} from './components/timer/timer-controller.svelte.js';
export { default as TimerText } from './components/timer/TimerText.svelte';
export {
	animatedIcons,
	type AnimatedIconData,
	type IconShape,
	type AnimatedIconName,
	type AnimationMode
} from './icons/animated-icons.js';
export { default as AnimatedIcon } from './icons/AnimatedIcon.svelte';
export { default as PlaceholderIcon } from './icons/PlaceholderIcon.svelte';
export { default as DiagonalClip } from './components/layout/DiagonalClip.svelte';
export { nextSort } from './components/table/sort.js';
export {
	ColumnWidth,
	columnResizeMin,
	minColumnResizeWidth,
	resolveColumnWidths,
	type FixedColumnWidth,
	type FlexColumnWidth,
	type SizedColumn,
	type TableColumn
} from './components/table/table-column.js';
export { usageFraction, usageTone } from './components/progress/usage-bar.js';
export {
	breadcrumbButtonWidth,
	breadcrumbSeparatorWidth,
	collapseBreadcrumb,
	type BreadcrumbCollapse
} from './components/breadcrumb/breadcrumb-collapse.js';
export {
	defaultTrendThreshold,
	describeSparkline,
	sparklineStats,
	sparklineTrend,
	type SparklineStats,
	type SparklineTrend
} from './components/sparkline/sparkline-stats.js';
export { default as Alert } from './components/info/Alert.svelte';
export {
	default as AlertStack,
	type AlertStackItem,
	type AlertStackAction
} from './components/info/AlertStack.svelte';
export * as PropertyList from './components/property-list/index.js';
export { default as StatusPill } from './components/info/StatusPill.svelte';
export { default as Skeleton } from './components/skeleton/Skeleton.svelte';
export { default as SkeletonSwitcher } from './components/skeleton/SkeletonSwitcher.svelte';
export { default as StatusPage } from './components/status-page/StatusPage.svelte';
export { default as UsageBar } from './components/progress/UsageBar.svelte';
export { default as Sparkline } from './components/sparkline/Sparkline.svelte';
export { default as AccountSwitcher } from './components/account-switcher/AccountSwitcher.svelte';
export { describeAccount, type Account } from './components/account-switcher/account-switcher.js';
export { default as Breadcrumb } from './components/breadcrumb/Breadcrumb.svelte';
export { breadcrumbPath, type BreadcrumbItem } from './components/breadcrumb/breadcrumb.js';
export {
	default as WeekScheduleGrid,
	type ScheduleValue
} from './components/schedule/WeekScheduleGrid.svelte';
