const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

async function test() {
  const browser = await chromium.launch();
  try {
    for (const width of [320, 390, 768, 1024, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('requestfailed', request => errors.push(request.url()));
      await page.goto(pathToFileURL('dist/index.html').href);
      await page.evaluate(() => document.fonts.ready);
      assert.deepEqual(errors, []);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert(await page.evaluate(() => Array.from(document.images).every(img => img.naturalWidth)));
      assert(await page.evaluate(() => Array.from(document.querySelectorAll('a[href^="#"]')).every(a => document.querySelector(a.hash))));
      if (process.env.PREVIEW) await page.screenshot({path: '/tmp/portfolio-' + width + '.png'});
      await page.click('#pause');
      assert(await page.evaluate(() => document.querySelector('#machine').animationsPaused()));
      await page.click('#pause');
      assert(!await page.evaluate(() => document.querySelector('#machine').animationsPaused()));
      await page.locator(".stage").first().scrollIntoViewIfNeeded();
      await page.hover('.stage');
      assert(await page.isVisible('#tip'));
      await page.keyboard.press('Escape');
      assert(!await page.isVisible('#tip'));
      await page.click('.primary');
      assert(page.url().endsWith('#experience'));
      if (process.env.PREVIEW) await page.screenshot({path: '/tmp/results-' + width + '.png'});
      assert.deepEqual(errors, []);
      for (const link of await page.locator("#blog .project").all()) {
        const article = await link.getAttribute("href");
        await page.goto(pathToFileURL("dist/" + article + "index.html").href);
        assert(await page.isVisible("article h1"));
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        await page.goBack();
      }
      assert.deepEqual(errors, []);
      await page.close();
      console.log('Passed at ' + width + 'px');
    }
  } finally {
    await browser.close();
  }
}

test().catch(error => { console.error(error); process.exitCode = 1; });
