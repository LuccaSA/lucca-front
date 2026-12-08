// The current user's open pull requests that need an action from them
// to move toward merge, as a Markdown table.
import { escapeCell, graphql, me, REPO, run } from './gh.mjs';

const query = `query {
	search(query: "repo:${REPO} is:pr is:open author:@me", type: ISSUE, first: 100) {
		nodes {
			... on PullRequest {
				number title url isDraft mergeable reviewDecision
				reviewThreads(first: 100) { nodes { isResolved isOutdated comments(last: 1) { nodes { author { login } } } } }
				latestReviews(first: 50) { nodes { state author { login } } }
			}
		}
	}
}`;

// `gh pr checks` exits with a non-zero code when a check fails or is pending.
const requiredChecks = async (number) =>
	JSON.parse(
		(await run(['pr', 'checks', String(number), '-R', REPO, '--required', '--json', 'name,bucket'], { allowFailure: true })) || '[]',
	);

export async function mine() {
	const [login, data] = await Promise.all([me(), graphql(query)]);
	const prs = data.search.nodes;
	const checksByPr = await Promise.all(prs.map((pr) => requiredChecks(pr.number)));

	const rows = prs.map((pr, index) => {
		const todo = [];
		// A thread waits on the author while its last message is someone else's.
		const waiting = pr.reviewThreads.nodes.filter((thread) => !thread.isResolved && thread.comments.nodes[0]?.author?.login !== login);
		const toAnswer = waiting.filter((thread) => !thread.isOutdated).length;
		// Outdated: the commented code changed since, the thread is likely only left to resolve.
		const toResolve = waiting.length - toAnswer;
		if (toAnswer) todo.push(`💬 ${toAnswer} à traiter`);
		if (toResolve) todo.push(`🧹 ${toResolve} à résoudre`);

		const changes = pr.latestReviews.nodes
			.filter((review) => review.state === 'CHANGES_REQUESTED')
			.map((review) => `@${review.author?.login}`);
		if (changes.length) todo.push(`✋ changements demandés (${changes.join(', ')})`);

		const checks = checksByPr[index];
		const failed = checks.filter((check) => check.bucket === 'fail').map((check) => check.name);
		if (failed.length) todo.push(`❌ ${failed.join(', ')}`);

		if (pr.mergeable === 'CONFLICTING') todo.push('⚔️ conflits');
		if (!todo.length && !pr.isDraft && pr.reviewDecision === 'APPROVED') {
			todo.push(checks.some((check) => check.bucket === 'pending') ? '⏳ checks obligatoires en cours' : '✅ à merger');
		}
		return todo.length ? { pr, todo } : null;
	});
	const actionable = rows.filter(Boolean);

	if (!actionable.length) return "Aucune de tes PR n'attend d'action de ta part.";
	return [
		`**Tes PR qui attendent une action (${actionable.length})**`,
		'',
		'| PR | Titre | À faire |',
		'|---|---|---|',
		...actionable.map(
			({ pr, todo }) => `| [#${pr.number}](${pr.url})${pr.isDraft ? ' (draft)' : ''} | ${escapeCell(pr.title)} | ${todo.join(' · ')} |`,
		),
	].join('\n');
}
