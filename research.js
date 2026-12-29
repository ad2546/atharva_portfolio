const cloud = document.body.dataset.backend;
async function requestBrief(options={}) {
  if (!cloud) return fetch('/api/brief',options);
  const storageKey='portfolio-brief-ticket';
  if (options.method==='DELETE') {
    sessionStorage.removeItem(storageKey);
    return new Response('{}');
  }
  const details=options.body ? JSON.parse(options.body) : null;
  let ticket=sessionStorage.getItem(storageKey);
  if (details) {
    ticket=crypto.randomUUID();
    sessionStorage.setItem(storageKey,ticket);
  }
  if (!ticket) return new Response('{"phase":"idle"}');
  const response=await fetch(cloud+'/rest/v1/rpc/portfolio_request',{
    method:'POST', cache:'no-store', referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json',apikey:document.body.dataset.publicKey},
    body:JSON.stringify({ticket_id:ticket,details})
  });
  if (!response.ok) throw Error('Queue unavailable');
  return response;
}
const research = document.querySelector('#research');
const progress = document.querySelector('#progress');
const report = document.querySelector('#report');

const working = document.querySelector('#working');
const mode = document.body.dataset.research;
const fields = [...research.querySelectorAll('.fields input')];
const key = 'brief-draft';
function draft(value) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else if (value) sessionStorage.setItem(key,JSON.stringify(value));
    return JSON.parse(sessionStorage.getItem(key) || '{}');
  } catch { return {}; }
}
function add(parent, tag, text='', cls='') {
  const element=document.createElement(tag);
  element.textContent=text;
  if (cls) element.className=cls;
  parent.append(element);
  return element;
}
function link(parent,label,href) {
  let url;
  try { url=new URL(href); } catch { return; }
  if(url.protocol!=='https:' || url.username || url.password) return;
  const el=add(parent,'a',label+' ↗');
  el.href=url.href;
  el.target='_blank';
  el.rel='noopener noreferrer';
}
function row(parent) {
  return add(parent,'div','','finding');
}
function displayBrief(result) {
  const org=result.company;
  report.replaceChildren();
  const heading=add(report,'div','','report-title');
  add(heading,'h3',org.name);
  const reset=add(heading,'button','New brief');
  reset.onclick=async()=>{
    try {
      const response=await requestBrief({method:'DELETE',headers:{'Content-Type':'application/json'}});
      if(!response.ok) throw Error();
      draft(null);
      research.reset();
      progress.textContent='';
      renderState({phase:'idle'});
      fields[0].focus();
    } catch {reset.textContent='Retry reset';}
  };
  const intro=add(report,'div','','org');
  link(intro,result.domain,org.home || 'https://'+result.domain);
  for (const [net,url] of Object.entries(org.profiles)) link(intro,net,url);
  if(org.description) add(report,'p',org.description);
  const tabs=add(report,'div','','brief-tabs');
  tabs.setAttribute('role','group');
  tabs.setAttribute('aria-label','Report sections');
  const panels=[];
  function panel(title) {
    const button=add(tabs,'button',title);
    const content=add(report,'div','','report-page');
    panels.push([button,content]);
    button.onclick=()=>{
      for(const [tab,page] of panels){
        tab.setAttribute('aria-pressed',String(button===tab));
        page.hidden=button!==tab;
      }
      try {sessionStorage.setItem('brief-tab',title);}catch{}
    };
    return content;
  }
  const summary=panel('Overview');
  add(summary,'h4','What this means for you');
  for (const action of result.actions) {
    const item=row(summary);
    add(item,'p',action.text);
    link(item,'Review evidence',action.url);
  }
  if (!result.actions.length) add(summary,'p','There’s too little source material for a recommendation. Check the available pages before changing your pitch.');
  add(summary,'h4','Weekly updates');
  add(summary,'p',result.start+' – '+result.end+' UTC','subtle');
  for (const update of result.updates) {
    const item=row(summary);
    add(item,'strong',update.kind);
    add(item,'p',update.text);
    link(item,update.date+' · Source',update.url);
  }
  if (!result.updates.length) {
    add(summary,'p','No dated updates confirmed for this week.'+(org.pages.length?' The Pages tab shows the latest available material, including older items.':''));
  }
  for (const note of result.notes) add(summary,'p',note,'subtle');
  const people=panel('People ('+org.people.length+')');
  add(people,'h4','People mentioned by the company');
  add(people,'p','Roles reflect the cited source at publication. Check current positions before outreach.','subtle');
  for (const person of org.people) {
    const item=row(people);
    add(item,'strong',person.name);
    add(item,'p',person.role);
    link(item,person.date || 'Source',person.url);
    for(const network of ['LinkedIn','X']){
      const url=person.profiles[network];
      const candidate=person.candidates?.[network];
      const q=encodeURIComponent(person.name+' '+org.name);
      const search=network==='X'?'https://x.com/search?f=user&q='+q:'https://www.linkedin.com/search/results/people/?keywords='+q;
      link(item,url?network:candidate?'Possible '+network+' profile':'Search '+network,url || candidate || search);
    }
  }
  if (!org.people.length) add(people,'p','No named team members were confirmed on the pages checked.');
  const pages=panel('Pages ('+org.pages.length+')');
  add(pages,'h4','Latest sitemap entries');
  add(pages,'p','A modification date can reflect an edit to an older page. Publication dates are listed separately when available.','subtle');
  for(const url of org.sitemaps) link(pages,'Sitemap',url);
  for(const page of org.pages){
    const item=row(pages);
    link(item,page.title,page.url);
    add(item,'p','Modified '+page.modified+(page.published?' · Published '+page.published:''),'subtle');
    if(page.description) add(item,'p',page.description);
  }
  if(!org.pages.length){
    add(pages,'p','No dated sitemap entries available.');
    for(const url of org.links) link(row(pages),new URL(url).pathname,url);
  }
  const social=panel('Posts ('+result.posts.length+')');
  add(social,'h4','Indexed LinkedIn and X posts');
  add(social,'p','Search matches can include mentions. Check the original author and date.','subtle');
  for(const post of result.posts){
    const item=row(social);
    add(item,'p',post.text);
    link(item,post.kind+' · '+post.date,post.url);
  }
  if(!result.posts.length) add(social,'p','No matching public posts could be dated to this week. Search each network directly for additional coverage.');
  for (const [name,url] of Object.entries(org.profiles)) link(social,name,url);
  const query=encodeURIComponent('"'+org.name+'"');
  link(social,'Search X','https://x.com/search?f=live&q='+query);
  link(social,'Search LinkedIn','https://www.linkedin.com/search/results/content/?keywords='+query);
  let selected;
  try {selected=sessionStorage.getItem('brief-tab');}catch{}
  (panels.find(([tab])=>tab.textContent===selected)||panels[0])[0].click();
}
let timer;
function renderState(state) {
  clearTimeout(timer);
  const loading=state.phase==='running';
  const ready=state.phase==='ready';
  research.hidden=loading||ready;
  working.hidden=!loading;
  report.hidden=!ready;
  research.querySelector('button').disabled=loading;
  if (loading) {
    working.querySelector('p').textContent=state.stage;
    const steps=['Identifying','Reading','Checking people','Checking the latest','Checking the last','Searching','Preparing'];
    const bar=working.querySelector('progress');
    bar.max=steps.length;
    bar.value=steps.findIndex(step=>state.stage.startsWith(step))+1;
    timer=setTimeout(poll,cloud?15000:1000);
  } else if (ready) displayBrief(state.result);
  else if(state.error) progress.textContent=state.error;
}
async function poll() {
  try {
    const response=await requestBrief({cache:'no-store'});
    if (!response.ok) throw Error();
    renderState(await response.json());
  } catch {
    working.querySelector('p').textContent='Reconnecting to your brief…';
    timer=setTimeout(poll,cloud?20000:3000);
  }
}
research.addEventListener('submit',async event=>{
  event.preventDefault();
  const payload=Object.fromEntries(new FormData(research));
  payload.consent=research.elements.consent.checked;
  progress.textContent='';
  try {sessionStorage.removeItem('brief-tab');}catch{}
  renderState({phase:'running',stage:'Starting research'});
  clearTimeout(timer);
  try{
    const response=await requestBrief({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    renderState(await response.json());
  }catch{
    if (cloud) renderState({phase:'failed',error:'Could not confirm your request. Refresh before trying again.'});
    else poll();
  }
});
if (mode) {
  const saved=draft();
  for (const input of fields) input.value=saved[input.name]||'';
  research.addEventListener('input',()=>draft(Object.fromEntries(fields.map(i=>[i.name,i.value]))));
  document.querySelector('#coverage').textContent='Website and sitemap research'+(mode.includes('search')?' with public LinkedIn and X search':'')+
    (mode.includes('ai')?' and DeepSeek analysis.':'.')+' Five briefs shared across all visitors per UTC day. Refresh to resume this session.';
  document.querySelector('#brief-example').hidden=true;
  if (cloud) {
    renderState({phase:'idle'});
    if (sessionStorage.getItem('portfolio-brief-ticket')) {
      renderState({phase:'running',stage:'Checking your saved request'});
      poll();
    }
  } else renderState(JSON.parse(document.querySelector('#brief-state').textContent));
}
