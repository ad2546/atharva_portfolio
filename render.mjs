import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';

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
  jobTitle: profile.jobTitle, worksFor:{'@type':'Organization',name:'Bectran'},
  description:'GTM Analyst with experience in funnel analysis, competitive intelligence, CRM automation and AI engineering.',
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Rochester Institute of Technology' },
  email: profile.email, sameAs: profile.profiles, knowsAbout: profile.skills
};
const webSite = {
  '@context':'https://schema.org',
  '@type':'WebSite',
  '@id':url('#website'),
  url:base.href,
  name:profile.name,
  alternateName:'Atharva GTM',
  publisher:{'@id':person['@id']}
};
const jsonLd = data => `<script type="application/ld+json">${JSON.stringify(data).replaceAll('<','\\u003c')}</script>`;
function metadata(path, title, description, entity) {
  const schema = { '@context': 'https://schema.org', url: url(path), ...entity };
  return `<title>${escape(title)}</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(url(path))}">
<meta property="og:type" content="${path === 'competitor-brief/' ? 'website' : path ? 'article' : 'profile'}">
<meta property="og:site_name" content="${escape(profile.name)}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${escape(url(path))}">
<meta property="og:image" content="${escape(entity.image || url('assets/preview.png'))}">
<meta name="twitter:card" content="summary_large_image">
${jsonLd(schema)}${path ? '' : '\n'+jsonLd(webSite)}`;
}
const today = new Date().toISOString().slice(0,10);
const articles = JSON.parse(readFileSync('posts.json','utf8'))
  .filter(post => post.date <= today)
  .sort((a,b) => b.date.localeCompare(a.date));
const guides = JSON.parse(readFileSync('gtm-guides.json','utf8'));
const [engineeringProfile, ...engineeringGuides] = guides;
const dated = item => new Date(item.date).toLocaleDateString('en-US',{dateStyle:'medium',timeZone:'UTC'});
const archivePath = 'gtm-field-notes/';
const articleCard = (item, prefix = '') => `<a class="project" href="${prefix}${item.slug}/"><time datetime="${item.date}">${dated(item)}</time><h3>${escape(item.title)}</h3><p>${escape(item.summary)}</p></a>`;
const links = articles.slice(0,6).map(item=>articleCard(item)).join('\n');
const home = readFileSync('index.html','utf8')
  .replace('<!-- metadata -->', metadata('', 'Atharva Deshmukh | GTM Analyst & GTM Engineer',
    'Atharva Deshmukh’s official portfolio. Explore his work in GTM analysis, CRM automation and sales intelligence, plus practical guides for GTM engineers.',
    {'@type':'ProfilePage', mainEntity:person}))
  .replace('<!-- studies -->', links)
  .replaceAll('{{email}}',profile.email);
const backend = process.env.BACKEND_URL || '';
const publicKey = process.env.PUBLIC_KEY || '';
if ((backend || publicKey) && (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(backend) ||
    !/^sb_publishable_[a-zA-Z0-9_-]+$/.test(publicKey))) throw Error('Expected Supabase URL and publishable key');
const revisions = new Map(['hero-scene.js','case.js','assets/mark.svg','styles/portfolio.css','mode.js','research.js','portfolio.js','listen.js'].map(file =>
  [file,createHash('sha256').update(readFileSync('dist/'+file)).digest('hex').slice(0,16)]));
// Keep the same two favicon outlines visible throughout the scroll.
const mark = readFileSync('assets/mark.svg','utf8');
function initial(letter, box) {
  const [, path] = mark.match(new RegExp('<path id="letter-'+letter+'" d="([^"]+)"'));
  return '<svg viewBox="'+box+'" fill="currentColor" fill-rule="evenodd"><path d="'+path+'"/></svg>';
}
function publish(path, html, markdown) {
  if (backend) {
    const research = path==='competitor-brief/' ? ' data-research="website-search"' : '';
    html=html.replace('<body','<body data-count data-backend="'+backend+'" data-public-key="'+publicKey+'"'+research)
      .replace('I agree to save these details with Atharva and receive this one-time report by email when delivery is enabled. Atharva receives a copy.',
        'I agree that Atharva can store my details in Supabase for 90 days to process this request.')
      .replace('Research uses public sources. Resend processes your email address and report when email delivery is enabled.',
        'GitHub Actions researches the public domain on a schedule. Return to this tab within two hours for your report. Email delivery is off.');
  }
  const prefix = path ? '../' : '';
  mkdirSync('dist/'+path,{recursive:true});
  write(path+'index.md',markdown.trim()+'\n');
  const alt='<link rel="alternate" type="text/markdown" href="index.md" title="Markdown">';
  const navbar = `<div class="site-bar"><header>
  <a class="identity" href="${prefix}#top" aria-label="Atharva Deshmukh"><img class="site-symbol" src="${prefix}assets/brand.png" alt="" width="36" height="36"><span class="wordmark" aria-hidden="true"><em>${initial('a','0 0 42 44')}<span class="tail">tharva&nbsp;</span></em><span class="surname">${initial('d','24 0 44 44')}<span class="tail">eshmukh</span></span></span></a>
  <button id="menu-toggle" aria-controls="main-nav" aria-expanded="false" aria-label="Open menu"><span></span></button>
  <nav id="main-nav" aria-label="Main"><a href="${prefix}#experience">Experience</a><a href="${prefix}#projects">Projects</a><a class="mobile-case" href="${prefix}sales-intelligence/">Case study</a><a class="mobile-case" href="${prefix}#contact">Get in touch</a><a href="${prefix}#blog">Blog</a><a href="${prefix}#about">About</a></nav>
  <a class="contact" href="${prefix}#contact">Get in touch ↗</a>
</header></div>`;
  const panel=`</div>
    <section id="agent-view" inert aria-hidden="true" aria-label="Agent view">
      <div class="agent-inner"><div class="agent-actions"><a href="index.md">Raw Markdown ↗</a><button>Copy Markdown</button></div>
      <pre>${escape(markdown.trim())}</pre></div>
    </section>
    <div class="view-switch" role="group" aria-label="Page format">
      <button aria-pressed="true" aria-controls="human-view">Human</button>
      <button aria-pressed="false" aria-controls="agent-view">Agent</button>
    </div>
    <script src="${prefix}mode.js"></script></body>`;
  const icons = `<link rel="icon" type="image/png" sizes="96x96" href="${prefix}assets/brand.png">
<link rel="apple-touch-icon" href="${prefix}assets/brand.png">`;
  let page = html.replace(/<link rel="icon" href="(?:\.\.\/)?assets\/mark\.svg">/,icons)
    .replace('</head>',alt+'\n</head>')
    .replace(/<body[^>]*>/,match=>match+'<div id="human-view">'+navbar).replace('</body>',()=>panel);
  for (const [file,hash] of revisions) {
    const attr = !file.endsWith('.js') ? 'href' : 'src';
    page = page.replaceAll(`${attr}="${prefix}${file}"`, `${attr}="${prefix}${file}?v=${hash}"`);
  }
  write(path+'index.html',page);
}
const toolPath='competitor-brief/';
const publishCompetitorBrief = process.env.PUBLISH_COMPETITOR_BRIEF === '1';
if (publishCompetitorBrief) {
  const toolTitle='Free competitor brief for sales teams | Atharva Deshmukh';
  const toolSummary='Research company pages, leadership profiles and recent public updates. Get a weekly competitor brief with sources and sales questions.';
  const tool=readFileSync('brief.html','utf8').replaceAll('{{email}}',profile.email)
    .replace('<!-- metadata -->',metadata(toolPath,toolTitle,toolSummary,{
      '@type':'WebApplication',name:'Free competitor brief',description:toolSummary,
      applicationCategory:'BusinessApplication',operatingSystem:'Web',creator:person,
      offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}
    }));
  publish(toolPath,tool,`# Free competitor brief
${toolSummary}

[Open the research tool](${url(toolPath)})

## How to use it
Enter your name, email, company and a competitor domain. Explicit consent is required before saving contact information. Results are private to the browser session. The hosted tool runs on a schedule and returns the report in the requesting browser tab.

## Coverage
- Seven complete UTC days of recent public updates, plus older sitemap entries marked separately.
- Named people and public profile links from company sources.
- Indexed LinkedIn and X results when social search is available.
- Suggested sales questions linked to evidence. Verify all claims with the original sources.

[Author: Atharva Deshmukh](${base.href})
  `);
} else {
  // Rebuilding into an existing dist directory must not retain the old form.
  rmSync('dist/'+toolPath,{recursive:true,force:true});
}
const groups = new Map();
for (const [,group,name] of home.matchAll(/data-group="([^"]+)".*?<span>([^<]+)/g)) {
  if (!groups.has(group)) groups.set(group,[]);
  groups.get(group).push(name);
}
const toolGroups = [...groups].map(([group,names])=>'- '+group.replaceAll('&amp;','&')+' — '+names.join(', ')).join('\n');
const workLinks=articles.map(a=>'- ['+a.title+']('+url(a.slug+'/index.md')+')').join('\n');
publish('',home,`# ${profile.name}

GTM Analyst at Bectran. Go-to-market analytics, sales automation, competitive intelligence and GTM engineering.

## What roles fit Atharva Deshmukh?

Atharva Deshmukh is a GTM Analyst at Bectran with prior experience as a Forward Deployed AI Engineer. He is interested in GTM Analyst and GTM Engineer roles. His work connects buyer research and sales performance with the software that moves data between systems.

### GTM Analyst
- Audience selection. Translate an ideal customer profile into account criteria, then separate evidence of fit from buying intent.
- Campaign analysis. Compare reply rates by segment. Check whether those replies turn into meetings and opportunities before expanding a campaign.
- Funnel analysis. Trace where leads stall, check stage definitions and compare cohorts before recommending a change to routing or messaging.
- Competitive intelligence. Turn public product news and buyer objections into evidence a sales rep can check before a call.

### GTM Engineer
- CRM workflows. Map enrichment fields, identify duplicate records and design safe retries for failed CRM writes.
- Sales automation. Connect public research, structured data and AI summaries with a review step before outreach.
- [GTM engineering field notes](${url('gtm-engineering-crm-retries/')}). A worked example of recovering failed CRM updates without creating duplicate records.

## Where can a hiring team evaluate the work?
- [Experience and interactive examples](${url('#experience')}). Rounded figures describe platform scope.
- [Projects and source links](${url('#projects')}).
- [Contact Atharva about either role](mailto:${profile.email}).

## Tools by use case
${toolGroups}

## Experience
- Bectran — Go-to-Market Analyst. Built an internal sales intelligence platform connecting pipeline reviews, call summaries, deal risk and suggested follow-ups.
- ContextQA — Forward Deployed AI Engineer. Built a CRM for 115+ leads and reduced lead processing time by 60%.
- CrowdDoing — Data Scientist. Built wildfire detection models using satellite imagery and sensor data.

## Skills
${profile.skills.join(', ')}.

## Projects
- Featured project — [Sales intelligence platform](${url("sales-intelligence/")}). Atharva built an internal dashboard for call preparation, pipeline review and competitive research. The platform spans 20+ work areas and includes 3,000+ meeting records. Battlecards cover 90%+ of tracked competitors.
- [Vizard AI](https://github.com/ad2546/data-visualization-platform)
- [LendSafe](https://github.com/ad2546/LendSafe)
- [Sloppy-Stoppie](https://github.com/ad2546/sloppy-stoppie-plugin)

## GTM field notes
${workLinks}

## Education and contact
Master’s in IT and analytics, Rochester Institute of Technology, 2025.
- [Email](mailto:${profile.email})
- [LinkedIn](${profile.profiles[0]})
- [GitHub](${profile.profiles[1]})
- [Download resume (PDF)](${url('assets/Atharva-Deshmukh-GTM.pdf')})
- [Structured profile](${url('profile.json')})
`);
write('llms.txt',`# Atharva Deshmukh

> Atharva Deshmukh is a GTM Analyst with AI engineering experience. See role fit for GTM Analyst and GTM Engineer opportunities, work examples and contact information.

## Portfolio
- [Structured professional profile](${url('profile.json')})
${guides.map(guide=>'- ['+guide.heading+']('+url(guide.slug+'/index.md')+')').join('\n')}
- [Sales intelligence platform case study](${url("sales-intelligence/index.md")})
- [Profile](${url('index.md')})
- [GTM field notes archive](${url(archivePath+'index.md')})

## Writing
${workLinks}
`);

write('profile.json',JSON.stringify({...profile,url:base.href,articles:articles.map(({topic,title,slug})=>({topic,title,url:url(slug+'/')}))},null,2));
const guideByCover = {
  crm: ['CRM lead routing guide','gtm-engineer-crm-lead-routing/'],
  funnel: ['Account enrichment guide','gtm-engineer-account-enrichment/'],
  forecast: ['Pipeline review guide','gtm-engineer-pipeline-review/'],
  territory: ['Interactive sales intelligence case study','sales-intelligence/'],
  routing: ['CRM lead routing guide','gtm-engineer-crm-lead-routing/'],
  evidence: ['Interactive sales intelligence case study','sales-intelligence/']
};
const externalReading = {
  'utm-crm-handoff': ['Google Analytics campaign URL parameters','https://support.google.com/analytics/answer/10917952'],
  'gtm-engineering-crm-retries': ['Stripe’s API idempotency reference','https://docs.stripe.com/api/idempotent_requests'],
  'crm-sync-reconciliation': ['Stripe’s API idempotency reference','https://docs.stripe.com/api/idempotent_requests'],
  'sales-ai-review-queue': ['NIST AI Risk Management Framework','https://www.nist.gov/itl/ai-risk-management-framework'],
  'sales-call-evidence-links': ['NIST AI Risk Management Framework','https://www.nist.gov/itl/ai-risk-management-framework']
};
for (const item of articles) {
  mkdirSync('dist/' + item.slug,{recursive:true});
  const audioPath='assets/audio/'+item.slug;
  const cues=JSON.parse(readFileSync(audioPath+'.json','utf8'));
  const revision=createHash('sha256').update(readFileSync(audioPath+'.mp3')).digest('hex').slice(0,12);
  let cue=0;
  const blocks=[item.title,item.summary,...item.sections.flat()].map((text,i)=>{
    if (cues.blocks[i]?.join('')!==text) throw Error('Regenerate audio with narrate.py for '+item.slug);
    return cues.blocks[i].map(sentence=>`<span data-start="${cues.starts[cue++]}">${escape(sentence)}</span>`).join('');
  });
  // Follow the funnel audit with notes that explain how to compare cohorts and sources.
  const funnelFollowUps = ['funnel-cohort-windows','lead-source-taxonomy'];
  const related = item.slug === 'gtm-analyst-funnel-audit'
    ? funnelFollowUps.map(slug=>articles.find(other=>other.slug===slug)).filter(Boolean)
    : articles.filter(other=>other!==item && other.cover===item.cover).slice(0,2);
  const reading = [
    ...related.map(other=>[other.title,other.slug+'/']),
    guideByCover[item.cover] || ['GTM Engineer portfolio','gtm-engineer/'],
    ...(externalReading[item.slug] ? [externalReading[item.slug]] : [])
  ];
  const readingLinks = reading.map(([name,href])=>({
    name,
    href:href.startsWith('https://') ? href : '../'+href,
    canonical:url(href)
  }));
  const meta = metadata(item.slug+'/', item.title + ' | ' + profile.name,
    item.summary, {'@type':'BlogPosting',headline:item.title,description:item.summary,author:person,datePublished:item.date,image:url('assets/blog/'+item.cover+'.jpg')});
  publish(item.slug+'/', `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${meta}
<link rel="stylesheet" href="../styles/portfolio.css"><link rel="icon" href="../assets/mark.svg"></head>
<body>
<main class="study"><article><a href="../${archivePath}">← GTM field notes</a>
<p>${escape(item.topic)} by <a href="../#about">Atharva Deshmukh</a> · <time datetime="${item.date}">${dated(item)}</time></p><h1>${blocks[0]}</h1>
<div class="listen" hidden role="group" aria-label="Article narration">
  <audio preload="metadata" src="../assets/audio/${item.slug}.mp3?v=${revision}"></audio>
  <div class="transport">
  <button data-skip="-15" aria-label="Rewind 15 seconds" title="Back 15 seconds"><svg aria-hidden="true" viewBox="0 0 32 32"><path d="M8 9a12 12 0 1 1-3 11M8 3v6h6"/></svg><small>15</small></button>
  <button class="play" aria-label="Play article"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v18l15-9z"/></svg></button>
  <button data-skip="15" aria-label="Forward 15 seconds" title="Forward 15 seconds"><svg aria-hidden="true" viewBox="0 0 32 32"><path d="M8 9a12 12 0 1 1-3 11M8 3v6h6"/></svg><small>15</small></button>
  </div>
  <span class="heard">0% heard</span>
  <span class="time">0:00</span>
  <button class="speed" title="Playback speed">1×</button>
  <input aria-label="Seek through article" type="range" min="0" max="1" step="0.01" value="0" disabled>
</div>
<script defer src="../listen.js"></script>
<p>${blocks[1]}</p>
<img class="note-art" width="1440" height="810" src="../assets/blog/${item.cover}.jpg" srcset="../assets/blog/${item.cover}-small.jpg 560w, ../assets/blog/${item.cover}.jpg 1440w" sizes="(max-width:818px) 88vw, 720px" alt="${escape(item.alt)}">
${item.sections.map((_,i)=>`<h2>${blocks[2+i*2]}</h2><p>${blocks[3+i*2]}</p>`).join('\n')}
<h2>Related reading</h2>
<ul>${readingLinks.map(({name,href})=>`<li><a href="${escape(href)}">${escape(name)}</a></li>`).join('')}</ul>
</article></main></body></html>`,
    `# ${item.title}

By ${profile.name} · ${item.date}

${item.summary}

${item.sections.map(([q,a])=>'## '+q+'\n\n'+a).join('\n\n')}

## Related reading
${readingLinks.map(({name,canonical})=>'- ['+name+']('+canonical+')').join('\n')}

[All GTM field notes](${url(archivePath)}) · [Portfolio](${base.href})`);
}
const casePath='sales-intelligence/';
const headline='Sales intelligence platform — interactive case study | Atharva Deshmukh';
const overview='Explore how Atharva Deshmukh built a sales intelligence platform for pipeline review, conversation analysis and competitive research. Try two fictional demos.';
publish(casePath,readFileSync('case.html','utf8').replace('<!-- metadata -->',metadata(casePath,headline,overview,{
  '@type':'Article',headline,description:overview,author:person
})),`# Sales intelligence platform
${overview}

## Scope
3,000+ meeting records, battlecards for 90%+ of tracked competitors and 20+ work areas. These rounded counts describe scope, not revenue or performance improvements.

## Interaction
[Filter a sample pipeline](${url(casePath+'#pipeline-demo')}) by stage, owner or source. Select a deal and [review the evidence](${url(casePath+'#assistant-demo')}) behind a risk summary, suggested action and follow-up. All examples are fictional and use preset responses.

[Portfolio](${base.href})`);
// Preserve previously shared links without indexing the retired address.
mkdirSync('dist/gtm-pilot',{recursive:true});
write('gtm-pilot/index.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Sales intelligence platform</title>
<meta name="robots" content="noindex"><link rel="canonical" href="${url(casePath)}">
<meta http-equiv="refresh" content="0;url=../sales-intelligence/"></head>
<body><a href="../sales-intelligence/">Open the case study</a></body></html>`);
const guidePath = guide => guide.slug + '/';
const fieldNotesByGuide = {
  'gtm-engineer-crm-lead-routing':'account-routing-test-matrix',
  'gtm-engineer-account-enrichment':'website-intent-triage',
  'gtm-engineer-sales-ai-evaluation':'sales-ai-review-queue',
  'gtm-engineer-pipeline-review':'pipeline-stage-exit-criteria'
};
for (const guide of guides) {
  const path = guidePath(guide);
  const related = guide === engineeringProfile ? engineeringGuides : [engineeringProfile];
  const fieldNote = articles.find(item=>item.slug===fieldNotesByGuide[guide.slug]);
  const relatedLinks = [
    ...related.map(item => [item.heading, guidePath(item)]),
    ...(fieldNote ? [[fieldNote.title,fieldNote.slug+'/']] : [['GTM field notes archive',archivePath]]),
    ['Interactive sales intelligence case study', casePath],
    ['CRM sync and duplicate leads', 'gtm-engineering-crm-retries/']
  ];
  const meta = metadata(path, guide.title, guide.summary, {
    '@type':guide === engineeringProfile ? 'WebPage' : 'Article',
    name:guide.heading, description:guide.summary, author:person
  });
  publish(path, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${meta}
<link rel="stylesheet" href="../styles/portfolio.css"><link rel="icon" href="../assets/mark.svg">
</head><body><main class="study"><article>
<a href="../">← Portfolio</a>
<h1>${escape(guide.heading)}</h1>
<p>${escape(guide.summary)} By <a href="../#about">Atharva Deshmukh</a>.</p>
${guide.sections.map(([heading,body])=>`<h2>${escape(heading)}</h2><p>${escape(body)}</p>`).join('\n')}
<h2>Related work</h2>
<ul>${relatedLinks.map(([name,href])=>`<li><a href="../${href}">${escape(name)}</a></li>`).join('')}</ul>
<p><a href="../#contact">Get in touch about GTM Engineer roles ↗</a></p>
</article></main></body></html>`,
  `# ${guide.heading}

By ${profile.name}

${guide.summary}

${guide.sections.map(([heading,body])=>'## '+heading+'\n\n'+body).join('\n\n')}

## Related work
${relatedLinks.map(([name,href])=>'- ['+name+']('+url(href)+')').join('\n')}`);
}
const archiveTitle='GTM field notes | Atharva Deshmukh';
const archiveSummary='Practical notes on CRM automation, pipeline analytics, competitive intelligence and sales AI.';
publish(archivePath,`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
${metadata(archivePath,archiveTitle,archiveSummary,{'@type':'CollectionPage',name:archiveTitle,description:archiveSummary})}
<link rel="stylesheet" href="../styles/portfolio.css"><link rel="icon" href="../assets/mark.svg">
<link rel="alternate" type="application/rss+xml" href="../feed.xml" title="GTM field notes">
</head><body><main class="pilot">
<a href="../">← Portfolio</a>
<h1>GTM field notes</h1>
<p>${archiveSummary}</p>
<p><a href="../gtm-engineer/">GTM Engineer portfolio ↗</a> · <a href="../feed.xml">RSS feed ↗</a></p>
<div class="archive-list">${articles.map(item=>articleCard(item,'../')).join('\n')}</div>
</main></body></html>`,
`# GTM field notes

${archiveSummary}

${workLinks}`);
const paths = ['',casePath,...(publishCompetitorBrief ? [toolPath] : []),archivePath,...guides.map(guidePath),...articles.map(item => item.slug+'/')];
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map(path => '<url><loc>'+escape(url(path))+'</loc></url>').join('\n')}
</urlset>`);
write('robots.txt','User-agent: *\nAllow: /\nSitemap: '+url('sitemap.xml')+'\n');
write('feed.xml',`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>GTM field notes by Atharva Deshmukh</title><link>${escape(base.href)}</link><description>Practical go-to-market analytics and engineering.</description>
${articles.map(item=>`<item><title>${escape(item.title)}</title><link>${escape(url(item.slug+'/'))}</link><guid>${escape(url(item.slug+'/'))}</guid><pubDate>${new Date(item.date).toUTCString()}</pubDate><description>${escape(item.summary)}</description></item>`).join('\n')}
</channel></rss>`);
