import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonComponent } from '@lucca-front/ng/button';
import { CDN_URL } from '@lucca-front/ng/core';
import { IconComponent } from '@lucca-front/ng/icon';
import { LuUserPictureComponent, LuUserPictureUserInput } from '@lucca-front/ng/user';

/**
 * Banner of Lucca applications, which Lucca Front has no component for: its layout is written again in the
 * stylesheet of this component, around Lucca Front components. It shows what the banner of every application
 * shows, the logo, the current app and the signed in user, without the menus it opens.
 */
@Component({
	selector: 'app-banner',
	templateUrl: './banner.component.html',
	styleUrl: './banner.component.scss',
	imports: [RouterLink, ButtonComponent, IconComponent, LuUserPictureComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BannerComponent {
	readonly logoUrl = `${CDN_URL}/lucca-xp/banner/lucca-home.svg`;

	/** Fictional user, signed in to the app */
	readonly user: LuUserPictureUserInput = { firstName: 'Capucine', lastName: 'Coquelicot' };
}
