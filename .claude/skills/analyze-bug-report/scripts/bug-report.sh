#!/usr/bin/env bash
# Counters of the analyze-bug-report skill: bug issues (demand) and FIX pull requests (delivery) of LuccaSA/lucca-front.
#
# Usage: bash .claude/skills/analyze-bug-report/scripts/bug-report.sh <command> [args]
#   quarter <Q1-4> <YYYY>          RANGE and PREV (the previous quarter, across years) as AAAA-MM-JJ..AAAA-MM-JJ
#   volumes <range>                issues opened / closed / still open, FIX PRs opened and merged (raw, icons, non-bug, net)
#   criticality <range>            bug issues per P0/P1/P2/untriaged, merged FIX PRs with a priority, coverage
#   classify <qualifier> <state>   FIX PRs as number<TAB>category<TAB>title, icon additions left out
#   excluded <qualifier> <state>   the PRs of classify counted as non-bug (tooling, tests, stories, release)
#   components <range>             merged fixes per component folder, one count per PR
#   components-git <repo> <start> <end>   same tally from a local clone, without gh (less reliable)
#   scopes <range>                 merged fixes per conventional-commit scope of the title
#   types <range>                  merged FIX PRs per bug type, then the visual and behaviour sub-types
#
# <qualifier> is a search qualifier ("merged:<range>", "created:<range>"), <state> a gh pr list state (merged, all).
# Classifying fetches the files of many PRs: the result is cached per day in $BUG_CACHE, so every command reuses it.
# Needs gh authenticated (search API: 30 requests/min). Portable to the bash 3.2 and BSD awk of macOS: no \< \> word
# boundaries in awk, no awk function named `sub`.

set -euo pipefail

REPO=LuccaSA/lucca-front
FIX=':bookmark::bug: FIX'
PRIORITIES=('🔴 P0 - Urgent' '🟠 P1 - Important' '🟡 P2 - Subsidiary')
BUG_CACHE=${BUG_CACHE:-${TMPDIR:-/tmp}/lf-bug-report-$(date +%F)}
mkdir -p "$BUG_CACHE"

# Icon additions carry the FIX label to ship in a fix release, but fix nothing: "[icons] …" titles without the
# word fix (word boundaries, so that "suffix" or "fixture" do not count). "[icons] fix component selector" stays a fix.
IS_ICON_JQ='(.title | test("^\\[icons?\\]"; "i")) and (.title | test("\\bfix(es|ed)?\\b"; "i") | not)'
NOT_ICON_JQ="select(($IS_ICON_JQ) | not)"

die() { echo "bug-report: $*" >&2; exit 1; }

# count <search query without repo> → total_count
count() { gh api -X GET search/issues -f q="repo:$REPO $1" --jq '.total_count' || die "search failed: $1"; }

# icons <qualifier> <state> → number of icon additions, to subtract from a total_count
icons() {
	gh pr list --repo "$REPO" --state "$2" --limit 500 --search "$1 label:\"$FIX\"" --json title \
		--jq "[.[] | select($IS_ICON_JQ)] | length" || die "cannot list the icon PRs ($1)"
}

# Title heuristic, one category per PR: the first pattern that matches wins, so the order is the priority.
# Technical, perf and logic come before visual, so that header/display/size in a component name or a logic bug
# do not inflate the visual count. "Comportement / logique" is the default category.
classify_titles() {
	awk -F'\t' '
	{
		l = tolower($2); t = tolower($3); cat = "Comportement / logique"
		gsub(/ *\+ *(story|stories|qa)/, "", t)   # "fix X + story / + QA" is a real fix shipped with its story
		if      (t ~ /release|update rc|^v[0-9]|^\[?[0-9]+\.[0-9]+\.[0-9]+\]|chore\(sync\)|^sync/)       cat = "Release / versionning"
		else if (t ~ /stories|(^|[^i])story|e2e|qa|test|msw|mock|stylelint|peer dep|description|skill/) cat = "Outillage / tests / stories"
		else if (t ~ /schematic|migration/)                                                             cat = "Schematics / migrations"
		else if (t ~ /vulnerab|security|cve|xss/)                                                       cat = "Sécurité"
		else if (t ~ /^\[?revert|regression|régression/)                                               cat = "Régression"
		else if (t ~ /perf\(|memory|leak|re-measuring|debounce/)                                        cat = "Performance"
		else if (l ~ /accessibility/ || t ~ /a11y|accessib|aria|keyboard|focus|escape key|contrast|screen ?reader|alt|announce|voiceover| vo /) cat = "Accessibilité"
		else if (t ~ /translat|i18n|locale|plural/)                                                     cat = "i18n / traduction"
		else if (t ~ /import|selector|component name|typo|package|dependenc|token|encapsulation/)       cat = "Technique / intégration"
		else if (t ~ /crash|undefined|infinite|not displayed|no first or last|does not|doesn.t|remove .*(setting|header)/) cat = "Comportement / logique"
		else if (t ~ /signal|zoneless|change detection|computed|two-way|model\(|reactivit|value initialization|pending value|binding|ngmodel|not triggered|mark as touched|value not/) cat = "Réactivité / signaux / état"
		else if (t ~ /style|css|scss|visual|display|spacing|align|margin|padding|colo|palette|theme|background|border|shadow|z-index|overflow|ellipsis|truncat|wrap|scroll|icon|layout|responsive|position|width|height|[- ]size| ui|slot|panel|design|shrink|linebreak|indent/) cat = "Correction graphique / visuelle"
		printf "%s\t%s\t%s\n", $1, cat, $3
	}'
}

# The title is not enough for the default category and for schematics (often test-only PRs): reclassify them from
# their changed files. Only stories or tests → tooling; only .scss/.css/.html → visual. Without this net, about a
# third of the default category was misclassified (16 PRs out of 47 in Q3 2026).
classify_files() {
	local n cat title files code
	while IFS=$'\t' read -r n cat title; do
		if [ "$cat" = "Comportement / logique" ] || [ "$cat" = "Schematics / migrations" ]; then
			# An API failure is not a PR without code: stop instead of classifying it as tooling
			files=$(gh pr view "$n" --repo "$REPO" --json files --jq '.files[].path') || die "cannot fetch the files of #$n"
			code=$(grep -vE '^stories/|\.spec\.ts$|/tests/' <<<"$files" || true)
			if [ -z "$code" ]; then
				cat="Outillage / tests / stories"
			elif [ "$cat" = "Comportement / logique" ] && ! grep -qvE '\.(scss|css|html)$' <<<"$code"; then
				cat="Correction graphique / visuelle"
			fi
		fi
		printf '%s\t%s\t%s\n' "$n" "$cat" "$title"
	done
}

# classify <qualifier> <state> → number<TAB>category<TAB>title, icon additions left out, cached
classify() {
	local f list
	f="$BUG_CACHE/$(printf '%s_%s' "$1" "$2" | tr -c 'A-Za-z0-9.-' '_').tsv"
	if [ ! -e "$f" ]; then
		list=$(gh pr list --repo "$REPO" --state "$2" --search "$1 label:\"$FIX\"" --limit 500 \
			--json number,title,labels --jq ".[] | $NOT_ICON_JQ"' | "\(.number)\t\([.labels[].name]|join(","))\t\(.title)"') \
			|| die "cannot list the FIX PRs ($1)"
		if [ -n "$list" ]; then
			printf '%s\n' "$list" | classify_titles | classify_files > "$f.tmp" || { rm -f "$f.tmp"; exit 1; }
		else
			: > "$f.tmp"
		fi
		mv "$f.tmp" "$f"
	fi
	cat "$f"
}

NONBUG=$'\t(Outillage|Release)'
excluded() { classify "$1" "$2" | { grep -E "$NONBUG" || true; }; }
bugs() { classify "$1" "$2" | { grep -vE "$NONBUG" || true; }; }
nonbug() { local out; out=$(classify "$1" "$2") || exit 1; grep -cE "$NONBUG" <<<"$out" || true; }

# Component folders changed by a list of files, normalized so that the SCSS (multiSelect) and Angular (multi-select)
# folders of a component merge. forms/, date2/ and date/ are containers: keep one level below (leftmost-longest).
component_keys() {
	{ grep -oE 'packages/(ng/(forms|date2|date)/[^/]+|ng/[^/]+|scss/src/components/[^/]+)' || true; } \
		| sed -E 's#packages/(ng/|scss/src/components/)##' \
		| awk '{ k = tolower($0); gsub(/-/, "", k); print k "\t" $0 }' | sort -u -t$'\t' -k1,1
}
# Sum per component, with the kebab label when there is one
tally_components() {
	awk -F'\t' '{ c[$1]++; if ($2 ~ /-/ || !($1 in d)) d[$1] = $2 } END { for (x in c) printf "%3d  %s\n", c[x], d[x] }' \
		| sort -rn | head -25
}

cmd=${1:-}; shift || true
case "$cmd" in
quarter)
	[ $# -eq 2 ] || die "usage: quarter <Q1-4> <YYYY>"
	q=${1#[Qq]}; y=$2
	case "$q" in 1|2|3|4) ;; *) die "unknown quarter: $1" ;; esac
	ends=(03-31 06-30 09-30 12-31)
	range() { printf '%s-%02d-01..%s-%s' "$2" $(( ($1 - 1) * 3 + 1 )) "$2" "${ends[$(( $1 - 1 ))]}"; }
	if [ "$q" -eq 1 ]; then pq=4; py=$((y - 1)); else pq=$((q - 1)); py=$y; fi
	echo "RANGE=$(range "$q" "$y")   # Q$q $y"
	echo "PREV=$(range "$pq" "$py")   # Q$pq $py"
	;;
volumes)
	[ $# -eq 1 ] || die "usage: volumes <range>"
	r=$1
	# Each count in its own assignment: a failed substitution inside echo or $(( )) would not stop set -e
	opened=$(count "is:issue type:Bug created:$r")
	closed=$(count "is:issue type:Bug closed:$r")
	still_open=$(count "is:issue type:Bug is:open created:$r")
	backlog=$(count "is:issue type:Bug is:open")
	echo "issues_opened=$opened"
	echo "issues_closed=$closed"
	echo "issues_still_open=$still_open"
	echo "issues_backlog_now=$backlog"
	for kind in created merged; do
		if [ "$kind" = merged ]; then q="is:merged merged:$r"; s=merged; else q="created:$r"; s=all; fi
		raw=$(count "is:pr $q label:\"$FIX\""); ic=$(icons "${q#is:merged }" "$s"); nb=$(nonbug "${q#is:merged }" "$s")
		echo "fix_prs_${kind}=$raw icons=$ic non_bug=$nb net=$((raw - ic - nb))"
	done
	;;
criticality)
	[ $# -eq 1 ] || die "usage: criticality <range>"
	r=$1
	total=$(count "is:issue type:Bug created:$r"); sum=0
	for p in "${PRIORITIES[@]}"; do
		n=$(count "is:issue type:Bug created:$r label:\"$p\""); printf 'issues  %-20s %s\n' "$p" "$n"; sum=$((sum + n))
	done
	printf 'issues  %-20s %s\n' "Non trié" "$((total - sum))"
	raw=$(count "is:pr is:merged label:\"$FIX\" merged:$r")
	ic=$(icons "merged:$r" merged)
	nb=$(nonbug "merged:$r" merged)
	prs=$((raw - ic - nb))
	with=0
	for p in "${PRIORITIES[@]}"; do
		n=$(count "is:pr is:merged label:\"$FIX\" merged:$r label:\"$p\""); with=$((with + n))
	done
	echo "merged FIX PRs (net): $prs  with a priority: $with  without: $((prs - with))"
	echo "criticality known on $total of $((total + prs)) fixes"
	;;
classify | excluded | bugs | nonbug)
	[ $# -eq 2 ] || die "usage: $cmd <qualifier> <state>"
	"$cmd" "$1" "$2"
	;;
components)
	[ $# -eq 1 ] || die "usage: components <range>"
	bugs "merged:$1" merged | cut -f1 | while read -r n; do
		gh api "repos/$REPO/pulls/$n/files" --paginate --jq '.[].filename' | component_keys
	done | tally_components
	;;
components-git)
	[ $# -eq 3 ] || die "usage: components-git <repo> <start> <end>"
	git -C "$1" log --since="$2" --until="$3" --pretty=format:'%H %s' \
		| { grep -iE ' (fix\(|\[.*\].*fix|^fix)' || true; } \
		| while read -r h _; do git -C "$1" show --name-only --pretty=format: "$h" | component_keys; done \
		| tally_components
	;;
scopes)
	[ $# -eq 1 ] || die "usage: scopes <range>"
	bugs "merged:$1" merged | cut -f3 | { grep -oiE 'fix\(([^)]+)\)' || true; } | sed -E 's/fix\(([^)]+)\)/\1/I' | sort | uniq -c | sort -rn
	;;
types)
	[ $# -eq 1 ] || die "usage: types <range>"
	all=$(classify "merged:$1" merged) || exit 1
	echo "## All categories (Outillage and Release are left out of the report)"
	cut -f2 <<<"$all" | sort | uniq -c | sort -rn
	echo "## Correction graphique / visuelle"
	awk -F'\t' '
	function subg(t) {
		if (t ~ /colo|palette|theme|background|contrast/)                   return "Couleur / palette / thème"
		if (t ~ /spacing|margin|padding|align|gap/)                         return "Espacement / alignement"
		if (t ~ /overflow|ellipsis|truncat|wrap|scroll/)                    return "Débordement / scroll / troncature"
		if (t ~ /icon/)                                                     return "Icône"
		if (t ~ /border|shadow|z-index/)                                    return "Bordure / ombre"
		if (t ~ /[- ]size|width|height|layout|responsive|position|display/) return "Dimension / layout / responsive"
		return "Autre UI (style, slot, panel…)"
	}
	$2 ~ /graphique/ { c[subg(tolower($3))]++ }
	END { for (k in c) printf "%3d  %s\n", c[k], k | "sort -rn" }' <<<"$all"
	echo "## Comportement / logique"
	awk -F'\t' '
	function subl(t) {
		if (t ~ /tooltip|dialog|modal|popover|dropdown|popup/)                                                   return "Overlays (tooltip, dialog, modal, popover)"
		if (t ~ /select|filter.?pill/ && t ~ /request|lookup|loader|total|paginat|reload|data source|homonym|api/) return "Selects : chargement et requêtes API"
		if (t ~ /select|filter.?pill|option/)                                                                    return "Selects et filter pills : sélection et valeur"
		if (t ~ /input|date|rich.?text|duration|caret|paste|erase|comment|read-more/)                           return "Champs de saisie : valeur et édition"
		if (t ~ /transform|typing|link|optional/)                                                                return "Typage et API publique"
		return "Autre logique"
	}
	$2 ~ /Comportement/ { c[subl(tolower($3))]++ }
	END { for (k in c) printf "%3d  %s\n", c[k], k | "sort -rn" }' <<<"$all"
	;;
*)
	sed -n '2,15p' "$0" >&2
	exit 1
	;;
esac
