import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ɵinjectSkeletonWidthRandomKey } from '@lucca/prisme/core';

@Component({
	selector: 'lu-skeleton-fancy-box',
	templateUrl: './skeleton-fancy-box.component.html',
	styleUrl: './skeleton-fancy-box.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'[style.--components-skeleton-text-widthRandomKey]': 'skeletonWidthRandomKey',
	},
})
export class SkeletonFancyBoxComponent {
	// Freezes the skeleton widths when the app provides LU_RANDOM
	protected readonly skeletonWidthRandomKey = ɵinjectSkeletonWidthRandomKey();
}
