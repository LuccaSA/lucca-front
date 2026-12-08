#!/usr/bin/env node
// Lists the current user's open pull requests that need an action from them
// to move toward merge, and prints them as a Markdown table.
import { execFileSync } from 'node:child_process';

const [OWNER, NAME] = ['LuccaSA', 'lucca-front'];

const run = (args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

const me = JSON.parse(run(['api', 'user'])).login;
const query = `query {
	search(query: "repo:${OWNER}/${NAME} is:pr is:open author:@me", type: ISSUE, first: 100) {
		nodes {
			... on PullRequest {
				number title url isDraft mergeable reviewDecision
				reviewThreads(first: 100) { nodes { isResolved isOutdated comments(last: 1) { nodes { author { login } } } } }
				latestReviews(first: 50) { nodes { state author { login } } }
			}
		}
	}
}`;
const prs = JSON.parse(run(['api', 'graphql', '-f', `query=${query}`])).data.search.nodes;

// `gh pr checks` exits with a non-zero code when a check fails or is pending.
function requiredChecks(number) {
	try {
		return JSON.parse(run(['pr', 'checks', String(number), '-R', `${OWNER}/${NAME}`, '--required', '--json', 'name,bucket']));
	} catch (error) {
		return JSON.parse(error.stdout || '[]');
	}
}

const rows = [];
for (const pr of prs) {
	const todo = [];
	// A thread waits on the author while its last message is someone else's.
	const waiting = pr.reviewThreads.nodes.filter((thread) => !thread.isResolved && thread.comments.nodes[0]?.author?.login !== me);
	const toAnswer = waiting.filter((thread) => !thread.isOutdated).length;
	// Outdated: the commented code changed since, the thread is likely only left to resolve.
	const toResolve = waiting.length - toAnswer;
	if (toAnswer) todo.push(`💬 ${toAnswer} à traiter`);
	if (toResolve) todo.push(`🧹 ${toResolve} à résoudre`);

	const changes = pr.latestReviews.nodes
		.filter((review) => review.state === 'CHANGES_REQUESTED')
		.map((review) => `@${review.author.login}`);
	if (changes.length) todo.push(`✋ changements demandés (${changes.join(', ')})`);

	const failed = requiredChecks(pr.number)
		.filter((check) => check.bucket === 'fail')
		.map((check) => check.name);
	if (failed.length) todo.push(`❌ ${failed.join(', ')}`);

	if (pr.mergeable === 'CONFLICTING') todo.push('⚔️ conflits');
	if (!todo.length && !pr.isDraft && pr.reviewDecision === 'APPROVED') todo.push('✅ à merger');
	if (todo.length) rows.push({ pr, todo });
}

if (!rows.length) {
	console.log("Aucune de tes PR n'attend d'action de ta part.");
} else {
	console.log(`**Tes PR qui attendent une action (${rows.length})**\n`);
	console.log('| PR | Titre | À faire |\n|---|---|---|');
	for (const { pr, todo } of rows) {
		console.log(`| [#${pr.number}](${pr.url})${pr.isDraft ? ' (draft)' : ''} | ${pr.title.replaceAll('|', '\\|')} | ${todo.join(' · ')} |`);
	}
}
