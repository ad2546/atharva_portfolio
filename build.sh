#!/bin/sh
set -eu
mkdir -p dist/assets dist/styles
cp portfolio.js index.html robots.txt dist/
cp assets/mark.svg assets/cursor.svg assets/dm.woff2 assets/dm-license.txt dist/assets/
cp -R assets/tools dist/assets/
cp styles/portfolio.css dist/styles/
