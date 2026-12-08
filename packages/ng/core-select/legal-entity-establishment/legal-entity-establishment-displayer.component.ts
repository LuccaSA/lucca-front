import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, ViewEncapsulation } from '@angular/core';
import { intlInputOptions } from '@lucca-front/ng/core';
import { ILuOptionContext, LU_OPTION_CONTEXT } from '@lucca-front/ng/core-select';
import { IconComponent } from '@lucca-front/ng/icon';
import { LU_CORE_SELECT_LEGAL_ENTITY_ESTABLISHMENT_TRANSLATIONS } from './legal-entity-establishment.translate';
import { LuLegalEntityEstablishmentOption, luIsLegalEntityOption, luLegalEntityEstablishmentLabel } from './models';

/**
 * Renders a selected value in the input. A legal entity carries a leading icon and an establishment
 * does not: nothing else in a chip says which of the two levels it stands for, and the two behave
 * differently — one is a rule, the other an element.
 *
 * Set as the select's `valueTpl`, which only the chips read: the option rows keep the plain name,
 * their nesting already telling the levels apart.
 */
@Component({
	selector: 'lu-legal-entity-establishment-displayer',
	imports: [AsyncPipe, IconComponent],
	template: `@if (context.option$ | async; as option) {
		@if (isLegalEntity(option)) {
			<!-- The icon is decorative, so the distinction is spelled out for screen readers instead.
			It sits in the line of the label, which the chip truncates: an inline-flex host left on the
			baseline rides above the text and grows the line, so it is aligned the way an inline icon is -->
			<lu-icon class="pr-u-verticalAlignTextBottom" icon="buildingCompany" [alt]="intl().legalEntity" />
		}
		{{ label(option) }}
	}`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	encapsulation: ViewEncapsulation.None,
})
export class LuLegalEntityEstablishmentDisplayerComponent {
	readonly context = inject<ILuOptionContext<LuLegalEntityEstablishmentOption>>(LU_OPTION_CONTEXT);

	readonly intl = input(...intlInputOptions(LU_CORE_SELECT_LEGAL_ENTITY_ESTABLISHMENT_TRANSLATIONS));

	protected readonly isLegalEntity = luIsLegalEntityOption;

	protected readonly label = luLegalEntityEstablishmentLabel;
}
