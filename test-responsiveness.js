const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

async function test() {
  const browser = await chromium.launch();
  try {
    const brief = await browser.newPage({ reducedMotion:'reduce', viewport:{width:1280,height:650} });
    await brief.goto(pathToFileURL('dist/competitor-brief/index.html').href);
    assert.equal(await brief.locator('nav .free-link').count(),0);
    await brief.close();
    for (const [width,height] of [[320,568],[390,844],[768,1024],[844,390],[667,320],[1024,768],[1440,900]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('requestfailed', request => {
        if (request.resourceType()==='media' && request.failure()?.errorText==='net::ERR_ABORTED') return;
        errors.push(request.url()+' '+request.failure()?.errorText);
      });
      await page.goto(pathToFileURL('dist/index.html').href);
      await page.evaluate(() => document.fonts.ready);
      const consent = page.getByRole('button', {name:'Essential only'});
      if (await consent.isVisible()) {
        await consent.click();
        assert(!await page.locator('.privacy-panel').isVisible());
      }
      assert.equal(await page.locator(".hero h1").textContent(), "GTM Analyst");
      assert.equal(await page.locator("#blog img").count(),0);
      assert.equal(await page.evaluate(() => document.querySelector("#experience").getBoundingClientRect().top), height);
      assert(await page.evaluate(() => {
        const rect = selector => document.querySelector(selector).getBoundingClientRect();
        return rect("header").bottom <= rect(".hero h1").top && rect(".profile-links").bottom <= rect(".view-switch").top;
      }));
      assert.deepEqual(errors, []);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert(await page.evaluate(() => Array.from(document.images).every(img => img.naturalWidth)));
      assert(await page.evaluate(() => Array.from(document.querySelectorAll('a[href^="#"]')).every(a => document.querySelector(a.hash))));
      if (process.env.PREVIEW) await page.screenshot({path: '/tmp/portfolio-' + width + '.png'});
      assert.equal(await page.locator('.hero .free-link').getAttribute('href'),'competitor-brief/');
      assert(await page.isVisible('.hero a[download]'));
      await page.waitForFunction(()=>document.querySelector('video').currentTime>0,{},{timeout:5000});
      await page.click('#pause');
      assert(await page.evaluate(() => document.body.classList.contains('paused')));
      await page.click('#pause');
      await page.mouse.wheel(0,height);
      await page.waitForFunction(()=>document.querySelector('#experience').getBoundingClientRect().top < innerHeight/2);
      assert(await page.evaluate(() => {
        const css = selector => getComputedStyle(document.querySelector(selector));
        return parseFloat(css('.role-overview').paddingTop) >= 10 &&
          css('.role-heading').display === 'grid' &&
          parseFloat(css('.focus-switch button').borderRadius) >= 20 &&
          document.querySelector('link[rel=stylesheet]').href.includes('?v=');
      }), 'Experience layout and versioned styles must load');
      await page.locator(".stage").first().scrollIntoViewIfNeeded();
      assert(await page.evaluate(() => ["body", ".role-heading", "a", "#flow-toggle", ".stage img", ".chart i"].every(selector => {
        const cursor = getComputedStyle(document.querySelector(selector)).cursor;
        return cursor.includes("cursor") && !cursor.includes("help") && !cursor.includes("none");
      })));
      await page.hover('.stage');
      assert(await page.isVisible('#tip'));
      await page.keyboard.press('Escape');
      assert(!await page.isVisible('#tip'));
      if(width<=950) await page.click("#menu-toggle");
      await page.click('nav a[href="#experience"]');
      await page.waitForFunction(()=>Math.abs(document.querySelector('#experience').getBoundingClientRect().top-document.querySelector('.site-bar').offsetHeight-8)<2);
      for (const [panel, metric] of [['pipeline','20+'], ['intel','90%+'], ['deal-review','3,000+']]) {
        await page.click('[aria-controls="' + panel + '"]');
        assert.equal(await page.locator('.case-view:visible').count(), 1);
        const view = page.locator('#' + panel);
        assert(await view.isVisible());
        assert.equal(await view.locator('.scope-stat strong').innerText(), metric);
        const point = view.locator('[data-tip]').first();
        await point.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
        await point.click();
        assert(await page.isVisible('#tip'));
        await page.keyboard.press('Escape');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      }
      if (process.env.PREVIEW) await page.screenshot({path: '/tmp/results-' + width + '.png'});
      assert.deepEqual(errors, []);
      const demo = await browser.newPage({ viewport:{width,height}, reducedMotion:'reduce' });
      await demo.goto(pathToFileURL('dist/sales-intelligence/index.html').href);
      if(await demo.getByText('Essential only').isVisible()) await demo.getByText('Essential only').click();
      assert.equal(await demo.isVisible('#menu-toggle'),width<=950);
      if(width<=950){
        await demo.click('#menu-toggle');
        assert(await demo.isVisible('#main-nav'));
        await demo.keyboard.press('Escape');
        assert(!await demo.isVisible('#main-nav'));
      }
      await demo.selectOption('#step','Decision');
      assert.equal(await demo.locator('#rows button').count(),2);
      await demo.click('#rows button:last-child');
      await demo.click('#inspect');
      await demo.click('[data-answer=draft]');
      assert.match(await demo.innerText('#answer'),/Thursday/);
      await demo.selectOption('#channel','Inbound');
      assert.equal(await demo.locator('#rows button').count(),0);
      await demo.click('#reset');
      assert.equal(await demo.locator('#rows button').count(),4);
      assert.equal(await demo.evaluate(()=>document.documentElement.scrollWidth),width);
      await demo.close();
      for (const link of await page.locator("#blog .project").all()) {
        const article = await link.getAttribute("href");
        await page.goto(pathToFileURL("dist/" + article + "index.html").href);
        assert(await page.isVisible("article h1"));
        assert(await page.isVisible("article img.note-art"));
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
