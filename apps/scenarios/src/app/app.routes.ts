import { Routes } from '@angular/router';

/**
 * Each scenario page is a lazy loaded feature, as in consuming applications. A top level route with a
 * `title` is listed in the navigation of the app, under that title, which also names the browser tab
 * unless a child route gives a title of its own.
 */
export const routes: Routes = [
	{ path: '', pathMatch: 'full', redirectTo: 'harvests' },
	{
		path: 'harvests',
		title: 'Planning des récoltes',
		loadChildren: () => import('./harvest-planning/harvest-planning.routes').then((m) => m.harvestPlanningRoutes),
	},
	{
		path: 'varieties',
		title: 'Catalogue des variétés',
		loadChildren: () => import('./variety-catalog/variety-catalog.routes').then((m) => m.varietyCatalogRoutes),
	},
	{ path: '**', redirectTo: 'harvests' },
];
