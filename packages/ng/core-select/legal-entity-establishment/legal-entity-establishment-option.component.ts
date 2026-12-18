import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ILuOptionContext, LU_OPTION_CONTEXT } from '@lucca-front/ng/core-select';
import { LuLegalEntityEstablishmentOption, luLegalEntityEstablishmentLabel } from './models';

/**
 * Renders an option row with the label the API gives it: `legalName` for a legal entity, `name` for
 * an establishment. The default renderer only reads `name`, which would leave the legal entities blank.
 */
@Component({
	selector: 'lu-legal-entity-establishment-option',
	imports: [AsyncPipe],
	template: `
		@if (context.option$ | async; as option) {
			<!-- Wrapped so the template indentation doesn't add spaces around the label -->
			<span>{{ label(option) }}</span>
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LuLegalEntityEstablishmentOptionComponent {
	protected readonly context = inject<ILuOptionContext<LuLegalEntityEstablishmentOption>>(LU_OPTION_CONTEXT);

	protected readonly label = luLegalEntityEstablishmentLabel;
}
