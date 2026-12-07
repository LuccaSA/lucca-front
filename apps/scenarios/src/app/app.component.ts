import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AppLayoutComponent } from '@lucca-front/ng/app-layout';
import { VerticalNavigationComponent, VerticalNavigationItemComponent, VerticalNavigationLinkComponent } from '@lucca-front/ng/vertical-navigation';
import { routes } from './app.routes';

/** A scenario page, as the navigation of the app lists it. */
interface ScenarioPage {
	path: string;
	title: string;
}

/**
 * Shell of the app: the scenario pages, laid out as in a consuming application, with a side navigation
 * that serves as the sitemap of the app.
 */
@Component({
	selector: 'app-root',
	templateUrl: './app.component.html',
	imports: [RouterOutlet, RouterLink, RouterLinkActive, AppLayoutComponent, VerticalNavigationComponent, VerticalNavigationItemComponent, VerticalNavigationLinkComponent],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
	/** Built from the route config, so that a new scenario page shows up in the navigation as soon as it has a route */
	readonly pages: readonly ScenarioPage[] = routes.flatMap(({ path, title }) => (path && typeof title === 'string' ? [{ path: `/${path}`, title }] : []));
}
