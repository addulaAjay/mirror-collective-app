#!/bin/bash
# PreToolUse(Bash) guard: refuse to cut an iOS archive from untested code.
#
# On 2026-12-06 the 1.1.1 (39) archive was built without running jest first.
# MARKETING_VERSION had moved to 1.1.1 but APP_VERSION in config.ts was still
# '1.1.0', so the binary identified itself to the server as the previous
# release. The server gates the subscription_required 403 on X-App-Version, so
# that archive would have degraded paywall routing silently. The repo already
# had a test for exactly this (src/constants/config/appVersion.test.ts) - it
# simply never ran. This makes the archive depend on it.
#
# Reads the hook payload on stdin; emits a deny decision only for an archive
# command whose suite is red. Always exits 0: a broken guard must not block
# unrelated work.
set -uo pipefail
payload=$(cat)
cmd=$(printf '%s' "$payload" | jq -r '.tool_input.command // ""' 2>/dev/null) || exit 0
case "$cmd" in
  *xcodebuild*archive*) ;;
  *) exit 0 ;;
esac

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
if (cd "$root" && npx jest --silent --ci >/dev/null 2>&1); then
  exit 0
fi
cat <<'JSON'
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"jest is failing - do not archive untested code. Run `npm test` in MirrorCollectiveApp and fix it first. This guard exists because the 1.1.1 (39) archive shipped a stale APP_VERSION that a passing test would have caught."}}
JSON
exit 0
