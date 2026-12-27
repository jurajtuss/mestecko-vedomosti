#!/usr/bin/env bash
set -euo pipefail

ROOT="$(git rev-parse --show-toplevel)"
chmod +x "$ROOT/.githooks/pre-commit" "$ROOT/tools/qa/skontroluj-balik.py" "$ROOT/tools/qa/over-nasadenie.py" "$ROOT/tools/qa/spusti-node-testy.py" 2>/dev/null || true
git -C "$ROOT" config core.hooksPath .githooks
echo "Aktívny git hook: core.hooksPath=$(git -C "$ROOT" config --get core.hooksPath)"
