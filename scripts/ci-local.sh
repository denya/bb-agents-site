#!/bin/sh
# The one gate for this public repository: GitHub Actions (.github/workflows/ci.yml)
# and the pre-push hook (.githooks/pre-push) both run it.
#   scripts/ci-local.sh                 CI: every commit of HEAD
#   scripts/ci-local.sh RANGE-ARGS…     pre-push: the commits the push publishes
# Steps: privacy (noreply identities; denylist values outside .privacy-allow in the
# tree and in added lines), lint, build. Never skip it with --no-verify.
set -eu
root="$(git rev-parse --show-toplevel)"
for v in $(env | sed -n 's/^\(GIT_[A-Z_]*\)=.*/\1/p'); do unset "$v"; done
cd "$root"
[ -d node_modules ] || bun install --frozen-lockfile
fail=0
if [ "$#" -gt 0 ]; then revs="$*"; else revs="HEAD"; fi
echo "ci-local: privacy (identities)"
# shellcheck disable=SC2086
bad=$(git log --format='%h %ae %ce' $revs | awk '$2 !~ /@users\.noreply\.github\.com$/ || $3 !~ /@users\.noreply\.github\.com$/ {print $1}')
if [ -n "$bad" ]; then echo "privacy: commits with a non-noreply author or committer: $bad" >&2; fail=1; fi
list=""
for f in "${BB_AGENTS_PRIVATE_DENYLIST:-}" "$HOME/.config/bb-plugin-agents/private-denylist"; do
  [ -n "$f" ] && [ -f "$f" ] && list="$f" && break
done
if [ -n "$list" ]; then
  echo "ci-local: privacy (denylist)"
  allow=$(grep -v '^#' .privacy-allow 2>/dev/null | tr 'A-Z' 'a-z' || true)
  while IFS= read -r v; do
    [ -z "$v" ] && continue
    lv=$(printf '%s' "$v" | tr 'A-Z' 'a-z')
    printf '%s\n' "$allow" | grep -qxF -- "$lv" && continue
    if git grep -q -i -w -F -- "$v" HEAD -- . ':!.privacy-allow' 2>/dev/null; then
      echo "privacy: a private value (${#v} chars) in the tree" >&2; fail=1
    fi
    # shellcheck disable=SC2086
    if git log -p --format= $revs -- . ':!.privacy-allow' | grep '^+' | grep -q -i -w -F -- "$v"; then
      echo "privacy: a private value (${#v} chars) in the pushed history" >&2; fail=1
    fi
  done < "$list"
else
  echo "ci-local: no denylist here (CI without the secret): identities only"
fi
[ "$fail" -eq 0 ] || exit 1
echo "ci-local: lint"
bunx biome lint --diagnostic-level=error .
echo "ci-local: build"
node build.mjs >/dev/null
echo "ci-local: ok"
