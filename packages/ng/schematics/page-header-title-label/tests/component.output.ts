import { Component } from '@angular/core';

@Component({
	selector: 'app-header',
	template: `
		<header class="pageHeader">
			<div class="pageHeader-content">
				<div class="pageHeader-content-title">
					<div class="pageHeader-content-title-label">
						<h1 class="pr-u-margin0 pageHeader-content-title-content">Title</h1>
					</div>
				</div>
			</div>
		</header>
	`,
})
export class HeaderComponent {}
