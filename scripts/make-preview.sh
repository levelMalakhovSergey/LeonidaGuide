#!/usr/bin/env bash
# Builds a static preview of apps/web for hosting as a Claude artifact.
# The artifact host reserves paths starting with "_", so _next is renamed to nx.
set -euo pipefail
cd "$(dirname "$0")/../apps/web"
# API routes (the AI chat) need a server; a static export can't contain them, so park them during the build.
mkdir -p ../../.preview-tmp && mv app/api ../../.preview-tmp/api
trap 'mv ../../.preview-tmp/api app/api && rmdir ../../.preview-tmp' EXIT
STATIC_EXPORT=1 npx next build
rm -rf ../../preview && cp -r out ../../preview && cd ../../preview
cp ru/index.html index.html && cp ru/index.txt index.txt
mv _next nx && grep -rl "/_next/" . | xargs sed -i 's#/_next/#/nx/#g'
rm -rf 404 404.html nx/static/*/_buildManifest.js nx/static/*/_ssgManifest.js nx/static/chunks/app/_not-found nx/static/chunks/pages
find . -type d -empty -delete
echo "Preview ready in ./preview"
