#!/usr/bin/env bash
# Installs the Draw plugin (plugins/draw) in a WordPress plugins folder, built from this repository: the editor bundle (the TypeScript
# packages) and the PHP package copied in lib/, so the plugin runs both from what is here. Run it again after a change.
#
# Usage: bin/install-local.sh <path to wp-content/plugins> [wp command to activate with, e.g. "studio wp"]
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
target="${1:?Usage: bin/install-local.sh <path to wp-content/plugins> [wp command]}/draw"
npm --prefix "$here" run build:plugin >/dev/null
rm -rf "$target"
mkdir -p "$target/lib"
rsync -a --exclude src --exclude build.mjs --exclude tsconfig.json "$here/plugins/draw/" "$target/"
rsync -a "$here/packages/php/src/" "$target/lib/"
echo "Draw installed in $target"
if [ -n "${2:-}" ]; then
	(cd "$(dirname "$target")/../.." && $2 plugin activate draw)
fi
