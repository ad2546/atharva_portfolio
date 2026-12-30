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
assert.equal((await fetch(new URL('assets/Atharva-Deshmukh-GTM.pdf',base))).headers.get('content-type'),'application/pdf');
const home = await get('');
assert(home.includes('mailto:'+profile.email));
assert(!home.includes('@rit.edu'));
const sitemap = await get('sitemap.xml');
const archive = await get('gtm-field-notes/');
assert(home.includes('href="gtm-field-notes/"'));
assert(sitemap.includes(profile.url+'gtm-field-notes/'));
const feed = await get('feed.xml');
for(const article of profile.articles){
  const slug = article.url.slice(profile.url.length);
  const html = await get(slug);
  assert(html.includes('href="'+article.url+'"'));
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
  assert.equal(schema.headline,article.title);
  assert.equal(schema.author.name,profile.name);
  assert(archive.includes('href="../'+slug+'"'));
  assert(sitemap.includes(article.url));
  assert(feed.includes(article.url));
}
assert(JSON.parse(await get('api/articles?q=crm')).length);
for (const path of ['posts.json','server.mjs','.git/config','README.md']) {
  assert.equal((await fetch(new URL(path,base))).status,404);
}
console.log('Verified public routes, profile, feed, schema and sitemap');
assert(!home.includes('href="competitor-brief/"'));
assert(!sitemap.includes('/competitor-brief/'));
assert(!(await get('llms.txt')).includes('competitor-brief/index.md'));
for (const path of ['competitor-brief/', 'competitor-brief/index.md', 'api/brief']) {
  assert.equal((await fetch(new URL(path,base))).status,404,path);
}
for (const path of ['', 'sales-intelligence/', 'gtm-field-notes/', ...profile.articles.map(a=>a.url.slice(profile.url.length))]) {
  const markdown = await get(path+'index.md');
  assert(markdown.startsWith('# '));
  const negotiated = await fetch(new URL(path,base),{headers:{Accept:'text/markdown'}});
  assert.equal(markdown,await negotiated.text());
  assert(!markdown.includes('brief-state'));
}
