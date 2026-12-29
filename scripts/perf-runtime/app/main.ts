// Application measured by scripts/perf-runtime/measure.mjs, compiled against each version of the built packages:
// only use inputs that exist in both.
import { registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { ChangeDetectionStrategy, Component, inject, LOCALE_ID, provideZoneChangeDetection, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { bootstrapApplication } from '@angular/platform-browser';
import { ButtonComponent } from '@lucca-front/ng/button';
import { DataTableBodyComponent, DataTableComponent, DataTableHeadComponent, DataTableRowCellComponent, DataTableRowCellHeaderComponent, DataTableRowComponent } from '@lucca-front/ng/data-table';
import { DateInputComponent } from '@lucca-front/ng/date2';
import {
	configureLuDialog,
	DialogComponent,
	DialogContentComponent,
	DialogDismissDirective,
	DialogFooterComponent,
	DialogHeaderComponent,
	LuDialogService,
	provideLuDialog,
} from '@lucca-front/ng/dialog';
import { FormFieldComponent } from '@lucca-front/ng/form-field';
import { TextInputComponent } from '@lucca-front/ng/forms';
import { LuMultiSelectInputComponent } from '@lucca-front/ng/multi-select';
import { LuSimpleSelectInputComponent } from '@lucca-front/ng/simple-select';

registerLocaleData(localeFr);

interface Item {
	id: number;
	name: string;
}

const items = (count: number, prefix: string): Item[] => Array.from({ length: count }, (_, id) => ({ id, name: `${prefix} ${id}` }));

@Component({
	selector: 'app-dialog',
	imports: [ButtonComponent, DialogComponent, DialogContentComponent, DialogDismissDirective, DialogFooterComponent, DialogHeaderComponent, FormFieldComponent, FormsModule, TextInputComponent],
	template: `
		<lu-dialog>
			<lu-dialog-header><h1>Dialog</h1></lu-dialog-header>
			<lu-dialog-content>
				@for (field of fields; track field.id) {
					<lu-form-field [label]="field.name"><lu-text-input [ngModel]="field.name" /></lu-form-field>
				}
			</lu-dialog-content>
			<lu-dialog-footer>
				<div class="footer-actions"><button type="button" luButton luDialogDismiss id="dismiss">Close</button></div>
			</lu-dialog-footer>
		</lu-dialog>
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class BenchDialogComponent {
	readonly fields = items(10, 'Field');
}

@Component({
	selector: 'app-root',
	imports: [
		DataTableBodyComponent,
		DataTableComponent,
		DataTableHeadComponent,
		DataTableRowCellComponent,
		DataTableRowCellHeaderComponent,
		DataTableRowComponent,
		DateInputComponent,
		FormFieldComponent,
		FormsModule,
		LuMultiSelectInputComponent,
		LuSimpleSelectInputComponent,
		TextInputComponent,
	],
	providers: [provideLuDialog()],
	template: `
		<button type="button" id="toggle" (click)="shown.set(!shown())">Toggle</button>
		<button type="button" id="update" (click)="update()">Update</button>
		<button type="button" id="open-dialog" (click)="openDialog()">Open</button>

		@if (shown()) {
			@switch (scene) {
				@case ('form') {
					@for (field of fields; track field.id) {
						<lu-form-field [label]="field.name"><lu-text-input [ngModel]="field.name" /></lu-form-field>
						<lu-form-field [label]="field.name"><lu-simple-select [options]="options" [ngModel]="options[0]" /></lu-form-field>
						<lu-form-field [label]="field.name"><lu-date-input [ngModel]="date" /></lu-form-field>
					}
				}
				@case ('data-table') {
					<lu-data-table>
						<thead luDataTableHead>
							<tr luDataTableRow>
								@for (column of columns; track column.id) {
									<th luDataTableCell>{{ column.name }}</th>
								}
							</tr>
						</thead>
						<tbody luDataTableBody>
							@for (row of rows(); track row.id) {
								<tr luDataTableRow>
									@for (column of columns; track column.id) {
										<td luDataTableCell>{{ row.name }} · {{ column.id }}</td>
									}
								</tr>
							}
						</tbody>
					</lu-data-table>
				}
				@case ('simple-select') {
					<lu-form-field label="Select"><lu-simple-select [options]="options" [ngModel]="options[0]" /></lu-form-field>
				}
				@case ('multi-select') {
					<lu-form-field label="Select"><lu-multi-select [options]="options" [ngModel]="selected" /></lu-form-field>
				}
				@case ('date') {
					<lu-form-field label="Date"><lu-date-input [ngModel]="date" /></lu-form-field>
				}
			}
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
})
class AppComponent {
	readonly #dialog = inject(LuDialogService);

	readonly scene = new URLSearchParams(location.search).get('scene');
	/** Scenes that measure their own rendering start hidden */
	readonly shown = signal(!new URLSearchParams(location.search).has('hidden'));

	readonly fields = items(20, 'Field');
	readonly columns = items(6, 'Column');
	readonly options = items(150, 'Option');
	readonly selected = this.options.slice(0, 30);
	// A fixed day: the calendar must render the same month whenever it is measured
	readonly date = new Date(2026, 5, 15);
	readonly rows = signal(items(200, 'Row'));
	#version = 0;

	update(): void {
		this.#version++;
		this.rows.update((rows) => rows.map(({ id }) => ({ id, name: `Row ${id} v${this.#version}` })));
	}

	openDialog(): void {
		this.#dialog.open({ content: BenchDialogComponent });
	}
}

bootstrapApplication(AppComponent, {
	providers: [provideZoneChangeDetection({ eventCoalescing: true }), configureLuDialog(), { provide: LOCALE_ID, useValue: 'fr-FR' }],
}).catch((error: unknown) => console.error(error));
