import { AsyncPipe, DatePipe, NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, Signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { intlInputOptions, IntlParamsPipe } from '@lucca-front/ng/core';
import { DividerComponent } from '@lucca-front/ng/divider';
import { IconComponent } from '@lucca-front/ng/icon';
import { LinkComponent } from '@lucca-front/ng/link';
import { POPOVER_CONFIG } from '@lucca-front/ng/popover2';
import { SkeletonUserPopoverComponent } from '@lucca-front/ng/skeleton';
import { ILuUser, LuDisplayFullname, LuDisplayInitials, luUserDisplay } from '@lucca-front/ng/user';
import { ɵinjectRandomPercent } from '@lucca/prisme/core';
import { BehaviorSubject, catchError, combineLatest, Observable, of, switchMap, tap } from 'rxjs';
import { map, shareReplay } from 'rxjs/operators';
import { LU_POPUP_EMPLOYEE_TRANSLATIONS } from '../../popup-employee.translate';
import { LuUserPopoverStore } from '../../service/user-popover.store';
import { LuUserPopover } from '../../user-popover.model';
import { LU_USER_POPOVER_CUSTOM_CONTENT, LU_USER_POPOVER_USER } from '../../user-popover.providers';
import { IsFutureOrTodayPipe, IsFuturePipe } from '../pipe/is-future.pipe';
import { LeaveEndsDisplayPipe } from '../pipe/leave-ends-display.pipe';

@Component({
	selector: 'lu-user-popover-content',
	templateUrl: './user-popover.component.html',
	styleUrl: './user-popover.component.scss',
	imports: [
		AsyncPipe,
		NgTemplateOutlet,
		DatePipe,
		IntlParamsPipe,
		IsFuturePipe,
		IsFutureOrTodayPipe,
		LeaveEndsDisplayPipe,
		IconComponent,
		LinkComponent,
		SkeletonUserPopoverComponent,
		DividerComponent,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LuUserPopoverComponent {
	luUser = inject<Signal<ILuUser>>(LU_USER_POPOVER_USER);

	customContent = inject(LU_USER_POPOVER_CUSTOM_CONTENT, { optional: true });

	#popoverRef = inject(POPOVER_CONFIG).ref;

	#service = inject(LuUserPopoverStore);

	readonly intl = input(...intlInputOptions(LU_POPUP_EMPLOYEE_TRANSLATIONS));

	readonly #errorImage$ = new BehaviorSubject<boolean>(false);

	readonly #randomPercent = ɵinjectRandomPercent(33, 66);

	skeletonWidths = [this.#randomPercent(), this.#randomPercent(), this.#randomPercent(), this.#randomPercent()];

	public readonly employee$: Observable<LuUserPopover> = toObservable(this.luUser).pipe(
		switchMap((user) =>
			this.#service.get(user.id).pipe(
				catchError(() =>
					of({
						id: user.id,
						firstName: user.firstName,
						lastName: user.lastName,
						leaveEndIsFirstHalfDay: false,
					}),
				),
			),
		),
		tap(() => this.#popoverRef.updatePosition()),
		shareReplay(1),
	);

	public readonly userPictureDisplay$ = combineLatest([this.employee$, this.#errorImage$]).pipe(
		map(([employee, isError]) => {
			if (employee.pictureHref && !isError) {
				return 'img';
			}
			// Without picture nor name (e.g. 404 on a user we only know the id of), display a placeholder
			return luUserDisplay(employee, LuDisplayInitials.firstlast) ? 'initials' : 'placeholder';
		}),
	);

	public readonly userPictureHref$ = this.employee$.pipe(map((employee) => employee.pictureHref));

	public readonly userInitials$ = this.employee$.pipe(
		map((employee) => {
			const initials = luUserDisplay(employee, LuDisplayInitials.firstlast);

			return {
				initials,
				color:
					luUserDisplay(employee, LuDisplayFullname.firstlast)
						.split('')
						.reduce((sum, a) => sum + a.charCodeAt(0), 0) % 360,
			};
		}),
	);

	pictureError() {
		this.#errorImage$.next(true);
	}
}
