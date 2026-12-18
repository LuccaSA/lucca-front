import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeDe from '@angular/common/locales/de';
import localeEn from '@angular/common/locales/en';
import localeEs from '@angular/common/locales/es';
import localeFr from '@angular/common/locales/fr';
import localeIt from '@angular/common/locales/it';
import localeNl from '@angular/common/locales/nl';
import localePl from '@angular/common/locales/pl';
import localePt from '@angular/common/locales/pt';
import { booleanAttribute, LOCALE_ID, Type } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { LuSkipLinksComponent } from '@lucca-front/ng/a11y';
import { BoxComponent } from '@lucca-front/ng/box';
import { CalloutFeedbackItemComponent, CalloutFeedbackListComponent, CalloutPopoverComponent } from '@lucca-front/ng/callout';
import { CardActionDirective, CardComponent, CardWrapperComponent } from '@lucca-front/ng/card';
import { LuCoreSelectTotalCountDirective } from '@lucca-front/ng/core-select';
import { LuCoreSelectDepartmentsDirective } from '@lucca-front/ng/core-select/department';
import { LuCoreSelectEstablishmentsDirective } from '@lucca-front/ng/core-select/establishment';
import { LuCoreSelectLegalEntitiesEstablishmentsDirective, luLegalEntityEstablishmentRequired } from '@lucca-front/ng/core-select/legal-entity-establishment';
import { LuCoreSelectUsersDirective } from '@lucca-front/ng/core-select/user';
import { DateInputComponent, DateRangeInputComponent } from '@lucca-front/ng/date2';
import { DropdownActionComponent, DropdownDividerComponent, DropdownGroupComponent, DropdownItemComponent, DropdownMenuComponent, LuDropdownTriggerDirective } from '@lucca-front/ng/dropdown';
import { configureLuDialog, DialogComponent, DialogContentComponent, DialogFooterComponent, provideLuDialog } from '@lucca-front/ng/dialog';
import { EmptyStatePageComponent, EmptyStateSectionComponent } from '@lucca-front/ng/empty-state';
import { FavoriteComponent } from '@lucca-front/ng/favorite';
import { FileDropzoneComponent, FileEntryComponent, MultiFileUploadComponent, SingleFileUploadComponent } from '@lucca-front/ng/file-upload';
import { FilterBarComponent, FilterPillComponent } from '@lucca-front/ng/filter-pills';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { MultilanguageInputComponent } from '@lucca-front/ng/forms';
import { NoValueComponent } from '@lucca-front/ng/no-value';
import { OrnamentComponent } from '@lucca-front/ng/ornament';
import { PaginationComponent } from '@lucca-front/ng/pagination';
import { PhoneNumberInputComponent } from '@lucca-front/ng/forms/phone-number-input';
import { GridColumnComponent, GridComponent } from '@lucca-front/ng/grid';
import { ListboxComponent, OptionComponent } from '@lucca-front/ng/listbox';
import { LuMultiSelectInputComponent, LuMultiSelectionValidators, LuMultiSelectWithSelectAllDirective } from '@lucca-front/ng/multi-select';
import { ReadMoreComponent } from '@lucca-front/ng/read-more';
import { PopoverDirective } from '@lucca-front/ng/popover2';
import { ScrollBoxComponent } from '@lucca-front/ng/scroll-box';
import { LuSimpleSelectInputComponent } from '@lucca-front/ng/simple-select';
import { SkeletonShapeComponent, SkeletonTextComponent } from '@lucca-front/ng/skeleton';
import { DurationPickerComponent, TimePickerComponent, TimeRangePickerComponent } from '@lucca-front/ng/time';
import { LuToastsComponent } from '@lucca-front/ng/toast';
import { LuTooltipTriggerDirective } from '@lucca-front/ng/tooltip';
import { TreeSelectDirective } from '@lucca-front/ng/tree-select';
import { LuUserPopoverDirective } from '@lucca-front/ng/user-popover';
import { VerticalNavigationItemComponent, VerticalNavigationLinkComponent } from '@lucca-front/ng/vertical-navigation';
import { activateAttributeHosts, AttributeHost } from './attribute-hosts';
import { BoxDisclosureElementComponent } from './box-disclosure';
import { defineElement } from './define-element';
import { CheckboxInputElementComponent, ColorInputElementComponent, RichTextInputElementComponent, TextareaInputElementComponent, TextInputElementComponent } from './ng-model-wrappers';
import { connectFilterBars } from './filter-bar';
import { createDialogApi, DialogHeaderElementComponent } from './dialog';
import { createToastsApi } from './toasts';
import { imagesInterceptor, resolveImages } from './images';
import { provideHostWritesTracking } from './host-writes';
import { pageTemplateRef } from './page-template';
import { userPopoverInterceptor, userPopoverUser } from './user-popover';
import { fakeApiInterceptor, prismeData, provideCurrentIds } from './fake-api';
import { ImpersonationElementComponent } from './impersonation';
import { SegmentedControlTabsElementComponent, SortableListElementComponent, VerticalNavigationElementComponent, VerticalNavigationGroupElementComponent } from './navigation';
import { DataTableElementComponent } from './tables/data-table-element.component';
import { IndexTableElementComponent } from './tables/index-table-element.component';

/**
 * Components rendered by Angular at runtime, keyed by the name used in `window.Prisme`.
 * CSS-only components (`.button`, `.tag`…) are not exposed: prototypes use their HTML markup, as in production. The ones
 * added or reworked in 22.2 (box, card, skeleton…) are, as their markup has several levels.
 */
const ELEMENTS: Record<string, { tagName: string; component: Type<unknown> }> = {
	// Forms
	CheckboxInput: { tagName: 'lu-checkbox-input', component: CheckboxInputElementComponent },
	ColorInput: { tagName: 'lu-color-input', component: ColorInputElementComponent },
	DateInput: { tagName: 'lu-date-input', component: DateInputComponent },
	DateRangeInput: { tagName: 'lu-date-range-input', component: DateRangeInputComponent },
	DurationPicker: { tagName: 'lu-duration-picker', component: DurationPickerComponent },
	FilterBar: { tagName: 'lu-filter-bar', component: FilterBarComponent },
	FilterPill: { tagName: 'lu-filter-pill', component: FilterPillComponent },
	FormField: { tagName: 'lu-form-field', component: FormFieldComponent },
	Listbox: { tagName: 'lu-listbox', component: ListboxComponent },
	ListboxOption: { tagName: 'lu-listbox-option', component: OptionComponent },
	MultiSelect: { tagName: 'lu-multi-select', component: LuMultiSelectInputComponent },
	MultilanguageInput: { tagName: 'lu-multilanguage-input', component: MultilanguageInputComponent },
	PhoneNumberInput: { tagName: 'lu-phone-number-input', component: PhoneNumberInputComponent },
	RichTextInput: { tagName: 'lu-rich-text-input', component: RichTextInputElementComponent },
	SimpleSelect: { tagName: 'lu-simple-select', component: LuSimpleSelectInputComponent },
	TextInput: { tagName: 'lu-text-input', component: TextInputElementComponent },
	TextareaInput: { tagName: 'lu-textarea-input', component: TextareaInputElementComponent },
	TimePicker: { tagName: 'lu-time-picker', component: TimePickerComponent },
	TimeRangePicker: { tagName: 'lu-time-range-picker', component: TimeRangePickerComponent },
	// Files
	FileDropzone: { tagName: 'lu-file-dropzone', component: FileDropzoneComponent },
	FileEntry: { tagName: 'lu-file-entry', component: FileEntryComponent },
	MultiFileUpload: { tagName: 'lu-multi-file-upload', component: MultiFileUploadComponent },
	SingleFileUpload: { tagName: 'lu-single-file-upload', component: SingleFileUploadComponent },
	// Structure and content
	Box: { tagName: 'lu-box', component: BoxComponent },
	BoxDisclosure: { tagName: 'lu-box-disclosure', component: BoxDisclosureElementComponent },
	// With a link or a button carrying `luCardAction`
	Card: { tagName: 'lu-card', component: CardComponent },
	CardWrapper: { tagName: 'lu-card-wrapper', component: CardWrapperComponent },
	EmptyStatePage: { tagName: 'lu-empty-state-page', component: EmptyStatePageComponent },
	EmptyStateSection: { tagName: 'lu-empty-state-section', component: EmptyStateSectionComponent },
	Favorite: { tagName: 'lu-favorite', component: FavoriteComponent },
	Grid: { tagName: 'lu-grid', component: GridComponent },
	GridColumn: { tagName: 'lu-grid-column', component: GridColumnComponent },
	NoValue: { tagName: 'lu-no-value', component: NoValueComponent },
	Ornament: { tagName: 'lu-ornament', component: OrnamentComponent },
	ReadMore: { tagName: 'lu-read-more', component: ReadMoreComponent },
	ScrollBox: { tagName: 'lu-scroll-box', component: ScrollBoxComponent },
	SkeletonShape: { tagName: 'lu-skeleton-shape', component: SkeletonShapeComponent },
	SkeletonText: { tagName: 'lu-skeleton-text', component: SkeletonTextComponent },
	SkipLinks: { tagName: 'lu-skip-links', component: LuSkipLinksComponent },
	// Overlays: opened with `Prisme.dialog` and `Prisme.toasts`
	CalloutPopover: { tagName: 'lu-callout-popover', component: CalloutPopoverComponent },
	Dialog: { tagName: 'lu-dialog', component: DialogComponent },
	DialogContent: { tagName: 'lu-dialog-content', component: DialogContentComponent },
	DialogFooter: { tagName: 'lu-dialog-footer', component: DialogFooterComponent },
	DialogHeader: { tagName: 'lu-dialog-header', component: DialogHeaderElementComponent },
	Toasts: { tagName: 'lu-toasts', component: LuToastsComponent },
	// Dropdown menu, in a `<template>` opened by `luDropdown`
	DropdownDivider: { tagName: 'lu-dropdown-divider', component: DropdownDividerComponent },
	DropdownGroup: { tagName: 'lu-dropdown-group', component: DropdownGroupComponent },
	DropdownItem: { tagName: 'lu-dropdown-item', component: DropdownItemComponent },
	DropdownMenu: { tagName: 'lu-dropdown-menu', component: DropdownMenuComponent },
	// Navigation: users and current user given by the page, see `impersonation.ts`
	Impersonation: { tagName: 'lu-impersonation', component: ImpersonationElementComponent },
	// Rendering their page children in their own template, see `navigation.ts`
	SegmentedControlTabs: { tagName: 'lu-segmented-control-tabs', component: SegmentedControlTabsElementComponent },
	SortableList: { tagName: 'lu-sortable-list', component: SortableListElementComponent },
	// Tables rendering the `<table>` the page writes in them, see `tables/page-table.ts`
	DataTable: { tagName: 'lu-data-table', component: DataTableElementComponent },
	IndexTable: { tagName: 'lu-index-table', component: IndexTableElementComponent },
	Pagination: { tagName: 'lu-pagination', component: PaginationComponent },
	VerticalNavigation: { tagName: 'lu-vertical-navigation', component: VerticalNavigationElementComponent },
	VerticalNavigationGroup: { tagName: 'lu-vertical-navigation-group', component: VerticalNavigationGroupElementComponent },
	VerticalNavigationItem: { tagName: 'lu-vertical-navigation-item', component: VerticalNavigationItemComponent },
};

// The id of a `<template>` of the page, given where Angular expects an `<ng-template>`
const template = (name: string) => ({ name, transform: pageTemplateRef });

/**
 * Directives, and components with an attribute selector, applied to the elements of the page carrying their attribute.
 * Inputs are read from the element's property of the same name, or else its attribute.
 */
const ATTRIBUTE_HOSTS: AttributeHost[] = [
	{
		attribute: 'luTooltip',
		type: LuTooltipTriggerDirective,
		inputs: ['luTooltip', 'id', 'luTooltipEnterDelay', 'luTooltipLeaveDelay', 'luTooltipDisabled', 'luTooltipOnlyForDisplay', 'luTooltipPosition', 'luTooltipWhenEllipsis'],
	},
	{
		attribute: 'luDropdown',
		type: LuDropdownTriggerDirective,
		inputs: [template('luDropdown'), 'luDropdownPosition', 'luDropdownDisabled'],
		outputs: ['luDropdownOnOpen', 'luDropdownOnClose'],
	},
	{ attribute: 'lu-dropdown-action', type: DropdownActionComponent, inputs: ['disabled', 'critical'] },
	{
		attribute: 'luPopover2',
		type: PopoverDirective,
		inputs: [
			template('luPopover2'),
			'luPopoverPosition',
			'luPopoverTrigger',
			'luPopoverOpenDelay',
			'luPopoverCloseDelay',
			'luPopoverDisabled',
			'luPopoverNoCloseButton',
			'luPopoverMaxBlockSize',
			'luPopoverMaxInlineSize',
			'luPopoverBackdrop',
		],
		outputs: ['luPopoverOpened', 'luPopoverClosed'],
	},
	{ attribute: 'luCardAction', type: CardActionDirective },
	{ attribute: 'luVerticalNavigationLink', type: VerticalNavigationLinkComponent, inputs: ['icon', 'disabled'] },
	{ attribute: 'lu-callout-feedback-list', type: CalloutFeedbackListComponent, inputs: ['palette', 'size'] },
	{ attribute: 'lu-callout-feedback-item', type: CalloutFeedbackItemComponent },
	// Directives of the selects, created next to their component
	{
		attribute: 'treeSelect',
		type: TreeSelectDirective,
		sidecar: true,
		requiredInput: 'treeSelect',
		// A bare attribute gives no callback
		inputs: [{ name: 'treeSelect', transform: (value) => (typeof value === 'function' ? value : null) }, 'collapsable', 'parentStandsForChildren'],
	},
	{
		attribute: 'users',
		type: LuCoreSelectUsersDirective,
		sidecar: true,
		inputs: ['displayFormat', 'filters', 'orderBy', 'uniqueOperationIds', 'enableFormerEmployees', 'displayMeOption', 'searchDelimiter'],
	},
	{
		attribute: 'departments',
		type: LuCoreSelectDepartmentsDirective,
		sidecar: true,
		inputs: ['filters', 'uniqueOperationIds', 'searchDelimiter', 'displayMyDepartmentOption'],
	},
	{
		attribute: 'establishments',
		type: LuCoreSelectEstablishmentsDirective,
		sidecar: true,
		inputs: ['filters', 'uniqueOperationIds', 'searchDelimiter', 'displayMyEstablishmentOption'],
	},
	{
		// Publishes `{ legalEntities, establishments }`
		attribute: 'legalEntitiesEstablishments',
		type: LuCoreSelectLegalEntitiesEstablishmentsDirective,
		sidecar: true,
		requiredValidator: luLegalEntityEstablishmentRequired,
		inputs: ['filters', 'operationIds', 'uniqueOperationIds', 'appInstanceId', 'searchDelimiter'],
	},
	{
		// Publishes `{ mode, values }`
		attribute: 'withSelectAll',
		type: LuMultiSelectWithSelectAllDirective,
		sidecar: true,
		requiredValidator: LuMultiSelectionValidators.required,
		// Injects the number of options, which Angular reports as NG0201 only
		requiresOneOf: {
			attributes: ['totalCount', 'users', 'departments', 'establishments'],
			warning: 'withSelectAll needs the number of options: set totalCount on a select given its options, or use it with users, departments or establishments.',
		},
		// A bare attribute gives no callback
		inputs: [{ name: 'withSelectAllDisplayerLabelFn', transform: (value) => (typeof value === 'function' ? value : undefined) }],
	},
	{
		attribute: 'totalCount',
		type: LuCoreSelectTotalCountDirective,
		sidecar: true,
		requiredInput: 'totalCount',
		inputs: [{ name: 'totalCount', transform: (value) => (value === null || value === '' || isNaN(Number(value)) ? null : Number(value)) }],
	},
	{
		attribute: 'luUserPopover',
		type: LuUserPopoverDirective,
		requiredInput: 'luUserPopover',
		inputs: [
			{ name: 'luUserPopover', transform: userPopoverUser },
			{ name: 'luUserPopoverDisabled', transform: booleanAttribute },
		],
	},
];

declare global {
	interface Window {
		Prisme: Record<string, unknown>;
	}
}

// Declared by build.js around the bundle
declare const PRISME_VERSION: string;

// Available to the page scripts right away, to set its data
prismeData();

[localeDe, localeEn, localeEs, localeFr, localeIt, localeNl, localePt, localePl].forEach((locale) => registerLocaleData(locale));

createApplication({
	// Translations and formats follow the page language, like the brand font does
	providers: [
		{ provide: LOCALE_ID, useFactory: () => document.documentElement.lang || 'fr-FR' },
		configureLuDialog(),
		provideLuDialog(),
		provideHostWritesTracking(),
		provideHttpClient(withInterceptors([imagesInterceptor, userPopoverInterceptor, fakeApiInterceptor])),
		provideCurrentIds(),
	],
})
	.then(({ injector }) => {
		Object.assign(window.Prisme, { version: PRISME_VERSION, dialog: createDialogApi(injector), toasts: createToastsApi(injector) });
		activateAttributeHosts(injector, ATTRIBUTE_HOSTS);
		connectFilterBars();
		resolveImages();
		for (const [name, { tagName, component }] of Object.entries(ELEMENTS)) {
			if (!customElements.get(tagName)) {
				defineElement(tagName, component, injector);
			}
			window.Prisme[name] = tagName;
		}
	})
	.catch((error: unknown) => console.error(error));
