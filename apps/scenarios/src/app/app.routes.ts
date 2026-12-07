import { Routes } from '@angular/router';

/**
 * Each scenario page is a lazy loaded feature, as in consuming applications. A top level route with a
 * `title` is listed in the navigation of the app, under that title, which also names the browser tab.
 */
export const routes: Routes = [
	{ path: '', pathMatch: 'full', redirectTo: 'harvests' },
	{
		path: 'harvests',
		title: 'Planning des récoltes',
		loadChildren: () => import('./harvest-planning/harvest-planning.routes').then((m) => m.harvestPlanningRoutes),
	},
	{ path: '**', redirectTo: 'harvests' },
];
