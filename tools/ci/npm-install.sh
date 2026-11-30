#!/usr/bin/env bash
# npm install with retries: llama.rn's postinstall downloads native archives from GitHub
# releases, and a single 504 there used to fail the whole build.
for attempt in 1 2 3 4; do
  npm install --no-audit --no-fund && exit 0
  echo "npm install failed (attempt $attempt), retrying in $((attempt * 20))s"
  sleep $((attempt * 20))
done
exit 1
