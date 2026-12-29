# Atharva Deshmukh

[Live portfolio](https://ad2546.github.io/atharva_portfolio/)

## Development

Run `npm ci --ignore-scripts`, then `npx playwright install chromium --only-shell`.
Run `sh build.sh && npm test` to assemble the static site and check five viewport widths. Open `dist/index.html` to preview it.

Pull requests to master run the browser tests. Each push to master, including merges, deploys the tested artifact through GitHub Pages. To redeploy, run Portfolio manually on master. For rollback, revert the affected change through a pull request. The build copies only public site files. Add new assets explicitly in build.sh.

## Design guidelines

Use Geist with a white canvas, near-black headings, slate body text and a single blue accent for actions and diagrams. Keep brand colors in the tool strip. Align the introduction and experience headings to the same left edge. Use 88% of the viewport up to 1140px, stacking sections at 760px. Keep paragraphs below 65 characters per line where possible. Pair charts with text equivalents and attribute results to their original role.

Geist is distributed under the SIL Open Font License in assets/OFL.txt. Brand marks belong to their respective owners. The tool icons come from company favicons, Zapier (Salesforce and Wiza) and HubSpot Marketplace (Chorus.ai).
