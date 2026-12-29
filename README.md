# Atharva Deshmukh

[Live portfolio](https://ad2546.github.io/atharva_portfolio/)

## Development

Run `npm ci --ignore-scripts`, then `npx playwright install chromium --only-shell`.
Run `sh build.sh && npm test` to assemble the static site and check five viewport widths. Open `dist/index.html` to preview it.

Pull requests to master run the browser tests. Each push to master, including merges, deploys the tested artifact through GitHub Pages. To redeploy, run Portfolio manually on master. For rollback, revert the affected change through a pull request. The build copies only public site files. Add new assets explicitly in build.sh.

## Design guidelines

Use DM Sans on warm white, with an evergreen introduction and amber for moving signals. Keep the header wordmark typographic. Use 88% of the viewport up to 1180px, stacking sections at 800px. Explain visualizations through text, hover, focus and touch. Respect reduced motion and keep a pause control available.

Bectran results are self-reported. The cost chart uses the initial cost as a 100% baseline. Each flag represents a deal, independent of deal size. The combined MRR is distinct from generated pipeline.

DM Sans is distributed under the SIL Open Font License in assets/dm-license.txt. Brand marks belong to their respective owners. The tool icons come from company favicons, Zapier (Salesforce and Wiza) and HubSpot Marketplace (Chorus.ai).
