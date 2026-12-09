import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { Component } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { IconComponent } from '@lucca-front/ng/icon';
import { LuTooltipTriggerDirective } from '@lucca-front/ng/tooltip';

@Component({
	selector: 'app-referenced-handle',
	imports: [CdkDropList, CdkDrag, CdkDragHandle, ButtonComponent, IconComponent, LuTooltipTriggerDirective],
	template: `
		<ul cdkDropList (cdkDropListDropped)="drop($event)">
			@for (item of items; track item) {
				<li cdkDrag [luReorderItemLabel]="item" (cdkDragStarted)="tooltip.requestClose()">
					{{ item }}
					<button type="button" luButton="ghost" cdkDragHandle luTooltip="Move" #tooltip="luTooltip">
						<lu-icon icon="dotsDrag" />
					</button>
				</li>
			}
		</ul>
	`,
})
export class ReferencedHandleComponent {
	items = ['Carrot', 'Leek', 'Turnip'];

	drop(event: CdkDragDrop<string[]>): void {
		moveItemInArray(this.items, event.previousIndex, event.currentIndex);
	}
}
