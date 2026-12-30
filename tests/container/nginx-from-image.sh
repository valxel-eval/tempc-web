#!/bin/sh
# Runs the nginx of a built image as if it were a local binary, for the container tests: NGINX_BIN
# points here and NGINX_IMAGE names the image. Host network and the same paths, so the tests' config,
# docroot and log work unchanged.
set -eu
repo=$(cd "$(dirname "$0")/../.." && pwd)
tmp=${TMPDIR:-/tmp}
exec docker run --rm --network host --user "$(id -u):$(id -g)" -v "$tmp:$tmp" -v "$repo:$repo:ro" \
  --entrypoint nginx "${NGINX_IMAGE:?set NGINX_IMAGE}" "$@"
