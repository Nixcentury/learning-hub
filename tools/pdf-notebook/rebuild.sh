#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
out="$(cd ../../public/pages/tools/notebook && pwd)"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
sha=6682d3279ca95a802400148470a97bd0cdb54eb3
curl -fsSL "https://codeload.github.com/swimmingbrain/brainotes/zip/$sha" -o "$tmp/source.zip"
unzip -q "$tmp/source.zip" -d "$tmp"
cp hub-* build.mjs "$tmp/brainotes-$sha/"
cd "$tmp/brainotes-$sha"
pnpm install --frozen-lockfile --ignore-scripts
mv tsconfig.json tsconfig.kit.json
node build.mjs "$out"
