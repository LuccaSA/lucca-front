import type { SchematicContext } from '@angular-devkit/schematics';
import { spawnSync } from 'child_process';

export function installLocalDependencies(context: SchematicContext): void {
	context.logger.info('Installing dependencies...');

	const result = spawnSync('npm', ['ci'], {
		cwd: __dirname,
		encoding: 'utf8',
	});

	if (result.error) {
		throw new Error(`Failed to install dependencies: ${result.error.message}`);
	}
	if (result.status !== 0) {
		throw new Error(`Failed to install dependencies (npm ci exited with ${result.status ?? result.signal}):\n${result.stderr}`);
	}

	context.logger.info('Installing dependencies... Done!');
}
