const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

async function test() {
  const browser = await chromium.launch();
  try {
    const brief = await browser.newPage({ reducedMotion:'reduce', viewport:{width:1280,height:650} });
    await brief.goto(pathToFileURL('dist/competitor-brief/index.html').href);
    const link = brief.locator('.free-link');
    await link.hover();
    const colors = () => link.evaluate(el => {
      const style = getComputedStyle(el);
      return [style.color,style.backgroundColor];
    });
    assert.deepEqual(await colors(), ['rgb(53, 78, 52)','rgb(250, 249, 244)']);
    await brief.evaluate(() => window.scrollTo(0,200));
    await brief.waitForSelector('.site-bar.scrolled', {timeout:3000});
    const box = await link.boundingBox();
    await brief.mouse.move(box.x+20,box.y+15);
    assert.deepEqual(await colors(), ['rgb(255, 255, 255)','rgb(35, 49, 34)']);
    await brief.close();
    for (const [width,height] of [[320,568],[390,844],[768,1024],[844,390],[667,320],[1024,768],[1440,900]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('requestfailed', request => errors.push(request.url()));
      await page.goto(pathToFileURL('dist/index.html').href);
      await page.evaluate(() => document.fonts.ready);
      const consent = page.getByRole('button', {name:'Essential only'});
      if (await consent.isVisible()) {
        await consent.click();
        assert(!await page.locator('.privacy-panel').isVisible());
      }
      assert(await page.evaluate(() => {
        const css = selector => getComputedStyle(document.querySelector(selector));
        return parseFloat(css('#experience').paddingTop) >= 48 &&
          css('.role-heading').display === 'grid' &&
          parseFloat(css('.focus-switch button').borderRadius) >= 20 &&
          document.querySelector('link[rel=stylesheet]').href.includes('?v=');
      }), 'Experience layout and versioned styles must load');
      assert.equal(await page.locator(".hero h1").textContent(), "GTM Analyst");
      assert.equal(await page.evaluate(() => document.querySelector("#experience").getBoundingClientRect().top), height);
      assert(await page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        return rect("header").bottom <= rect(".hero h1").top && rect(".actions").bottom <= innerHeight;
      }));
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
      assert(await page.evaluate(() => ["body", ".hero", "a", "#pause", ".stage img", ".chart i"].every(selector => {
        const cursor = getComputedStyle(document.querySelector(selector)).cursor;
        return cursor.includes("cursor") && !cursor.includes("help") && !cursor.includes("none");
      })));
      await page.hover('.stage');
      assert(await page.isVisible('#tip'));
      await page.keyboard.press('Escape');
      assert(!await page.isVisible('#tip'));
      await page.click('.primary');
      assert(page.url().endsWith('#experience'));
      await page.waitForFunction(() => {
        const bar = document.querySelector('.site-bar');
        const offset = document.querySelector('#experience').getBoundingClientRect().top;
        return bar.classList.contains('scrolled') && bar.getBoundingClientRect().top === 0 &&
          Math.abs(offset - bar.offsetHeight - 8) < 2;
      }, null, {timeout:5000});
      for (const panel of ['automation', 'research-view', 'funnel']) {
        await page.click('[aria-controls="' + panel + '"]');
        assert.equal(await page.locator('.case-view:visible').count(), 1);
        const view = page.locator('#' + panel);
        assert(await view.isVisible());
        assert.match(await view.innerText(), /Illustrative data/);
        await view.locator('[data-tip]').first().click();
        assert(await page.isVisible('#tip'));
        await page.keyboard.press('Escape');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      }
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
