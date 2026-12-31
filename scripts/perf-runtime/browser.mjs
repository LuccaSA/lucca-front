import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';

const TYPES = { '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };

/** Serves a built application on a free local port. */
export async function serve(directory) {
	const server = createServer(async ({ url }, response) => {
		const { pathname } = new URL(url, 'http://localhost');
		try {
			const content = await readFile(join(directory, pathname === '/' ? 'index.html' : decodeURIComponent(pathname)));
			response.writeHead(200, { 'content-type': TYPES[extname(pathname) || '.html'] ?? 'application/octet-stream' }).end(content);
		} catch {
			response.writeHead(404).end();
		}
	});
	await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
	return { origin: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

/** Runs in the page: acts, waits for the expected state, then for two frames so that styles and layout are done. */
async function act({ click, press, visible, hidden }) {
	const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
	const target = click ? document.querySelector(click) : (document.activeElement ?? document.body);
	if (!target) {
		throw new Error(`Nothing matches ${click}`);
	}
	if (click) {
		target.click();
	} else {
		target.dispatchEvent(new KeyboardEvent('keydown', { key: press, code: press, keyCode: 27, bubbles: true, cancelable: true }));
	}
	const start = performance.now();
	while (visible ? !document.querySelector(visible) : document.querySelector(hidden)) {
		if (performance.now() - start > 5000) {
			throw new Error(`Timeout waiting for ${visible ?? `${hidden} to go away`}`);
		}
		await frame();
	}
	await frame();
	await frame();
}

/** Opens a scene in a page of its own. `cycle` runs it once and returns its cost, `collect` what is left in memory. */
export async function openScene(browser, origin, scene) {
	const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce', locale: 'fr-FR' });
	const page = await context.newPage();
	const errors = [];
	page.on('pageerror', (error) => errors.push(error.message));
	// Angular reports the errors of templates and change detection through the console
	page.on('console', (message) => {
		if (message.type() === 'error') {
			errors.push(message.text());
		}
	});
	await page.goto(origin + scene.url);
	await page.locator('#toggle').waitFor();
	const cdp = await context.newCDPSession(page);
	await cdp.send('Performance.enable');
	const metrics = async () =>
		Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(({ name, value }) => [name, value]));

	return {
		async cycle() {
			const before = await metrics();
			await page.evaluate(act, scene.run);
			const after = await metrics();
			if (scene.reset) {
				await page.evaluate(act, scene.reset);
			}
			if (errors.length) {
				throw new Error(`${scene.name}: ${errors[0]}`);
			}
			const delta = (name) => after[name] - before[name];
			const script = delta('ScriptDuration') * 1000;
			const rendering = (delta('LayoutDuration') + delta('RecalcStyleDuration')) * 1000;
			return { cpu: script + rendering, script, rendering, nodes: delta('Nodes'), layouts: delta('LayoutCount') };
		},
		async collect() {
			await cdp.send('HeapProfiler.collectGarbage');
			return (await metrics()).Nodes;
		},
		close: () => context.close(),
	};
}
