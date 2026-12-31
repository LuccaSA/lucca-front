import type { SchematicContext } from '@angular-devkit/schematics';
import { spawnSync, SpawnSyncReturns } from 'child_process';
import { installLocalDependencies } from './installer';

vi.mock('child_process', () => ({ spawnSync: vi.fn() }));

function createContext() {
	const logger = { info: vi.fn(), error: vi.fn() };
	return { context: { logger } as unknown as SchematicContext, logger };
}

function mockSpawnResult(result: Partial<SpawnSyncReturns<string>>): void {
	vi.mocked(spawnSync).mockReturnValue({ pid: 1, output: [], stdout: '', stderr: '', status: 0, signal: null, ...result } as SpawnSyncReturns<string>);
}

describe('installLocalDependencies', () => {
	afterEach(() => {
		vi.resetAllMocks();
	});

	it('should log done when npm ci exits with status 0', () => {
		const { context, logger } = createContext();
		mockSpawnResult({ status: 0 });

		installLocalDependencies(context);

		expect(logger.info).toHaveBeenCalledWith('Installing dependencies... Done!');
	});

	it('should throw with the stderr and not log done when npm ci exits with a non-zero status', () => {
		const { context, logger } = createContext();
		mockSpawnResult({ status: 1, stderr: 'npm ERR! missing package-lock.json' });

		expect(() => installLocalDependencies(context)).toThrow(/npm ERR! missing package-lock.json/);
		expect(logger.info).not.toHaveBeenCalledWith('Installing dependencies... Done!');
	});

	it('should throw and not log done when npm cannot be spawned', () => {
		const { context, logger } = createContext();
		mockSpawnResult({ status: null, error: new Error('spawnSync npm ENOENT') });

		expect(() => installLocalDependencies(context)).toThrow(/ENOENT/);
		expect(logger.info).not.toHaveBeenCalledWith('Installing dependencies... Done!');
	});
});
