import { ChangeDetectionStrategy, Component, LOCALE_ID } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DateButtonComponent } from '@lucca-front/ng/date2';
import { applicationConfig, Meta } from '@storybook/angular-vite';

@Component({
	selector: 'date-button-stories',
	templateUrl: './date-button.stories.html',
	imports: [DateButtonComponent, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class DateButtonStory {
	date = new Date(2024, 8, 16);
	pastDate = new Date(2024, 8, 30);
}

export default {
	title: 'QA/DateButton',
	component: DateButtonStory,
	decorators: [
		applicationConfig({
			providers: [{ provide: LOCALE_ID, useValue: 'en-US' }],
		}),
	],
} as Meta;

export const Basic = {};
