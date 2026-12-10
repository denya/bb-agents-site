#!/bin/sh
# The one gate for this public repository: GitHub Actions (.github/workflows/ci.yml)
# and the pre-push hook (.githooks/pre-push) both run it.
#   scripts/ci-local.sh                 CI: every commit of HEAD
#   scripts/ci-local.sh RANGE-ARGS…     pre-push: the commits the push publishes
# Steps: privacy (identities: GitHub noreply or the owner's own address, D-001;
# denylist values outside .privacy-allow in the tree and in added lines), security
# (gitleaks over the pushed history, bun audit), lint, build. Never skip it with --no-verify.
set -eu
root="$(git rev-parse --show-toplevel)"
for v in $(env | sed -n 's/^\(GIT_[A-Z_]*\)=.*/\1/p'); do unset "$v"; done
cd "$root"
want="$(tr -d ' \n' < .bun-version)"
have="$(bun --version)"
[ "$have" = "$want" ] || { echo "ci-local: bun $have, CI uses $want (.bun-version)" >&2; exit 1; }
[ -d node_modules ] || bun install --frozen-lockfile
fail=0
if [ "$#" -gt 0 ]; then revs="$*"; else revs="HEAD"; fi
echo "ci-local: privacy (identities)"
# shellcheck disable=SC2086
# D-001 (owner, 02.12): the owner's own address is allowed and never rewritten. Kept as
# the SHA-256 of the lower-cased address (as in the plugin's privacy guard), so this
# public file does not spell it.
owner_sha=21f32cee405d355c90b8a369e9707cc76f42e99c3188d4e3d28b770ddac31f88
allowed() {
  case "$1" in *@users.noreply.github.com) return 0 ;; esac
  [ "$(printf '%s' "$1" | tr 'A-Z' 'a-z' | shasum -a 256 | cut -d' ' -f1)" = "$owner_sha" ]
}
bad=""
# shellcheck disable=SC2086
for line in $(git log --format='%h,%ae,%ce' $revs | sort -u); do
  h=${line%%,*}; rest=${line#*,}; ae=${rest%%,*}; ce=${rest#*,}
  { allowed "$ae" && allowed "$ce"; } || bad="$bad $h"
done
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
echo "ci-local: security (gitleaks)"
gwant="$(tr -d ' \n' < .gitleaks-version)"
command -v gitleaks >/dev/null 2>&1 || { echo "security: gitleaks is not on PATH (want $gwant)" >&2; exit 1; }
ghave="$(gitleaks version | tr -d ' \n')"
[ "$ghave" = "$gwant" ] || { echo "security: gitleaks $ghave, the gate uses $gwant (.gitleaks-version)" >&2; exit 1; }
gitleaks git --no-banner --redact --log-level warn --config .gitleaks.toml --log-opts="$revs" . \
  || { echo "security: gitleaks found a secret (see above)" >&2; exit 1; }
echo "ci-local: security (bun audit, high and critical)"
ignores=$(grep -v '^#' .audit-waivers 2>/dev/null | awk 'NF {print "--ignore=" $1}')
# shellcheck disable=SC2086
bun audit --audit-level=high $ignores \
  || { echo "security: bun audit failed: fix it, or waive it in .audit-waivers with a card" >&2; exit 1; }
echo "ci-local: lint"
bunx biome lint --diagnostic-level=error .
echo "ci-local: build"
node build.mjs >/dev/null
echo "ci-local: ok"
