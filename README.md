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

Optional keys go in a private .env file. DEEPSEEK_API_KEY enables AI summaries. To enable one-time email delivery, configure RESEND_API_KEY and BRIEF_FROM with a verified sender address. Restart sh local.sh after changes. Resend sends the visitor a plain text report and copies the profile email by BCC. No emails are queued when delivery is disabled.

Scrapling reads the company website and Bing RSS search results without a search key. Public LinkedIn and X coverage is incomplete. Results use dates derived from recognizable post IDs rather than the search feed refresh time. Mentions may be third-party posts. Always verify the author. One accepted competitor request includes website checks, up to five index lookups and at most one DeepSeek call. All visitors share five requests per UTC day in one SQLite database, including failed upstream attempts. Refreshes reuse the session. Keep this database persistent.

Run `.venv/bin/python -m unittest test_brief` and `npm run build && npm test`. The standard Docker image serves the portfolio only. To host briefs later, include the Python worker, Python 3.12 dependencies and curl, set ENABLE_BRIEFS=1 and BRIEF_ORIGIN to the HTTPS origin, and mount a persistent private directory via BRIEF_DIR. Use one service replica with SQLite.

## Discovery and sessions

Open /competitor-brief/ to research a company. The server issues an opaque HTTP-only session cookie and runs the worker independently of the page. Reloading restores the active request or the last report for two hours of inactivity, until a server restart, or until the visitor starts a new brief. Form drafts and tab selection stay in sessionStorage for the tab. New brief clears the session report and draft, leaving the consented contact record in SQLite. The public Markdown never contains private reports.

The Node server supports Accept: text/markdown and every page links to its own index.md. The root llms.txt lists the public Markdown documents. Set SITE_URL when building for a different domain. The local launcher uses loopback links.

## Consent and campaign attribution

LOCAL_COUNTS=1 enables the first-party consent panel and event endpoint on the Node server. Cookie settings in the footer lets visitors change their choice. After opt-in, a 30-day random browser ID links page views, click targets and form submission attempts to the most recent tagged visit. Browser IDs remain separate from leads. Visits can span multiple sessions and do not identify a person. Avoid personal details in campaign tags.

Example campaign link: http://127.0.0.1:4173/?utm_source=linkedin&utm_medium=social&utm_campaign=gtm_roles&utm_content=bio

Run `node traffic.mjs` privately to see campaigns, browser IDs and clicks. Raw events live in .private/events-YYYY-MM-DD.jsonl. Deleting cookies stops future tracking, while existing files remain until manually removed. Keep logs outside the public build. Static Pages has no event endpoint or live worker.

## Free hosted deployment

Production uses GitHub Pages with the public BACKEND_URL and PUBLIC_KEY repository variables. Build without those variables for a sample-only static site. Apply supabase/portfolio.sql once to a fresh Supabase project. Store a random 32-byte hex token as the PORTFOLIO_WORKER_KEY Actions secret and insert only its lowercase SHA-256 hex digest into portfolio.worker. Never place a Supabase secret key in the build.

The research workflow checks for queued domains every ten minutes on master. GitHub schedules can be delayed. Manual runs use the same queue. Supabase limits requests to five per UTC day, retains contacts for 90 days, and expires access to reports after two hours. Scheduled polling cleans up expired data. Only the domain and an unrelated job ID go to the worker. No paid AI or email API runs in production. Keep the repository public and use standard GitHub-hosted Linux runners.

In the private Supabase SQL editor, inspect leads and opted-in events with the queries below. Keep results private. Public clients cannot read either table. Analytics records browser IDs separately from contact requests and retains events for 30 days, up to 1,000 per UTC day.

```sql
select created,domain,contact from portfolio.jobs order by created desc;
select created,data from portfolio.events order by created desc limit 100;
```

## Article audio

Before publishing new or revised article text, run `.private/kokoro/env/bin/python narrate.py` from the project root. For a fresh checkout, create a Python 3.12 virtual environment and install kokoro-onnx==0.7.0 and num2words. Keep kokoro-v1.0.onnx and voices-v1.0.bin from the [Kokoro ONNX model release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.1) in ~/.cache/portfolio-kokoro. The script uses Node to segment sentences and FFmpeg to encode MP3 audio. Commit the generated MP3 and matching JSON timings in assets/audio with the article. The build checks the spoken text against posts.json. The browser uses the audio played ranges for the percentage heard and current playback position for the timeline.
