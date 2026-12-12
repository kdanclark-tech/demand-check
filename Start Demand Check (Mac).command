#!/bin/bash
# Double-click this file to start Demand Check.
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$HOME/.homebrew/bin:$PATH"

if ! command -v node >/dev/null 2>&1; then
  echo "Node isn't installed yet."
  echo "Install it from https://nodejs.org (the LTS button), then double-click this file again."
  open "https://nodejs.org"
  read -n 1 -s -r -p "Press any key to close."
  exit 1
fi

MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$MAJOR" -lt 18 ]; then
  echo "Your Node is too old (version $MAJOR). Install the newest one from https://nodejs.org"
  open "https://nodejs.org"
  read -n 1 -s -r -p "Press any key to close."
  exit 1
fi

(sleep 1.5 && open "http://localhost:4321") &
node server.js
