import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
const base = process.env.TEST_BASE || 'http://127.0.0.1:3000/';
const profile = JSON.parse(readFileSync('dist/profile.json'));
const get = async path => {
  const response = await fetch(new URL(path,base));
  assert.equal(response.status,200,path);
  return response.text();
};
assert.equal(await get('health'),'ok');
const home = await get('');
assert(home.includes('mailto:'+profile.email));
assert(!home.includes('@rit.edu'));
const sitemap = await get('sitemap.xml');
const feed = await get('feed.xml');
for(const article of profile.articles){
  const slug = article.url.slice(profile.url.length);
  const html = await get(slug);
  assert(html.includes('href="'+article.url+'"'));
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
  assert.equal(schema.headline,article.title);
  assert.equal(schema.author.name,profile.name);
  assert(home.includes('href="'+slug+'"'));
  assert(sitemap.includes(article.url));
  assert(feed.includes(article.url));
}
assert(JSON.parse(await get('api/articles?q=crm')).length);
for (const path of ['posts.json','server.mjs','.git/config','README.md']) {
  assert.equal((await fetch(new URL(path,base))).status,404);
}
console.log('Verified public routes, profile, feed, schema and sitemap');
