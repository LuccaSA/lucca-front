import { HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { ILuUser } from '@lucca-front/ng/user';
import { of } from 'rxjs';

// Users given to the page triggers, also holding the card data (`jobTitle`, `userDepartment`…)
const users = new Map<number, ILuUser>();

/**
 * Prototypes have no API: the user popover card loads the data of the user given to its trigger instead.
 */
export const userPopoverInterceptor: HttpInterceptorFn = (request, next) => {
	const id = /\/work-locations\/api\/employee-profile-card\/(\d+)$/.exec(request.url)?.[1];
	const user = id ? users.get(Number(id)) : undefined;
	return user ? of(new HttpResponse({ status: 200, body: user })) : next(request);
};

/**
 * The user given to a `luUserPopover` trigger, as a property or as JSON in the attribute, kept for the card.
 */
export function userPopoverUser(value: unknown): ILuUser | null {
	const user = typeof value === 'string' ? (JSON.parse(value || 'null') as ILuUser | null) : (value as ILuUser | null);
	if (user) {
		users.set(user.id, user);
	}
	return user;
}
