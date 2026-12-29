#!/bin/sh
set -eu
mkdir -p dist/assets dist/styles
cp index.html robots.txt dist/
cp assets/mark.svg assets/flow.svg assets/geist.woff2 assets/OFL.txt dist/assets/
cp -R assets/tools dist/assets/
cp styles/portfolio.css dist/styles/
