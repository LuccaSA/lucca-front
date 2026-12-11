import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LuSkipLinksComponent } from '@lucca-front/ng/a11y';
import { AppLayoutComponent } from '@lucca-front/ng/app-layout';
import { routes } from './app.routes';
import { BannerComponent } from './banner/banner.component';

/** A scenario page, as the navigation of the app lists it. */
interface ScenarioPage {
	path: string;
	title: string;
}

/**
 * Shell of the app: the scenario pages, laid out as in a consuming application, under the banner of Lucca
 * applications and with their side navigation, which serves as the sitemap of the app.
 */
@Component({
	selector: 'app-root',
	templateUrl: './app.component.html',
	imports: [RouterOutlet, RouterLink, RouterLinkActive, AppLayoutComponent, LuSkipLinksComponent, BannerComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
	/** Built from the route config, so that a new scenario page shows up in the navigation as soon as it has a route */
	readonly pages: readonly ScenarioPage[] = routes.flatMap(({ path, title }) => (path && typeof title === 'string' ? [{ path: `/${path}`, title }] : []));

	/** On small screens, the navigation is folded behind its menu button */
	readonly menuOpened = signal(false);
}
