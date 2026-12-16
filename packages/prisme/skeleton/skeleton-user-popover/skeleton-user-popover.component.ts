import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ɵinjectSkeletonWidthRandomKey } from '@lucca/prisme/core';

@Component({
	selector: 'lu-skeleton-user-popover',
	templateUrl: './skeleton-user-popover.component.html',
	styleUrl: './skeleton-user-popover.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.--components-skeleton-text-widthRandomKey]': 'skeletonWidthRandomKey',
	},
})
export class SkeletonUserPopoverComponent {
	// Freezes the skeleton widths when the app provides LU_RANDOM
	protected readonly skeletonWidthRandomKey = ɵinjectSkeletonWidthRandomKey();
}
