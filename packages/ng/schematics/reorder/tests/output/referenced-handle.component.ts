import { CdkDrag, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { ButtonComponent } from '@lucca-front/ng/button';
import { IconComponent } from '@lucca-front/ng/icon';
import { LuTooltipTriggerDirective } from '@lucca-front/ng/tooltip';
import { ReorderDirective, ReorderEvent, ReorderItemLabelDirective } from '@lucca-front/ng/reorder';

@Component({
	selector: 'app-referenced-handle',
	imports: [CdkDropList, CdkDrag, CdkDragHandle, ButtonComponent, IconComponent, LuTooltipTriggerDirective, NgTemplateOutlet, ReorderDirective, ReorderItemLabelDirective],
	template: `
		<ul cdkDropList luReorder (luReorder)="drop($event)">
			@for (item of items; track item) {
				<!-- TODO: add <lu-reorder-handle /> -->
				<li cdkDrag [luReorderItemLabel]="item" (cdkDragStarted)="tooltip.requestClose()">
					{{ item }}
					<button type="button" luButton="ghost" cdkDragHandle luTooltip="Move" #tooltip="luTooltip">
						<lu-icon icon="dotsDrag" />
					</button>
				</li>
			}
		</ul>
		<ul cdkDropList luReorder (luReorder)="drop($event)">
			@for (item of items; track item) {
				<!-- TODO: add <lu-reorder-handle /> -->
				<li cdkDrag [luReorderItemLabel]="item">
					{{ item }}
					<button type="button" luButton="ghost" cdkDragHandle>
						<lu-icon icon="dotsDrag" />
						<ng-template #moveHint>Move {{ item }}</ng-template>
					</button>
					<ng-container [ngTemplateOutlet]="moveHint" />
				</li>
			}
		</ul>
	`,
})
export class ReferencedHandleComponent {
	items = ['Carrot', 'Leek', 'Turnip'];

	drop(event: ReorderEvent<string[]>): void {
		moveItemInArray(this.items, event.previousIndex, event.currentIndex);
	}
}
