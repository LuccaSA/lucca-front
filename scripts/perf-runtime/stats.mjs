const PERMUTATIONS = 10_000;

export function median(values) {
	const sorted = [...values].sort((a, b) => a - b);
	const middle = sorted.length >> 1;
	return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/** Seeded generator (mulberry32): the same measures always give the same report. */
function createRandom(seed) {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let t = Math.imul(state ^ (state >>> 15), 1 | state);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
	};
}

/**
 * Compares two versions measured in pairs, one pair per round.
 *
 * `trend` is the mean of the log ratios: above 0, head is slower. `p` is the probability to see such a trend between two
 * identical versions, from a sign-flip permutation test: it makes no assumption on the shape of the noise.
 */
export function comparePairs(base, head) {
	const ratios = base.map((value, round) => Math.log(head[round] / value));
	const sum = ratios.reduce((total, ratio) => total + ratio, 0);
	const random = createRandom(1);
	let extreme = 0;
	for (let i = 0; i < PERMUTATIONS; i++) {
		const flipped = ratios.reduce((total, ratio) => total + (random() < 0.5 ? -ratio : ratio), 0);
		if (Math.abs(flipped) >= Math.abs(sum) - 1e-12) {
			extreme++;
		}
	}
	return { trend: sum / ratios.length, p: (extreme + 1) / (PERMUTATIONS + 1) };
}
