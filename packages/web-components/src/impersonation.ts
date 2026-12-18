import { ChangeDetectionStrategy, Component, computed, effect, inject, input, model, numberAttribute, output } from '@angular/core';
import { luBooleanAttribute } from '@lucca-front/ng/core';
import { ɵLU_CORE_SELECT_CURRENT_USER_ID } from '@lucca-front/ng/core-select/user';
import { ImpersonationComponent } from '@lucca-front/ng/impersonation';
import { ILuUser } from '@lucca-front/ng/user';
import { prismeData, PrismeUser } from './fake-api';

/**
 * `lu-impersonation` loads its users from the users API, and its current user from a token: prototypes have no API,
 * so this wrapper takes them from `Prisme.data`, or as its own `users` and `currentUserId`, and renders the real
 * component. Users given to it are served to the users selects too, see `fake-api.ts`.
 */
@Component({
	selector: 'lu-web-components-impersonation',
	imports: [ImpersonationComponent],
	// Angular Elements creates the template before setting the inputs: the condition, evaluated once they are set, delays
	// the component injecting `currentUserId`
	template: `
		@if (userId() !== undefined) {
			<lu-impersonation [(selectedUser)]="selectedUser" [enableFormerEmployees]="enableFormerEmployees()" (clear)="clear.emit()" />
		}
	`,
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		style: 'display: contents',
	},
	providers: [{ provide: ɵLU_CORE_SELECT_CURRENT_USER_ID, useFactory: () => inject(ImpersonationElementComponent).userId() }],
})
export class ImpersonationElementComponent {
	/**
	 * Users to choose from, served in place of the users API. `Prisme.data.users` by default
	 */
	readonly users = input<readonly PrismeUser[]>();

	/**
	 * Id of the connected user, shown first as "me". `Prisme.data.currentUserId` by default
	 */
	readonly currentUserId = input<number | undefined, unknown>(undefined, { transform: (value) => (value == null ? undefined : numberAttribute(value)) });

	readonly userId = computed(() => this.currentUserId() ?? prismeData().currentUserId);

	/**
	 * Impersonated user, the connected user by default
	 */
	readonly selectedUser = model<ILuUser>();

	/**
	 * Shows the toggle including former employees
	 */
	readonly enableFormerEmployees = input(false, { transform: luBooleanAttribute });

	/**
	 * Emitted when the clear button is clicked, to stop the impersonation
	 */
	readonly clear = output<void>();

	constructor() {
		effect(() => {
			const users = this.users();
			if (users) {
				prismeData().users = users;
			}
			if (!this.selectedUser()) {
				this.selectedUser.set(prismeData().users?.find(({ id }) => id === this.userId()));
			}
		});
	}
}
