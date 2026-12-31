FROM node:22-alpine
WORKDIR /app
COPY --chown=node:node build.sh case.html case.js hero-scene.js index.html brief.html listen.js mode.js research.js portfolio.js render.mjs profile.json posts.json gtm-guides.json server.mjs brief-server.mjs counts.mjs ./
COPY --chown=node:node styles/portfolio.css styles/
COPY --chown=node:node assets/meadow.webm assets/meadow-loop.mp4 assets/meadow-small.mp4 assets/Atharva-Deshmukh-GTM.pdf assets/allura-license.txt assets/mark.svg assets/brand.png assets/brand-dark.png assets/brand-logo.png assets/meadow.jpg assets/hills.jpg assets/news-normal.woff2 assets/news-italic.woff2 assets/news-license.txt assets/cursor.svg assets/cursor-active.svg assets/preview.png assets/dm.woff2 assets/dm-license.txt assets/
COPY --chown=node:node assets/tools/ assets/tools/
COPY --chown=node:node assets/blog/ assets/blog/
COPY --chown=node:node assets/audio/ assets/audio/
RUN mkdir dist && chown node:node dist
USER node
CMD ["sh", "-c", "sh build.sh && exec node server.mjs"]
