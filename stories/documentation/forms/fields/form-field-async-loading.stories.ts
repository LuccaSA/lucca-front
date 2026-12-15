import { Meta, moduleMetadata, StoryObj } from '@storybook/angular-vite';
import { FormFieldComponent, InputDirective } from '@lucca-front/ng/form-field';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { generateInputs } from '../../../helpers/stories';
import { interval, timer } from 'rxjs';
import { map, startWith } from 'rxjs/operators';
import { AsyncPipe } from '@angular/common';

export default {
	title: 'Documentation/Forms/Fields/[Test] Form Field Async Loading',
	component: FormFieldComponent,
	argTypes: {
		rolePresentationLabel: {
			type: 'boolean',
			description: '[Deprecated] Sans remplacement : n’a plus d’effet, un élément <code>label</code> n’accepte aucun rôle.',
			table: { category: 'deprecated 💀', jsDocTags: null },
		},
	},
	decorators: [
		moduleMetadata({
			imports: [FormFieldComponent, InputDirective, BrowserAnimationsModule, FormsModule, ReactiveFormsModule, AsyncPipe],
		}),
	],
	render: (args) => {
		const { label, ...fieldArgs } = args;
		return {
			props: {
				label,
				form: new FormGroup({
					example: new FormControl(null, [Validators.required]),
				}),
				timer$: interval(2000).pipe(
					map(() => true),
					startWith(false),
				),
			},
			template: `
@if(timer$ | async){

<form [formGroup]="form">
	<lu-form-field [label]="label" ${generateInputs(fieldArgs)}>
		<div class="textField">
			<div class="textField-input">
				<textarea
					type="text"
					luInput
					class="textField-input-value"
					formControlName="example"
					placeholder="Placeholder">
				</textarea>
			</div>
		</div>
	</lu-form-field>
</form>
} @else {
Loading...
}`,
		};
	},
} as Meta;

export const Template: StoryObj<FormFieldComponent> = {
	args: {
		label: 'Label',
		hiddenLabel: false,
		inlineMessage: 'Helper Text',
		errorInlineMessage: 'Error helper text',
		inlineMessageState: null,
		tooltip: 'You expected me to be helpful but this is a story!',
		invalid: false,
		counter: null,
		inline: false,
		presentation: false,
		AI: false,
		iconAIalt: '',
		iconAItooltip: '',
		tag: '',
		extraDescribedBy: '',
		rolePresentationLabel: false,
	},
};
