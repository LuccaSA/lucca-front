import { Component } from '@angular/core';

const SHARED_IMPORTS = [];

@Component({
	selector: 'app-shared-imports',
	imports: SHARED_IMPORTS,
	template: `
		<lu-index-table>
			<tbody luIndexTableBody>
				<tr luIndexTableRow>
					<td luIndexTableCell>–</td>
				</tr>
			</tbody>
		</lu-index-table>
	`,
})
export class SharedImportsComponent {}
