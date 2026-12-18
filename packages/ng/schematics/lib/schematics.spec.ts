import { isIgnoredPath } from './schematics';

describe('isIgnoredPath', () => {
	it.each(['/node_modules/@lucca-front/ng/index.d.ts', '/dist/app/styles.css', '/apps/web/dist/index.html', '/out-tsc/app/main.js', '/coverage/index.html', '/.angular/cache/file.css', '/.nx/cache/file.css'])(
		'should ignore %s',
		(path) => {
			expect(isIgnoredPath(path)).toBe(true);
		},
	);

	it.each(['/src/app/app.component.ts', '/src/app/distribution/distribution.component.html', '/src/styles/dist.scss', '/libs/coverage-report/src/index.ts'])('should not ignore %s', (path) => {
		expect(isIgnoredPath(path)).toBe(false);
	});
});
