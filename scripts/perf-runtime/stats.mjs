export function median(values) {
	const sorted = [...values].sort((a, b) => a - b);
	const middle = sorted.length >> 1;
	return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

/**
 * Compares two versions measured in pairs, one pair per round.
 *
 * `p` is the probability to see such a difference between two identical versions: an exact sign-flip permutation test,
 * which makes no assumption on the shape of the noise. With 8 rounds, it cannot go below 2 / 2^8 = 0.008.
 */
export function comparePairs(base, head) {
	const ratios = base.map((value, round) => Math.log(head[round] / value));
	const sum = Math.abs(ratios.reduce((total, ratio) => total + ratio, 0));
	const permutations = 2 ** ratios.length;
	let extreme = 0;
	for (let signs = 0; signs < permutations; signs++) {
		const flipped = ratios.reduce((total, ratio, round) => total + (signs & (1 << round) ? -ratio : ratio), 0);
		if (Math.abs(flipped) >= sum - 1e-12) {
			extreme++;
		}
	}
	return { change: Math.exp(median(ratios)) - 1, p: extreme / permutations };
}
