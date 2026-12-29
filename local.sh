#!/bin/sh
set -eu
sh build.sh
export ENABLE_BRIEFS=1 HOST=127.0.0.1 PORT=4173
exec node --env-file-if-exists=.env server.mjs
