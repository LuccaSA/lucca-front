#!/usr/bin/env bash
# Publishes the package of the current directory with $NPM_PUBLISH_COMMAND, as set by publish.yml.
#
# Published and staged versions share one version index on the npm registry, and the version comes
# from the git tag: when it already exists, an earlier attempt of the same run pushed it. The package
# is then skipped with a warning instead of failing the job, so that re-running a publish that failed
# halfway resumes at the first package left to publish.
set -uo pipefail
: "${NPM_PUBLISH_COMMAND:?is not set, publish.yml sets it from the git tag}"

package="$(node -p "const { name, version } = require('./package.json'); name + '@' + version")"
# Kept out of the package directory, which npm packs into the tarball
log="$(mktemp)"
trap 'rm -f "$log"' EXIT

# shellcheck disable=SC2086 # the command line is split into words on purpose
$NPM_PUBLISH_COMMAND 2>&1 | tee "$log"
status=$?

if [ "$status" -ne 0 ] && grep -q 'previously published version' "$log"; then
	echo "::warning title=Package skipped::$package already exists on the registry, published or staged by an earlier attempt: skipped."
	exit 0
fi

exit "$status"
