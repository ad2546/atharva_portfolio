#!/bin/sh
set -eu
sh build.sh
export ENABLE_BRIEFS=1 HOST=127.0.0.1 PORT=4173
if [ -r /etc/ssl/cert.pem ]; then export SSL_CERT_FILE="${SSL_CERT_FILE:-/etc/ssl/cert.pem}"; fi
exec node --env-file-if-exists=.env server.mjs
