import { ChangeDetectionStrategy, Component, inject, InjectionToken, input, WritableSignal } from '@angular/core';
import { outputToObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { intlInputOptions } from '@lucca-front/ng/core';
import { ɵCoreSelectPanelElement } from '@lucca-front/ng/core-select';
import { OptionComponent as ListboxOptionComponent } from '@lucca-front/ng/listbox';
import { LU_CORE_SELECT_LEGAL_ENTITIES_TRANSLATIONS } from './legal-entities.translate';

export interface ArchivedLegalEntitiesContext {
	includeArchivedLegalEntities: WritableSignal<boolean>;
}

export const ARCHIVED_LEGAL_ENTITIES_CONTEXT = new InjectionToken<ArchivedLegalEntitiesContext>('ArchivedLegalEntitiesContext');

@Component({
	selector: 'lu-core-select-archived-legal-entities',
	styleUrl: './archived-legal-entities.component.scss',
	imports: [FormsModule, ListboxOptionComponent],
	hostDirectives: [ɵCoreSelectPanelElement],
	template: `
		<lu-listbox-option
			checkbox
			[checked]="context.includeArchivedLegalEntities()"
			[hovered]="selectableItem.isHighlighted()"
			[elementId]="selectableItem.idAttribute()"
			(mousedown)="onMouseDown($event)"
		>
			<span class="listboxOption-content-value">{{ intl().includeArchivedLegalEntities }}</span>
		</lu-listbox-option>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LuCoreSelectArchivedLegalEntitiesComponent {
	readonly intl = input(...intlInputOptions(LU_CORE_SELECT_LEGAL_ENTITIES_TRANSLATIONS));
	readonly context = inject(ARCHIVED_LEGAL_ENTITIES_CONTEXT);
	protected readonly selectableItem = inject(ɵCoreSelectPanelElement);

	constructor() {
		this.selectableItem.id.set('select-archived-legal-entities');
		outputToObservable(this.selectableItem.selected)
			.pipe(takeUntilDestroyed())
			.subscribe(() => {
				this.context.includeArchivedLegalEntities.set(!this.context.includeArchivedLegalEntities());
			});
	}

	onMouseDown($event: MouseEvent): void {
		this.context.includeArchivedLegalEntities.set(!this.context.includeArchivedLegalEntities());
		$event.preventDefault();
		$event.stopPropagation();
	}
}
