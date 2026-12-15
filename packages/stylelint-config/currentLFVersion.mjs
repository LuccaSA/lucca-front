// We are keeping this hardcoded in LF for local stylelint usage
import { readFileSync } from 'node:fs';

let version = null;

// Read synchronously: the config must load without top-level await, as Stylelint may require() it
try {
	const LFFolder = import.meta.resolve('@lucca-front/scss');

	if (LFFolder) {
		const packageJson = readFileSync(new URL('../package.json', LFFolder), {
			encoding: 'utf-8',
		});
		version = JSON.parse(packageJson).version;
		if (version === '0.0.0') {
			version = null;
		}
	}
} catch (e) {}

export default version;
