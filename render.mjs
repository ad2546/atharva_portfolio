import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const profile = JSON.parse(readFileSync('profile.json', 'utf8'));
const base = new URL(process.env.SITE_URL || 'https://ad2546.github.io/atharva_portfolio/');
if (!['https:', 'http:'].includes(base.protocol) || base.search || base.hash || base.username || base.password) {
  throw Error('SITE_URL must be a public HTTP(S) base URL');
}
if (!base.pathname.endsWith('/')) base.pathname += '/';
const url = path => new URL(path, base).href;
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const write = (path, content) => writeFileSync('dist/' + path, content);
const person = {
  '@type': 'Person', '@id': url('#atharva'), name: profile.name, url: base.href,
  jobTitle: profile.jobTitle,
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Rochester Institute of Technology' },
  email: profile.email, sameAs: profile.profiles, knowsAbout: profile.skills
};
function metadata(path, title, description, entity) {
  const schema = { '@context': 'https://schema.org', url: url(path), ...entity };
  return `<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(url(path))}">
<meta property="og:type" content="${path ? 'article' : 'profile'}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${escape(url(path))}">
<meta property="og:image" content="${escape(url('assets/preview.png'))}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>`;
}
const today = new Date().toISOString().slice(0,10);
const articles = JSON.parse(readFileSync('posts.json','utf8'))
  .filter(post => post.date <= today)
  .sort((a,b) => b.date.localeCompare(a.date));
const dated = item => new Date(item.date).toLocaleDateString('en-US',{dateStyle:'medium',timeZone:'UTC'});
const links = articles.map(item => `<a class="project" href="${item.slug}/"><time datetime="${item.date}">${dated(item)}</time><h3>${escape(item.title)}</h3><p>${escape(item.summary)}</p></a>`).join('\n');
const home = readFileSync('index.html','utf8')
  .replace('<!-- metadata -->', metadata('', 'Atharva Deshmukh | GTM Analyst & GTM Engineer',
    'Explore Atharva Deshmukh’s portfolio in GTM analytics, CRM automation and applied AI. Read practical guides on funnel analysis, data quality and sales forecasting.',
    {'@type':'ProfilePage', mainEntity:person}))
  .replace('<!-- studies -->', links)
  .replaceAll('{{email}}',profile.email);
write('index.html',home);
write('profile.json',JSON.stringify({...profile,url:base.href,articles:articles.map(({topic,title,slug})=>({topic,title,url:url(slug+'/')}))},null,2));
for (const [index,item] of articles.entries()) {
  mkdirSync('dist/' + item.slug,{recursive:true});
  const next = articles[(index+1)%articles.length];
  const meta = metadata(item.slug+'/', item.title + ' | ' + profile.name,
    item.summary, {'@type':'BlogPosting',headline:item.title,description:item.summary,author:person,datePublished:item.date,image:url('assets/preview.png')});
  write(item.slug+'/index.html', `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${meta}
<link rel="stylesheet" href="../styles/portfolio.css"><link rel="icon" href="../assets/mark.svg"></head>
<body><div class="cover"><header><a class="identity" href="../">Atharva Deshmukh</a><a class="contact" href="mailto:${profile.email}">Email me ↗</a></header></div>
<main class="study"><article><a href="../#blog">← GTM field notes</a>
<p>${escape(item.topic)} by <a href="../#about">Atharva Deshmukh</a> · <time datetime="${item.date}">${dated(item)}</time></p><h1>${escape(item.title)}</h1>
<p>${escape(item.summary)}</p>
${item.sections.map(([q,a])=>`<h2>${escape(q)}</h2><p>${escape(a)}</p>`).join('\n')}
</article><a href="../${next.slug}/">${escape(next.title)} →</a></main></body></html>`);
}
const paths = ['',...articles.map(item => item.slug+'/')];
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(path => '<url><loc>'+escape(url(path))+'</loc></url>').join('\n')}
</urlset>`);
write('robots.txt','User-agent: *\nAllow: /\nSitemap: '+url('sitemap.xml')+'\n');
write('feed.xml',`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>GTM field notes by Atharva Deshmukh</title><link>${escape(base.href)}</link><description>Practical go-to-market analytics and engineering.</description>
${articles.map(item=>`<item><title>${escape(item.title)}</title><link>${escape(url(item.slug+'/'))}</link><guid>${escape(url(item.slug+'/'))}</guid><pubDate>${new Date(item.date).toUTCString()}</pubDate><description>${escape(item.summary)}</description></item>`).join('\n')}
</channel></rss>`);
