#!/usr/bin/env bash
set -euo pipefail

# Install this script outside the release directory before enabling the timer.
base=/opt/atconnect
repo=$base/repo
legacy=/opt/meshcentral
service=atconnect
mode=${1:-deploy}
[[ $mode == deploy || $mode == prepare ]] || { echo 'Usage: deploy.sh [prepare|deploy]' >&2; exit 2; }
[[ $EUID -eq 0 ]] || { echo 'Run as root' >&2; exit 1; }
[[ -d $repo/.git && -f $legacy/meshcentral-data/config.json ]] || { echo 'Repository or existing data missing' >&2; exit 1; }
exec 9>"$base/deploy.lock"
flock -n 9 || { echo 'Deployment already running'; exit 1; }
git -C "$repo" fetch origin master
sha=$(git -C "$repo" rev-parse --verify 'origin/master^{commit}')
release=$base/releases/$sha
mkdir -p "$base/releases"
if [[ ! -f $release/.ready ]]; then
  [[ ! -e $release ]] || { echo "Incomplete release: $release; inspect it before retrying" >&2; exit 1; }
  mkdir -p "$release/meshcentral"
  git -C "$repo" archive "$sha" | tar -x -C "$release/meshcentral"
  printf '%s\n' "$sha" > "$release/meshcentral/atconnect-build.txt"
  ln -s "$legacy/meshcentral-data" "$release/meshcentral-data"
  for name in meshcentral-files meshcentral-backups meshcentral-recordings; do
    mkdir -p "$legacy/$name"
    ln -s "$legacy/$name" "$release/$name"
  done
  mkdir -p "$release/meshcentral-web"
  if [[ -d $legacy/meshcentral-web ]]; then cp -a "$legacy/meshcentral-web/." "$release/meshcentral-web/"; fi
  (cd "$release/meshcentral" && npm ci --omit=dev)
  tools=$base/translation-tools
  if [[ ! -d $tools/node_modules/jsdom || ! -d $tools/node_modules/esprima ]]; then
    mkdir -p "$tools"
    npm install --prefix "$tools" --no-save --no-package-lock --ignore-scripts --no-audit --no-fund jsdom@26.1.0 esprima@4.0.1
  fi
  NODE_PATH="$tools/node_modules" node "$release/meshcentral/atconnect/generate-ru.js"
  node "$release/meshcentral/atconnect/scripts/setup.js" --root "$release" --theme-only
  touch "$release/.ready"
fi
echo "Prepared $release"
[[ $mode == deploy ]] || exit 0
[[ -L $base/current ]] || { echo 'Initialize current and the service first; see atconnect/README.md' >&2; exit 1; }
previous=$(readlink -f "$base/current")
[[ -f $previous/.ready ]] || { echo 'Current release is invalid' >&2; exit 1; }
exec_start=$(systemctl show "$service" -p ExecStart --value)
[[ $exec_start == *'/opt/atconnect/current/meshcentral/meshcentral.js'* ]] || { echo 'Service is not configured for current release' >&2; exit 1; }
systemctl is-active --quiet "$service" || { echo 'Service is not active' >&2; exit 1; }
[[ $previous != "$release" ]] || { echo 'Already deployed'; exit 0; }
switch_release() {
  ln -sfn "$1" "$base/current.next"
  mv -Tf "$base/current.next" "$base/current"
}
systemctl stop "$service"
if ! (umask 077; mkdir -p "$base/backups" && tar -czf "$base/backups/data-$(date -u +%Y%m%dT%H%M%SZ)-$$.tar.gz" -C "$legacy" meshcentral-data); then
  echo 'Data backup failed; starting previous service' >&2
  systemctl start "$service"
  exit 1
fi
if ! switch_release "$release"; then
  systemctl start "$service"
  exit 1
fi
if systemctl restart "$service" && sleep 5 && systemctl is-active --quiet "$service"; then
  echo "Deployed $sha"
else
  echo 'Service failed to start; restoring previous release' >&2
  switch_release "$previous"
  systemctl restart "$service"
  exit 1
fi
