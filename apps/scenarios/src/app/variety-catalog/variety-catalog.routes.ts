import { ResolveFn, Routes } from '@angular/router';
import { provideCoreSelectCurrentUserId } from '@lucca-front/ng/core-select/user';
import { currentGardenerId } from '../harvest-planning/harvest-planning.data';
import { VarietyCatalogComponent } from './variety-catalog.component';
import { pageFromUrl } from './variety-catalog.filters';

/** A page of the pagination is a history entry of its own: its title names it. */
const catalogTitle: ResolveFn<string> = (route) => {
	const page = pageFromUrl(route.queryParamMap);
	return page > 1 ? `Catalogue des variétés, page ${page}` : 'Catalogue des variétés';
};

export const varietyCatalogRoutes: Routes = [
	{
		path: '',
		providers: [provideCoreSelectCurrentUserId(() => currentGardenerId)],
		title: catalogTitle,
		// The page lives in the query params: the title is resolved again when they change
		runGuardsAndResolvers: 'paramsOrQueryParamsChange',
		component: VarietyCatalogComponent,
	},
];
