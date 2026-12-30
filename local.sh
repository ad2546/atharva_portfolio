#!/bin/sh
set -eu
PUBLISH_COMPETITOR_BRIEF=1 SITE_URL=http://127.0.0.1:4173/ sh build.sh
export LOCAL_COUNTS=1 ENABLE_BRIEFS=1 HOST=127.0.0.1 PORT=4173
if [ -r /etc/ssl/cert.pem ]; then export SSL_CERT_FILE="${SSL_CERT_FILE:-/etc/ssl/cert.pem}"; fi
exec node --env-file-if-exists=.env server.mjs
