// Open pull requests where the current user's approval is expected
// as a member of a code owner team, as a Markdown table.
import { byMilestone, ghPaged, graphql, me, NAME, OWNER, PR_HEADERS, PR_ROW_FIELDS, prCells, REPO, run, table } from './gh.mjs';

// Admins own every file: an approval that only counts as admin is not listed.
const ADMIN_TEAM = `@${OWNER}/ux-admins`;
const short = (team) => team.split('/').pop();
// Developers of the Prisme team: a team approval nobody else among them can give is highlighted.
const PRISME_DEVS = ['jeremie-lucca', 'JeSuisCharlie1', 'Supamiu', 'vvalentin-lucca'];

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
async function codeowners(ref) {
	const raw = await run([
		'api',
		`repos/${REPO}/contents/CODEOWNERS?ref=${encodeURIComponent(ref)}`,
		'-H',
		'Accept: application/vnd.github.raw',
	]);
	return raw
		.split('\n')
		.map((line) => line.replace(/#.*/, '').trim())
		.filter(Boolean)
		.map((line) => {
			const [pattern, ...owners] = line.split(/\s+/);
			return { re: toRegex(pattern), owners };
		});
}
// The last matching rule wins.
const ownersOf = (rules, file) => rules.findLast((rule) => rule.re.test(file))?.owners ?? [];

const FILES_PAGE = 100;
const query = `query {
	repository(owner: "${OWNER}", name: "${NAME}") {
		pullRequests(states: OPEN, first: 100, orderBy: { field: CREATED_AT, direction: DESC }) {
			nodes {
				${PR_ROW_FIELDS}
				author { login }
				latestReviews(first: 100) { nodes { state author { login } } }
				files(first: ${FILES_PAGE}) { totalCount nodes { path changeType } }
			}
		}
	}
}`;

// Paths whose owners must approve. A rename changes both paths, but GraphQL only gives the new one,
// and only the first files: fall back to REST for renames and for the largest PRs.
async function filesOf(pr) {
	const renamed = pr.files.nodes.some((file) => file.changeType === 'RENAMED');
	if (!renamed && pr.files.totalCount <= pr.files.nodes.length) return pr.files.nodes.map((file) => file.path);
	const files = await ghPaged(`repos/${REPO}/pulls/${pr.number}/files?per_page=100`);
	return [...new Set(files.flatMap((file) => [file.filename, file.previous_filename].filter(Boolean)))];
}

export async function review() {
	const [login, teams, data] = await Promise.all([me(), ghPaged('user/teams'), graphql(query)]);
	const myTeams = new Set(teams.filter((team) => team.organization.login === OWNER).map((team) => `@${OWNER}/${team.slug}`));
	const myBusinessTeams = new Set([...myTeams].filter((team) => team !== ADMIN_TEAM));
	const nonAdmin = (owners) => owners.filter((owner) => owner !== ADMIN_TEAM);

	const candidates = data.repository.pullRequests.nodes.filter((pr) => {
		if (pr.isDraft || pr.author?.login === login) return false;
		return !pr.latestReviews.nodes.some((review) => review.state === 'APPROVED' && review.author?.login === login);
	});

	// Fetch each CODEOWNERS, team member list and long file list once, in parallel.
	const rulesByRef = new Map();
	const membersByTeam = new Map();
	const rulesFor = (ref) => (rulesByRef.has(ref) ? rulesByRef : rulesByRef.set(ref, codeowners(ref))).get(ref);
	const membersOf = (team) =>
		(membersByTeam.has(team)
			? membersByTeam
			: membersByTeam.set(
					team,
					ghPaged(`orgs/${OWNER}/teams/${short(team)}/members`).then((members) => new Set(members.map((member) => member.login))),
				)
		).get(team);

	const rows = await Promise.all(
		candidates.map(async (pr) => {
			// Stale approvals are dismissed on push: the latest approvals are the valid ones.
			const approvers = pr.latestReviews.nodes.filter((review) => review.state === 'APPROVED').map((review) => review.author?.login);
			const [rules, files] = await Promise.all([rulesFor(pr.baseRefName), filesOf(pr)]);
			const filesWithOwners = files.map((file) => ({ file, owners: ownersOf(rules, file) }));

			const teamsToCheck = [...new Set(filesWithOwners.flatMap(({ owners }) => owners.filter((owner) => owner.includes('/'))))];
			const members = new Map(await Promise.all(teamsToCheck.map(async (team) => [team, await membersOf(team)])));
			const canApprove = (user, owners) =>
				owners.some((owner) => (owner.includes('/') ? members.get(owner).has(user) : owner === `@${user}`));

			const pending = filesWithOwners.filter(({ owners }) => !approvers.some((user) => canApprove(user, owners)));
			if (!pending.length) return null;

			const mine = pending.filter(({ owners }) => owners.some((owner) => myBusinessTeams.has(owner)));
			// Files that no other non-admin team can approve.
			const onlyMine = pending.filter(
				({ owners }) => nonAdmin(owners).length && nonAdmin(owners).every((owner) => myBusinessTeams.has(owner)),
			);
			// Files only admins can approve (dependencies, CI, catch-all rule).
			const adminOnly = myTeams.has(ADMIN_TEAM)
				? pending.filter(({ owners }) => owners.includes(ADMIN_TEAM) && !nonAdmin(owners).length)
				: [];
			const coversAll = mine.length === pending.length;
			if (!coversAll && !onlyMine.length && !adminOnly.length) return null;

			const expectedTeams = [
				...new Set((coversAll ? mine : onlyMine).flatMap(({ owners }) => owners.filter((owner) => myBusinessTeams.has(owner)))),
				...(adminOnly.length ? [ADMIN_TEAM] : []),
			];
			// Among the Prisme developers, only the user can approve for this team (the author cannot approve).
			const onlyPrismeReviewer = (team) =>
				PRISME_DEVS.includes(login) && !PRISME_DEVS.some((dev) => dev !== login && dev !== pr.author?.login && members.get(team).has(dev));
			const teamCells = expectedTeams.map((team) => (onlyPrismeReviewer(team) ? `👉 **${short(team)}** (dépend de toi)` : short(team)));
			return { pr, teams: teamCells };
		}),
	);
	const expected = rows.filter(Boolean);

	if (!expected.length) return "Aucune PR n'attend ton approbation.";
	return [
		`**PR où ton approbation est attendue (${expected.length})**`,
		'',
		table(
			[...PR_HEADERS, 'Équipe'],
			(await byMilestone(expected, ({ pr }) => pr)).map(({ pr, teams }) => [...prCells(pr), teams.join(', ')]),
		),
	].join('\n');
}
