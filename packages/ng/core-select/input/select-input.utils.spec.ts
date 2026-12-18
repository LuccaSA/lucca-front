import { fakeAsync, tick } from '@angular/core/testing';
import type { Mock } from 'vitest';
import { BehaviorSubject, delay, EMPTY, Observable, of, ReplaySubject, Subject, throwError } from 'rxjs';
import { SelectDataSource, SelectDataSourcePage } from '../select.model';
import { buildOptionsFromDataSource, BuildOptionsFromDataSourceDeps } from './select-input.utils';

interface TestOption {
	id: number;
	name: string;
}

function createDeps(): {
	nextPage$: Subject<void>;
	clue$: Subject<string | null>;
	isPanelOpen$: BehaviorSubject<boolean>;
	setLoading: Mock;
	deps: BuildOptionsFromDataSourceDeps;
} {
	const nextPage$ = new Subject<void>();
	const clue$ = new Subject<string | null>();
	const isPanelOpen$ = new BehaviorSubject<boolean>(false);
	const setLoading = vi.fn();
	return { nextPage$, clue$, isPanelOpen$, setLoading, deps: { nextPage$, clue$, isPanelOpen$, setLoading } };
}

function createDs(pages: TestOption[][]): SelectDataSource<TestOption> & { getOptions: Mock; reset: Mock } {
	let callIndex = 0;
	return {
		getOptions: vi.fn(() => of(pages[callIndex++] ?? [])),
		reset: vi.fn(),
	};
}

describe('buildOptionsFromDataSource', () => {
	it('should emit empty array when panel is closed', fakeAsync(() => {
		const { deps } = createDeps();
		const ds = createDs([]);
		const emitted: (readonly TestOption[])[] = [];

		const sub = buildOptionsFromDataSource(ds, deps).subscribe((options: TestOption[]) => emitted.push(options));
		tick();

		expect(emitted).toEqual([[]]); // BehaviorSubject immediately emits false → of([])
		expect(ds.getOptions).not.toHaveBeenCalled();

		sub.unsubscribe();
	}));

	it('should emit options when panel opens and clue emits', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$ } = createDeps();
		const ds = createDs([[{ id: 1, name: 'Option A' }]]);
		const emitted: (readonly TestOption[])[] = [];

		const sub = buildOptionsFromDataSource(ds, deps).subscribe((options: TestOption[]) => emitted.push(options));

		isPanelOpen$.next(true);
		clue$.next('');
		tick();

		expect(emitted[emitted.length - 1]).toEqual([{ id: 1, name: 'Option A' }]);

		sub.unsubscribe();
	}));

	it('should emit empty array when panel closes after being open', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$ } = createDeps();
		const ds = createDs([[{ id: 1, name: 'Option A' }]]);
		const emitted: (readonly TestOption[])[] = [];

		const sub = buildOptionsFromDataSource(ds, deps).subscribe((options: TestOption[]) => emitted.push(options));

		isPanelOpen$.next(true);
		clue$.next('');
		tick();

		isPanelOpen$.next(false);
		tick();

		expect(emitted[emitted.length - 1]).toEqual([]);

		sub.unsubscribe();
	}));

	it('should call ds.reset on each clue change', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$ } = createDeps();
		const ds = createDs([[{ id: 1, name: 'A' }], [{ id: 2, name: 'B' }]]);

		const sub = buildOptionsFromDataSource(ds, deps).subscribe();

		isPanelOpen$.next(true);
		clue$.next('');
		tick();

		clue$.next('test');
		tick();

		expect(ds.reset).toHaveBeenCalledTimes(2);

		sub.unsubscribe();
	}));

	it('should accumulate options across pages', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$, nextPage$ } = createDeps();
		const ds = createDs([
			[{ id: 1, name: 'Page 0' }],
			[{ id: 2, name: 'Page 1' }],
			[], // two empty pages to stop pagination
			[],
		]);
		const emitted: (readonly TestOption[])[] = [];

		const sub = buildOptionsFromDataSource(ds, deps).subscribe((options: TestOption[]) => emitted.push(options));

		isPanelOpen$.next(true);
		clue$.next('');
		tick();

		nextPage$.next();
		tick();

		expect(emitted[emitted.length - 1]).toEqual([
			{ id: 1, name: 'Page 0' },
			{ id: 2, name: 'Page 1' },
		]);

		sub.unsubscribe();
	}));

	it('should stop fetching when two consecutive empty pages are received', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$, nextPage$ } = createDeps();
		const ds = createDs([
			[{ id: 1, name: 'Page 0' }], // page 0: data
			[], // page 1: empty
			[], // page 2: empty → triggers takeWhile stop
			[{ id: 999, name: 'Should never be called' }],
		]);

		const sub = buildOptionsFromDataSource(ds, deps).subscribe();

		isPanelOpen$.next(true);
		clue$.next('');
		tick(); // page 0

		nextPage$.next(); // page 1
		tick();

		nextPage$.next(); // page 2 — triggers takeWhile
		tick();

		nextPage$.next(); // would be page 3, but stream already completed
		tick();

		// pages 0, 1, 2 called; page 3 not called
		expect(ds.getOptions).toHaveBeenCalledTimes(3);

		sub.unsubscribe();
	}));

	it('should not debounce empty clue even when clueDebounceMs is set', fakeAsync(() => {
		const debounceMs = 300;
		const { deps, isPanelOpen$, clue$ } = createDeps();
		const ds: SelectDataSource<TestOption> & { getOptions: Mock } = {
			getOptions: vi.fn(() => of([{ id: 1, name: 'A' }])),
			clueDebounceMs: debounceMs,
		};

		const sub = buildOptionsFromDataSource(ds, deps).subscribe();

		isPanelOpen$.next(true);
		clue$.next(''); // empty clue: should NOT be debounced
		tick(0); // no timer advance needed

		expect(ds.getOptions).toHaveBeenCalledWith({ clue: '', page: 0 });

		sub.unsubscribe();
		tick(debounceMs); // flush any pending timers
	}));

	it('should debounce non-empty clue when clueDebounceMs is set', fakeAsync(() => {
		const debounceMs = 300;
		const { deps, isPanelOpen$, clue$ } = createDeps();
		const ds: SelectDataSource<TestOption> & { getOptions: Mock } = {
			getOptions: vi.fn(() => of([{ id: 1, name: 'A' }])),
			clueDebounceMs: debounceMs,
		};

		const sub = buildOptionsFromDataSource(ds, deps).subscribe();

		isPanelOpen$.next(true);
		clue$.next('test');

		tick(debounceMs - 1);
		expect(ds.getOptions).not.toHaveBeenCalled();

		tick(1);
		expect(ds.getOptions).toHaveBeenCalledWith({ clue: 'test', page: 0 });

		sub.unsubscribe();
		tick(debounceMs); // flush any pending timers
	}));

	it('should return empty array on getOptions error', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$ } = createDeps();
		const ds: SelectDataSource<TestOption> = {
			getOptions: vi.fn(() => throwError(() => new Error('API error'))),
		};
		const emitted: (readonly TestOption[])[] = [];

		const sub = buildOptionsFromDataSource(ds, deps).subscribe((options) => emitted.push(options));

		isPanelOpen$.next(true);
		clue$.next('');
		tick();

		expect(emitted[emitted.length - 1]).toEqual([]);

		sub.unsubscribe();
	}));

	it('should set loading to true when fetching and false when done', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$, setLoading } = createDeps();
		const ds = createDs([[{ id: 1, name: 'A' }]]);

		const sub = buildOptionsFromDataSource(ds, deps).subscribe();

		isPanelOpen$.next(true);
		clue$.next('');
		tick();

		expect(setLoading).toHaveBeenCalledWith(true);
		expect(setLoading).toHaveBeenCalledWith(false);
		const calls = setLoading.mock.calls.map(([v]: [boolean]) => v);
		// loading ends as false
		expect(calls[calls.length - 1]).toBe(false);

		sub.unsubscribe();
	}));

	it('should reset accumulated options when clue changes', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$ } = createDeps();
		const ds: SelectDataSource<TestOption> & { getOptions: Mock } = {
			getOptions: vi
				.fn()
				.mockReturnValueOnce(of([{ id: 1, name: 'First clue result' }]))
				.mockReturnValueOnce(of([{ id: 2, name: 'Second clue result' }])),
		};
		const emitted: (readonly TestOption[])[] = [];

		const sub = buildOptionsFromDataSource(ds, deps).subscribe((options: TestOption[]) => emitted.push(options));

		isPanelOpen$.next(true);
		clue$.next('');
		tick();
		expect(emitted[emitted.length - 1]).toEqual([{ id: 1, name: 'First clue result' }]);

		clue$.next('test');
		tick();
		// new clue: only second result, not accumulated with first
		expect(emitted[emitted.length - 1]).toEqual([{ id: 2, name: 'Second clue result' }]);

		sub.unsubscribe();
	}));

	it('should fall back to accumulated options when transformOptions fails', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$ } = createDeps();
		const ds: SelectDataSource<TestOption> = {
			getOptions: () => of([{ id: 1, name: 'A' }]),
			transformOptions: () => throwError(() => new Error('Additional information error')),
		};
		const emitted: (readonly TestOption[])[] = [];
		let errored = false;

		const sub = buildOptionsFromDataSource(ds, deps).subscribe({
			next: (options) => emitted.push(options),
			error: () => (errored = true),
		});

		isPanelOpen$.next(true);
		clue$.next('');
		tick();

		expect(errored).toBe(false);
		expect(emitted[emitted.length - 1]).toEqual([{ id: 1, name: 'A' }]);

		sub.unsubscribe();
	}));

	it('should fall back to accumulated options when transformOptions throws synchronously', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$ } = createDeps();
		const ds: SelectDataSource<TestOption> = {
			getOptions: () => of([{ id: 1, name: 'A' }]),
			transformOptions: () => {
				throw new Error('Additional information error');
			},
		};
		const emitted: (readonly TestOption[])[] = [];
		let errored = false;

		const sub = buildOptionsFromDataSource(ds, deps).subscribe({
			next: (options) => emitted.push(options),
			error: () => (errored = true),
		});

		isPanelOpen$.next(true);
		clue$.next('');
		tick();

		expect(errored).toBe(false);
		expect(emitted[emitted.length - 1]).toEqual([{ id: 1, name: 'A' }]);

		sub.unsubscribe();
	}));

	it('should keep loading next pages after a transformOptions failure', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$, nextPage$ } = createDeps();
		let transformCall = 0;
		const ds: SelectDataSource<TestOption> = {
			getOptions: ({ page }) => of([{ id: page, name: `Page ${page}` }]),
			transformOptions: (options) => (transformCall++ === 0 ? throwError(() => new Error('Additional information error')) : of(options)),
		};
		const emitted: (readonly TestOption[])[] = [];

		const sub = buildOptionsFromDataSource(ds, deps).subscribe((options) => emitted.push(options));

		isPanelOpen$.next(true);
		clue$.next('');
		tick();
		expect(emitted[emitted.length - 1]).toEqual([{ id: 0, name: 'Page 0' }]);

		nextPage$.next();
		tick();
		expect(emitted[emitted.length - 1]).toEqual([
			{ id: 0, name: 'Page 0' },
			{ id: 1, name: 'Page 1' },
		]);

		sub.unsubscribe();
	}));

	it('should pass clue and page number to getOptions', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$, nextPage$ } = createDeps();
		const ds: SelectDataSource<TestOption> & { getOptions: Mock } = {
			getOptions: vi
				.fn()
				.mockReturnValueOnce(of([{ id: 1, name: 'A' }]))
				.mockReturnValueOnce(of([{ id: 2, name: 'B' }]))
				.mockReturnValue(of([])),
		};

		const sub = buildOptionsFromDataSource(ds, deps).subscribe();

		isPanelOpen$.next(true);
		clue$.next('hello');
		tick();

		nextPage$.next();
		tick();

		expect(ds.getOptions).toHaveBeenNthCalledWith(1, { clue: 'hello', page: 0 });
		expect(ds.getOptions).toHaveBeenNthCalledWith(2, { clue: 'hello', page: 1 });

		sub.unsubscribe();
	}));

	it('should ask for a single page when the panel asks twice while a page is still loading', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$, nextPage$ } = createDeps();
		const ds: SelectDataSource<TestOption> & { getOptions: Mock } = {
			getOptions: vi.fn(({ page }) => of([{ id: page, name: `Page ${page}` }]).pipe(delay(10))),
		};
		const emitted: (readonly TestOption[])[] = [];

		const sub = buildOptionsFromDataSource(ds, deps).subscribe((options) => emitted.push(options));

		isPanelOpen$.next(true);
		clue$.next('');
		tick(10);

		// Firefox emits several scroll events at the bottom of the panel where Chrome emits one
		nextPage$.next();
		nextPage$.next();
		tick(10);

		expect(ds.getOptions).toHaveBeenCalledTimes(2);
		expect(emitted[emitted.length - 1]).toEqual([
			{ id: 0, name: 'Page 0' },
			{ id: 1, name: 'Page 1' },
		]);

		sub.unsubscribe();
	}));

	it('should keep paginating when a page answers right after an empty one', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$, nextPage$ } = createDeps();
		const pages: TestOption[][] = [[{ id: 0, name: 'Page 0' }], [], [{ id: 2, name: 'Page 2' }]];
		const ds: SelectDataSource<TestOption> = {
			getOptions: ({ page }) => of(pages[page] ?? []).pipe(delay(10)),
		};
		const emitted: (readonly TestOption[])[] = [];

		const sub = buildOptionsFromDataSource(ds, deps).subscribe((options) => emitted.push(options));

		isPanelOpen$.next(true);
		clue$.next('');
		tick(10);

		nextPage$.next(); // page 1: empty
		tick(10);

		nextPage$.next(); // page 2: still loading, must not count as a second empty page
		tick(10);

		expect(emitted[emitted.length - 1]).toEqual([
			{ id: 0, name: 'Page 0' },
			{ id: 2, name: 'Page 2' },
		]);

		sub.unsubscribe();
	}));

	it('should ask for the next page once when a page keeps refreshing itself', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$, nextPage$ } = createDeps();
		const page0$ = new ReplaySubject<readonly TestOption[]>(1);
		const ds: SelectDataSource<TestOption> & { getOptions: Mock } = {
			getOptions: vi.fn(({ page }) => (page === 0 ? page0$ : of([{ id: page, name: `Page ${page}` }]))),
		};
		const emitted: (readonly TestOption[])[] = [];

		const sub = buildOptionsFromDataSource(ds, deps).subscribe((options) => emitted.push(options));

		isPanelOpen$.next(true);
		clue$.next('');
		page0$.next([{ id: 0, name: 'Page 0' }]);
		page0$.next([{ id: 0, name: 'Page 0 refreshed' }]); // a long lived page updating itself
		tick();

		nextPage$.next();
		tick();

		expect(ds.getOptions).toHaveBeenCalledTimes(2);
		expect(emitted[emitted.length - 1]).toEqual([
			{ id: 0, name: 'Page 0 refreshed' },
			{ id: 1, name: 'Page 1' },
		]);

		sub.unsubscribe();
	}));

	it('should keep the loading state while a page is in flight and an older one refreshes', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$, nextPage$, setLoading } = createDeps();
		const page0$ = new ReplaySubject<readonly TestOption[]>(1);
		const ds: SelectDataSource<TestOption> = {
			getOptions: ({ page }) => (page === 0 ? page0$ : of([{ id: page, name: `Page ${page}` }]).pipe(delay(10))),
		};

		const sub = buildOptionsFromDataSource(ds, deps).subscribe();

		isPanelOpen$.next(true);
		clue$.next('');
		page0$.next([{ id: 0, name: 'Page 0' }]);
		tick();

		nextPage$.next(); // page 1 in flight
		page0$.next([{ id: 0, name: 'Page 0 refreshed' }]); // page 0 refreshing must not clear the loading row
		tick();

		expect(setLoading).toHaveBeenLastCalledWith(true);

		tick(10);
		expect(setLoading).toHaveBeenLastCalledWith(false);

		sub.unsubscribe();
	}));

	it('should settle a page whose request completes without emitting', fakeAsync(() => {
		const { deps, isPanelOpen$, clue$, nextPage$, setLoading } = createDeps();
		const ds: SelectDataSource<TestOption> & { getOptions: Mock } = {
			getOptions: vi.fn(({ page }) => (page === 0 ? of([{ id: 0, name: 'Page 0' }]) : EMPTY)),
		};

		const sub = buildOptionsFromDataSource(ds, deps).subscribe();

		isPanelOpen$.next(true);
		clue$.next('');
		tick();

		nextPage$.next(); // completes without emitting: must not keep pagination locked
		tick();
		nextPage$.next();
		tick();

		expect(setLoading).toHaveBeenLastCalledWith(false);
		expect(ds.getOptions).toHaveBeenCalledTimes(3);

		sub.unsubscribe();
	}));

	describe('params change', () => {
		it('should reset and reload from page 0 with the current clue', fakeAsync(() => {
			const { deps, isPanelOpen$, clue$, nextPage$ } = createDeps();
			const paramsChange$ = new Subject<void>();
			const ds: SelectDataSource<TestOption> & { getOptions: Mock; reset: Mock } = {
				...createDs([[{ id: 1, name: 'Page 0' }], [{ id: 2, name: 'Page 1' }], [{ id: 3, name: 'Reloaded page 0' }]]),
				paramsChange: paramsChange$,
			};
			const emitted: (readonly TestOption[])[] = [];

			const sub = buildOptionsFromDataSource(ds, deps).subscribe((options) => emitted.push(options));

			isPanelOpen$.next(true);
			clue$.next('carotte');
			tick();
			nextPage$.next();
			tick();

			paramsChange$.next();
			tick();

			// Back to a single page, asked for with the clue that is still in the input
			expect(ds.reset).toHaveBeenCalledTimes(2);
			expect(ds.getOptions).toHaveBeenNthCalledWith(3, { clue: 'carotte', page: 0 });
			expect(emitted[emitted.length - 1]).toEqual([{ id: 3, name: 'Reloaded page 0' }]);

			sub.unsubscribe();
		}));

		it('should reload without waiting for the clue debounce', fakeAsync(() => {
			const { deps, isPanelOpen$, clue$ } = createDeps();
			const paramsChange$ = new Subject<void>();
			const ds: SelectDataSource<TestOption> & { getOptions: Mock } = {
				...createDs([[{ id: 1, name: 'A' }], [{ id: 2, name: 'B' }]]),
				clueDebounceMs: 250,
				paramsChange: paramsChange$,
			};

			const sub = buildOptionsFromDataSource(ds, deps).subscribe();

			isPanelOpen$.next(true);
			clue$.next('');
			tick();
			expect(ds.getOptions).toHaveBeenCalledTimes(1);

			// A toggle in the panel header is a deliberate action, not typing: it fires right away
			paramsChange$.next();
			tick();

			expect(ds.getOptions).toHaveBeenCalledTimes(2);

			sub.unsubscribe();
			tick(250);
		}));

		it('should not reload while the panel is closed', fakeAsync(() => {
			const { deps, isPanelOpen$ } = createDeps();
			const paramsChange$ = new Subject<void>();
			const ds: SelectDataSource<TestOption> & { getOptions: Mock } = {
				...createDs([[{ id: 1, name: 'A' }]]),
				paramsChange: paramsChange$,
			};

			const sub = buildOptionsFromDataSource(ds, deps).subscribe();

			isPanelOpen$.next(false);
			paramsChange$.next();
			tick();

			expect(ds.getOptions).not.toHaveBeenCalled();

			sub.unsubscribe();
		}));
	});

	describe('cursor pagination', () => {
		const carrot: TestOption = { id: 1, name: 'Carrot' };
		const leek: TestOption = { id: 2, name: 'Leek' };
		const turnip: TestOption = { id: 3, name: 'Turnip' };

		type CursorDs = SelectDataSource<TestOption> & { getOptions: Mock };

		/** Answers the given pages in order, whatever is asked: an `Error` makes the request fail */
		function createCursorDs(answers: (SelectDataSourcePage<TestOption> | Error)[]): CursorDs {
			const remaining = [...answers];
			return {
				getOptions: vi.fn(() => {
					const answer = remaining.shift();
					return !answer || answer instanceof Error ? throwError(() => answer ?? new Error('Unexpected request')) : of(answer).pipe(delay(10));
				}),
			};
		}

		function open(ds: CursorDs) {
			const { deps, isPanelOpen$, clue$, nextPage$, setLoading } = createDeps();
			const emitted: (readonly TestOption[])[] = [];
			const sub = buildOptionsFromDataSource(ds, deps).subscribe((options) => emitted.push(options));
			isPanelOpen$.next(true);
			clue$.next('');
			tick(10);
			return {
				clue$,
				setLoading,
				options: () => emitted[emitted.length - 1],
				scroll: () => {
					nextPage$.next();
					tick(10);
				},
				close: () => sub.unsubscribe(),
			};
		}

		it('should pass the cursor of a page back to get the next one', fakeAsync(() => {
			const ds = createCursorDs([{ items: [carrot], nextCursor: 'a' }, { items: [leek], nextCursor: 'b' }, { items: [turnip] }]);

			const select = open(ds);
			select.scroll();
			select.scroll();

			// toStrictEqual: the first request must not carry a `cursor` key at all
			expect(ds.getOptions.mock.calls).toStrictEqual([[{ clue: '', page: 0 }], [{ clue: '', page: 1, cursor: 'a' }], [{ clue: '', page: 2, cursor: 'b' }]]);
			expect(select.options()).toEqual([carrot, leek, turnip]);

			select.close();
		}));

		it.each([null, undefined, ''])(
			'should stop as soon as the next cursor is %j',
			fakeAsync((nextCursor: string | null | undefined) => {
				const ds = createCursorDs([{ items: [carrot], nextCursor }]);

				const select = open(ds);
				select.scroll();

				expect(ds.getOptions).toHaveBeenCalledTimes(1);
				expect(select.options()).toEqual([carrot]);
				expect(select.setLoading).toHaveBeenLastCalledWith(false);

				select.close();
			}),
		);

		it('should load the page after an empty one without waiting for a scroll', fakeAsync(() => {
			const ds = createCursorDs([
				{ items: [], nextCursor: 'a' },
				{ items: [], nextCursor: 'b' },
				{ items: [carrot], nextCursor: 'c' },
			]);

			const select = open(ds);
			// Still loading between two empty pages, so the panel doesn't show its empty message
			expect(select.setLoading).toHaveBeenLastCalledWith(true);
			tick(20);

			expect(ds.getOptions).toHaveBeenCalledTimes(3);
			expect(ds.getOptions).toHaveBeenLastCalledWith({ clue: '', page: 2, cursor: 'b' });
			expect(select.options()).toEqual([carrot]);
			expect(select.setLoading).toHaveBeenLastCalledWith(false);

			select.close();
		}));

		it('should stop when an empty page answers the cursor it was asked with', fakeAsync(() => {
			const ds = createCursorDs([
				{ items: [], nextCursor: 'a' },
				{ items: [], nextCursor: 'a' },
			]);

			const select = open(ds);
			tick(100);

			expect(ds.getOptions).toHaveBeenCalledTimes(2);
			expect(select.setLoading).toHaveBeenLastCalledWith(false);

			select.close();
		}));

		it('should not ask for a page twice when its cursor does not move forward', fakeAsync(() => {
			const ds = createCursorDs([
				{ items: [carrot], nextCursor: 'a' },
				{ items: [leek], nextCursor: 'a' },
			]);

			const select = open(ds);
			select.scroll();
			select.scroll();

			expect(ds.getOptions).toHaveBeenCalledTimes(2);
			expect(select.options()).toEqual([carrot, leek]);

			select.close();
		}));

		it('should start again without a cursor when the clue changes', fakeAsync(() => {
			const ds = createCursorDs([
				{ items: [carrot], nextCursor: 'a' },
				{ items: [leek], nextCursor: 'b' },
			]);

			const select = open(ds);
			select.clue$.next('leek');
			tick(10);

			expect(ds.getOptions.mock.lastCall).toStrictEqual([{ clue: 'leek', page: 0 }]);
			expect(select.options()).toEqual([leek]);

			select.close();
		}));

		it('should ask for the same cursor again after a failure', fakeAsync(() => {
			const ds = createCursorDs([{ items: [carrot], nextCursor: 'a' }, new Error('API error'), { items: [leek] }]);

			const select = open(ds);
			select.scroll(); // fails
			select.scroll();

			expect(ds.getOptions).toHaveBeenNthCalledWith(2, { clue: '', page: 1, cursor: 'a' });
			expect(ds.getOptions).toHaveBeenNthCalledWith(3, { clue: '', page: 2, cursor: 'a' });
			expect(select.options()).toEqual([carrot, leek]);

			select.close();
		}));

		it('should stop after two failures in a row and keep the loaded options', fakeAsync(() => {
			const ds = createCursorDs([{ items: [carrot], nextCursor: 'a' }, new Error('API error'), new Error('API error')]);

			const select = open(ds);
			select.scroll();
			select.scroll();
			select.scroll();

			expect(ds.getOptions).toHaveBeenCalledTimes(3);
			expect(select.options()).toEqual([carrot]);
			expect(select.setLoading).toHaveBeenLastCalledWith(false);

			select.close();
		}));

		describe('when a page refreshes its cursor before the next one is asked for', () => {
			/** First page under the control of the test, followed by a last page */
			function openRefreshedPage(...cursors: (string | null)[]) {
				const page$ = new ReplaySubject<SelectDataSourcePage<TestOption>>(1);
				const ds: CursorDs = { getOptions: vi.fn(({ page }) => (page === 0 ? page$ : of({ items: [leek] }))) };
				const select = open(ds);
				cursors.forEach((nextCursor) => page$.next({ items: [carrot], nextCursor }));
				return { ds, select, page$ };
			}

			it('should send the latest cursor', fakeAsync(() => {
				const { ds, select } = openRefreshedPage('a', 'b');

				select.scroll();

				expect(ds.getOptions).toHaveBeenCalledTimes(2);
				expect(ds.getOptions).toHaveBeenLastCalledWith({ clue: '', page: 1, cursor: 'b' });

				select.close();
			}));

			it('should not ask for a page once the cursor is gone', fakeAsync(() => {
				const { ds, select } = openRefreshedPage('a', null);

				select.scroll();

				expect(ds.getOptions).toHaveBeenCalledTimes(1);

				select.close();
			}));

			it('should paginate again when the last page gets a cursor', fakeAsync(() => {
				const { ds, select } = openRefreshedPage(null, 'a');

				select.scroll();

				expect(ds.getOptions).toHaveBeenLastCalledWith({ clue: '', page: 1, cursor: 'a' });
				expect(select.options()).toEqual([carrot, leek]);

				select.close();
			}));

			it('should keep the latest cursor when the refresh fails', fakeAsync(() => {
				const { ds, select, page$ } = openRefreshedPage('a');
				page$.error(new Error('API error'));

				select.scroll();

				expect(ds.getOptions).toHaveBeenLastCalledWith({ clue: '', page: 1, cursor: 'a' });

				select.close();
			}));
		});

		it('should keep updating the last page when its data source refreshes it', fakeAsync(() => {
			const page$ = new ReplaySubject<SelectDataSourcePage<TestOption>>(1);
			const ds: CursorDs = { getOptions: vi.fn(() => page$) };
			page$.next({ items: [carrot] });

			const select = open(ds);
			page$.next({ items: [carrot, leek] });

			expect(select.options()).toEqual([carrot, leek]);

			select.close();
		}));
	});

	describe('non paginated data source', () => {
		function createWholeListDs(options$: Observable<readonly TestOption[]>): SelectDataSource<TestOption> & { getOptions: Mock } {
			return { getOptions: vi.fn(() => options$), paginated: false };
		}

		it('should emit the whole list without asking for pages', fakeAsync(() => {
			const { deps, isPanelOpen$, clue$, nextPage$ } = createDeps();
			const options$ = new ReplaySubject<readonly TestOption[]>(1);
			const ds = createWholeListDs(options$);
			const emitted: (readonly TestOption[])[] = [];

			const sub = buildOptionsFromDataSource(ds, deps).subscribe((options) => emitted.push(options));

			isPanelOpen$.next(true);
			clue$.next('');
			options$.next([{ id: 1, name: 'A' }]);
			tick();

			// Several scroll events at the bottom of the panel (Firefox emits more than Chrome)
			nextPage$.next();
			nextPage$.next();
			nextPage$.next();
			options$.next([
				{ id: 1, name: 'A' },
				{ id: 2, name: 'B' },
			]);
			tick();

			expect(ds.getOptions).toHaveBeenCalledTimes(1);
			expect(ds.getOptions).toHaveBeenCalledWith({ clue: '', page: 0 });
			expect(emitted[emitted.length - 1]).toEqual([
				{ id: 1, name: 'A' },
				{ id: 2, name: 'B' },
			]);

			sub.unsubscribe();
		}));

		it('should read the items of a cursor page', fakeAsync(() => {
			const { deps, isPanelOpen$, clue$ } = createDeps();
			const ds: SelectDataSource<TestOption> = { getOptions: () => of({ items: [{ id: 1, name: 'A' }], nextCursor: 'a' }), paginated: false };
			const emitted: (readonly TestOption[])[] = [];

			const sub = buildOptionsFromDataSource(ds, deps).subscribe((options) => emitted.push(options));

			isPanelOpen$.next(true);
			clue$.next('');
			tick();

			expect(emitted[emitted.length - 1]).toEqual([{ id: 1, name: 'A' }]);

			sub.unsubscribe();
		}));

		it('should leave the loading state to the consumer', fakeAsync(() => {
			const { deps, isPanelOpen$, clue$, nextPage$, setLoading } = createDeps();
			const options$ = new ReplaySubject<readonly TestOption[]>(1);

			const sub = buildOptionsFromDataSource(createWholeListDs(options$), deps).subscribe();

			isPanelOpen$.next(true);
			clue$.next('');
			options$.next([{ id: 1, name: 'A' }]);
			tick();

			// The consumer may never answer (exhausted list, no `(nextPage)` binding at all): inferring a
			// loading state here would leave the loading row of the panel up for good
			nextPage$.next();
			tick();

			expect(setLoading).not.toHaveBeenCalled();

			sub.unsubscribe();
		}));

		it('should restart from a fresh list when the clue changes', fakeAsync(() => {
			const { deps, isPanelOpen$, clue$ } = createDeps();
			const ds: SelectDataSource<TestOption> & { getOptions: Mock } = {
				getOptions: vi.fn(({ clue }) => of([{ id: 1, name: clue }])),
				paginated: false,
			};
			const emitted: (readonly TestOption[])[] = [];

			const sub = buildOptionsFromDataSource(ds, deps).subscribe((options) => emitted.push(options));

			isPanelOpen$.next(true);
			clue$.next('');
			tick();
			clue$.next('hello');
			tick();

			expect(ds.getOptions).toHaveBeenNthCalledWith(2, { clue: 'hello', page: 0 });
			expect(emitted[emitted.length - 1]).toEqual([{ id: 1, name: 'hello' }]);

			sub.unsubscribe();
		}));
	});
});
