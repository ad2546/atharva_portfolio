# Atharva Deshmukh

[Live portfolio](https://ad2546.github.io/atharva_portfolio/)

## Development

Run `npm ci --ignore-scripts`, then `npx playwright install chromium --only-shell`.
Run `sh build.sh && npm test` to assemble the static site and check seven viewport sizes. Open `dist/index.html` to preview it.

Pull requests to master run the browser tests. Each push to master, including merges, deploys the tested artifact through GitHub Pages. To redeploy, run Portfolio manually on master. For rollback, revert the affected change through a pull request. The build copies only public site files. Add new assets explicitly in build.sh.

## Design guidelines

Use Newsreader for headings and DM Sans for body text. Pair the full-width meadow photograph with centered white type. Keep the experience section and independent toolkit separate. Use an 88% content width up to 1160px and stack below 800px. Preserve reduced motion and keyboard and touch tooltips.


DM Sans and Newsreader use the SIL Open Font License. See assets/dm-license.txt and assets/news-license.txt. Brand marks belong to their respective owners. The tool icons come from company favicons, Zapier (Salesforce and Wiza) and HubSpot Marketplace (Chorus.ai).

## Publishing and hosting

Edit profile.json, index.html and posts.json. Article slugs become public paths. Publication dates use UTC. The daily Actions build picks up scheduled articles. The source repository is public, including future articles. Only commit publishable material.

Run `npm run build && npm start` with Node 22 or later. The server uses PORT (default 3000), serves the built site, and provides /health and /api/articles?q=crm. The Pages version includes a static profile.json, RSS feed and sitemap. Set SITE_URL before building to change the canonical origin. The default is the existing GitHub Pages URL.

For Railway, connect the master branch with the repository root as the service directory. The Dockerfile runs the build at startup. Generate a public domain for the service. Leave SITE_URL unset for a mirror. If moving the primary site, configure the same SITE_URL on both hosts, including a trailing slash. Restart the Railway service for scheduled publication dates or deploy on the publication day. Submit sitemap.xml on the chosen canonical host in Search Console.

## Local competitor brief

Use Node 22.9+ and Python 3.12 with curl on PATH. Run these from the project directory.

```sh
uv venv --python 3.12 .venv
uv pip install -r requirements.txt
sh local.sh
```

Visit http://127.0.0.1:4173/competitor-brief/. Restart the server after changes. The public static build contains a fictional sample and never submits contact details. The local app binds to loopback. It saves consented submissions to .private/requests.sqlite3 on this Mac. Inspect them in a private terminal using `.venv/bin/python brief.py leads`. The database contains personal data in plain text. Keep it outside dist and delete records when no longer needed.

Optional keys go in a private .env file in the project directory. Set DEEPSEEK_API_KEY for DeepSeek Flash summaries and BRAVE_SEARCH_API_KEY for public search discovery. Restart sh local.sh after setting keys. Never put these values into browser code or commit them. Without keys the app uses Scrapling to extract dated items from public website feeds and articles. Use the competitor’s domain, such as example.com. Searches use the seven complete UTC days before today. A missing result does not establish that a company posted nothing.

Brave searches public indexed LinkedIn snippets without signing in to LinkedIn. Role attribution depends on available evidence and AI classification. Verify the source links before quoting a claim. One accepted request can use up to seven Brave searches and one DeepSeek call. Five accepted requests per UTC day share one SQLite quota. Failed upstream requests still count. Name, email and company are stored locally and excluded from provider payloads. No email is sent.

Run `.venv/bin/python -m unittest test_brief` and `npm run build && npm test`. The standard Docker image serves the portfolio only. To host briefs later, include the Python worker, Python 3.12 dependencies and curl, set ENABLE_BRIEFS=1 and BRIEF_ORIGIN to the HTTPS origin, and mount a persistent private directory via BRIEF_DIR. Use one service replica with SQLite.

## Discovery and sessions

Open /competitor-brief/ to research a company. The server issues an opaque HTTP-only session cookie and runs the worker independently of the page. Reloading restores the active request or the last report for two hours of inactivity, until a server restart, or until the visitor starts a new brief. Form drafts and tab selection stay in sessionStorage for the tab. New brief clears the session report and draft, leaving the consented contact record in SQLite. The public Markdown never contains private reports.

The Node server supports Accept: text/markdown and every page links to its own index.md. The root llms.txt lists the public Markdown documents. Set SITE_URL when building for a different domain. The local launcher uses loopback links.

LOCAL_COUNTS=1 enables anonymous aggregate counts in .private/traffic-YYYY-MM-DD.json. Counts include page requests, automatic tests, refreshes and link actions. They do not identify unique visitors or measure search position. Raw destinations, IPs, form values and query strings are not recorded by the counter.
