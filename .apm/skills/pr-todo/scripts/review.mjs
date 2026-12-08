#!/usr/bin/env node
// Lists the open pull requests where the current user's approval is expected
// as a member of a code owner team, and prints them as a Markdown table.
import { execFileSync } from 'node:child_process';

const REPO = 'LuccaSA/lucca-front';
const ORG = REPO.split('/')[0];
// Admins own every file: an approval that only counts as admin is not listed.
const ADMIN_TEAM = `@${ORG}/ux-admins`;

const run = (args) => execFileSync('gh', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const gh = (args) => JSON.parse(run(args));
const ghPaged = (path) => gh(['api', path, '--paginate', '--slurp']).flat();
const short = (team) => team.split('/').pop();

const me = gh(['api', 'user']).login;
const myTeams = new Set(
	ghPaged('user/teams')
		.filter((team) => team.organization.login === ORG)
		.map((team) => `@${ORG}/${team.slug}`),
);

// CODEOWNERS pattern to RegExp, following the gitignore syntax GitHub uses.
function toRegex(pattern) {
	const anchored = pattern.startsWith('/') || pattern.replace(/\/$/, '').includes('/');
	const p = pattern.replace(/^\//, '').replace(/\/$/, '');
	let re = '';
	for (let i = 0; i < p.length; i++) {
		const c = p[i];
		if (c === '*' && p[i + 1] === '*') {
			if (p[i + 2] === '/') {
				re += '(?:.*/)?';
				i += 2;
			} else {
				re += '.*';
				i += 1;
			}
		} else if (c === '*') {
			re += '[^/]*';
		} else if (c === '?') {
			re += '[^/]';
		} else {
			re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
		}
	}
	return new RegExp(`^${anchored ? '' : '(?:.*/)?'}${re}(?:/.*)?$`);
}

// CODEOWNERS of the base branch: that is the one GitHub applies to the PR.
const codeownersByRef = new Map();
function codeowners(ref) {
	if (!codeownersByRef.has(ref)) {
		const raw = run([
			'api',
			`repos/${REPO}/contents/CODEOWNERS?ref=${encodeURIComponent(ref)}`,
			'-H',
			'Accept: application/vnd.github.raw',
		]);
		const rules = raw
			.split('\n')
			.map((line) => line.replace(/#.*/, '').trim())
			.filter(Boolean)
			.map((line) => {
				const [pattern, ...owners] = line.split(/\s+/);
				return { re: toRegex(pattern), owners };
			});
		codeownersByRef.set(ref, rules);
	}
	return codeownersByRef.get(ref);
}
// The last matching rule wins.
const ownersOf = (rules, file) => rules.findLast((rule) => rule.re.test(file))?.owners ?? [];

const membersByTeam = new Map();
function membersOf(team) {
	if (!membersByTeam.has(team)) {
		membersByTeam.set(team, new Set(ghPaged(`orgs/${ORG}/teams/${short(team)}/members`).map((member) => member.login)));
	}
	return membersByTeam.get(team);
}
const canApprove = (login, owners) => owners.some((owner) => (owner.includes('/') ? membersOf(owner).has(login) : owner === `@${login}`));

const myBusinessTeams = new Set([...myTeams].filter((team) => team !== ADMIN_TEAM));
const nonAdmin = (owners) => owners.filter((owner) => owner !== ADMIN_TEAM);

const prs = gh([
	'pr',
	'list',
	'-R',
	REPO,
	'--state',
	'open',
	'--limit',
	'200',
	'--json',
	'number,title,isDraft,baseRefName,author,url,latestReviews',
]);
const expected = [];
for (const pr of prs) {
	if (pr.isDraft || pr.author.login === me) continue;
	// Stale approvals are dismissed on push: the latest approvals are the valid ones.
	const approvers = pr.latestReviews.filter((review) => review.state === 'APPROVED').map((review) => review.author.login);
	if (approvers.includes(me)) continue;

	const rules = codeowners(pr.baseRefName);
	const pending = ghPaged(`repos/${REPO}/pulls/${pr.number}/files?per_page=100`)
		.map((file) => ({ file: file.filename, owners: ownersOf(rules, file.filename) }))
		.filter(({ owners }) => !approvers.some((login) => canApprove(login, owners)));
	if (!pending.length) continue;

	const mine = pending.filter(({ owners }) => owners.some((owner) => myBusinessTeams.has(owner)));
	// Files that no other non-admin team can approve.
	const onlyMine = pending.filter(({ owners }) => nonAdmin(owners).length && nonAdmin(owners).every((owner) => myBusinessTeams.has(owner)));
	// Files only admins can approve (dependencies, CI, catch-all rule).
	const adminOnly = myTeams.has(ADMIN_TEAM) ? pending.filter(({ owners }) => owners.includes(ADMIN_TEAM) && !nonAdmin(owners).length) : [];
	const coversAll = mine.length === pending.length;
	if (!coversAll && !onlyMine.length && !adminOnly.length) continue;

	const teams = [
		...new Set((coversAll ? mine : onlyMine).flatMap(({ owners }) => owners.filter((owner) => myBusinessTeams.has(owner)))),
		...(adminOnly.length ? [ADMIN_TEAM] : []),
	].map(short);
	expected.push({ pr, teams });
}

if (!expected.length) {
	console.log('Aucune PR n’attend ton approbation.');
} else {
	console.log(`**PR où ton approbation est attendue (${expected.length})**\n`);
	console.log('| PR | Titre | Équipe |\n|---|---|---|');
	for (const { pr, teams } of expected) {
		console.log(`| [#${pr.number}](${pr.url}) | ${pr.title.replaceAll('|', '\\|')} | ${teams.join(', ')} |`);
	}
}
