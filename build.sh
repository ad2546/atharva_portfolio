#!/bin/sh
set -eu
mkdir -p dist/assets dist/styles
cp hero-scene.js case.js portfolio.js listen.js mode.js research.js dist/
cp assets/meadow.webm assets/meadow-loop.mp4 assets/meadow-small.mp4 assets/Atharva-Deshmukh-GTM.pdf assets/allura-license.txt assets/mark.svg assets/brand.png assets/brand-dark.png assets/brand-logo.png assets/meadow.jpg assets/hills.jpg assets/news-normal.woff2 assets/news-italic.woff2 assets/news-license.txt assets/cursor.svg assets/cursor-active.svg assets/preview.png assets/dm.woff2 assets/dm-license.txt dist/assets/
cp -R assets/tools dist/assets/
cp -R assets/blog dist/assets/
mkdir -p dist/assets/audio
cp assets/audio/*.mp3 dist/assets/audio/
cp styles/portfolio.css dist/styles/
node render.mjs
