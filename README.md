# Atharva Deshmukh

[Live portfolio](https://ad2546.github.io/atharva_portfolio/)

## Development

Run `npm ci --ignore-scripts`, then `npx playwright install chromium --only-shell`.
Run `sh build.sh && npm test` to assemble the static site and check five viewport widths. Open `dist/index.html` to preview it.

Pull requests to master run the browser tests. Each push to master, including merges, deploys the tested artifact through GitHub Pages. To redeploy, run Portfolio manually on master. For rollback, revert the affected change through a pull request. The build copies only public site files. Add new assets explicitly in build.sh.

## Design guidelines

Use Newsreader for headings and DM Sans for body text. Pair the full-width meadow photograph with centered white type. Keep the experience section and independent toolkit separate. Use an 88% content width up to 1160px and stack below 800px. Preserve reduced motion and keyboard and touch tooltips.


DM Sans and Newsreader use the SIL Open Font License. See assets/dm-license.txt and assets/news-license.txt. Brand marks belong to their respective owners. The tool icons come from company favicons, Zapier (Salesforce and Wiza) and HubSpot Marketplace (Chorus.ai).

## Publishing and hosting

Edit profile.json, index.html and posts.json. Article slugs become public paths. Publication dates use UTC. The daily Actions build picks up scheduled articles. The source repository is public, including future articles. Only commit publishable material.

Run `npm run build && npm start` with Node 22 or later. The server uses PORT (default 3000), serves the built site, and provides /health and /api/articles?q=crm. The Pages version includes a static profile.json, RSS feed and sitemap. Set SITE_URL before building to change the canonical origin. The default is the existing GitHub Pages URL.

For Railway, connect the master branch with the repository root as the service directory. The Dockerfile runs the build at startup. Generate a public domain for the service. Leave SITE_URL unset for a mirror. If moving the primary site, configure the same SITE_URL on both hosts, including a trailing slash. Restart the Railway service for scheduled publication dates or deploy on the publication day. Submit sitemap.xml on the chosen canonical host in Search Console.
