const drawer = document.querySelector('#agent-view');
const switcher = document.querySelector('.view-switch');
const human = document.querySelector('#human-view');
const tabs = switcher.querySelectorAll('button');
function changeView(agent) {
  const rect = switcher.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  drawer.style.setProperty('--bar-x', x + 'px');
  drawer.style.setProperty('--bar-y', y + 'px');
  if (agent && drawer.inert) {
    drawer.style.transition = 'none';
    drawer.getBoundingClientRect();
    drawer.style.removeProperty('transition');
  }
  document.documentElement.classList.toggle('agent-open',agent);
  human.inert = agent;
  drawer.inert = !agent;
  drawer.setAttribute('aria-hidden',String(!agent));
  tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(Boolean(i)===agent)));
  if (agent) drawer.scrollTop=0;
}
tabs.forEach((tab,i)=>tab.onclick=()=>changeView(Boolean(i)));
document.addEventListener('keydown',e=>{
  if (e.key==='Escape' && !drawer.inert) {
    changeView(false);
    tabs[0].focus();
  }
});
const copy = drawer.querySelector('button');
copy.onclick = async () => {
  try {
    await navigator.clipboard.writeText(drawer.querySelector('pre').textContent);
    copy.textContent='Copied';
  } catch {
    const range=document.createRange();
    range.selectNodeContents(drawer.querySelector('pre'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    copy.textContent='Text selected';
  }
  setTimeout(()=>copy.textContent='Copy Markdown',2000);
};
if (document.body.hasAttribute('data-count')) {
  const read = name => document.cookie.split('; ').find(c=>c.startsWith(name+'='))?.slice(name.length+1);
  const save = (name,value) => {
    document.cookie = name+'='+value+'; Path=/; SameSite=Lax; Max-Age='+(value?2592000:0)+
      (location.protocol==='https:'?'; Secure':'');
  };
  const panel = document.createElement('aside');
  panel.className='privacy-panel';
  panel.setAttribute('aria-label','Cookie preferences');
  panel.innerHTML='<strong>Help me improve this site</strong><p>Essential cookies remember your choice and restore your brief. Optional cookies link page visits, clicks and campaign tags to a random browser ID for 30 days. Form details stay separate.</p><div><button>Essential only</button><button>Allow analytics</button></div>';
  if(document.body.id==='top' && !location.hash){
    panel.classList.add('compact');
    panel.querySelector('strong').textContent='Optional analytics';
    panel.querySelector('p').textContent='Allow a 30-day browser ID to link visits, clicks and campaign tags?';
  }
  const settings = document.createElement('button');
  settings.className='cookie-settings';
  settings.textContent='Cookie settings';
  settings.setAttribute('aria-label','Cookie settings');
  document.querySelector('footer, #human-view > main')?.append(settings);
  document.body.append(panel);
  settings.onclick=()=>{ panel.hidden=false;panel.querySelector('button').focus(); };
  const safe = value => /^[a-z0-9_ .:/#~-]{1,96}$/i.test(value||'') ? value : '';
  function record(action,target) {
    if (read('portfolioChoice')!=='yes' || !read('portfolioId')) return;
    let campaign={};
    try {campaign=JSON.parse(decodeURIComponent(read('portfolioUTM')||'{}'));} catch {}
    const payload={action,page:location.pathname,target:safe(target)||'other',campaign};
    const cloud=document.body.dataset.backend;
    if (cloud) {
      payload.visitor=read('portfolioId');
      fetch(cloud+'/rest/v1/rpc/portfolio_event',{method:'POST',keepalive:true,referrerPolicy:'no-referrer',
        headers:{apikey:document.body.dataset.publicKey,'Content-Type':'application/json'},
        body:JSON.stringify({payload})}).catch(()=>{});
    } else navigator.sendBeacon('/events',JSON.stringify(payload));
  }
  function startTracking() {
    if (!read('portfolioId')) save('portfolioId',crypto.randomUUID());
    const params = new URLSearchParams(location.search);
    const campaign={};
    for (const name of ['utm_source','utm_medium','utm_campaign','utm_term','utm_content']) {
      const value=safe(params.get(name));
      if (value) campaign[name]=value;
    }
    if (Object.keys(campaign).length) save('portfolioUTM',encodeURIComponent(JSON.stringify(campaign)));
    record('view','page');
  }
  panel.hidden=['yes','no'].includes(read('portfolioChoice')) ||
    (document.body.id==='top' && !location.hash && innerHeight < 740 && innerWidth > innerHeight);
  if(read('portfolioChoice')==='yes') startTracking();
  panel.querySelectorAll('button').forEach((button,i)=>button.onclick=()=>{
    panel.hidden=true;
    save('portfolioChoice',i?'yes':'no');
    if (i) startTracking();
    else {save('portfolioId','');save('portfolioUTM','');}
  });
  document.addEventListener('click',event=>{
    const el=event.target.closest('a,button');
    if (!el || panel.contains(el) || el===settings) return;
    let target;
    if (el.tagName==='A') {
      target=el.protocol==='mailto:'?'email':el.host!==location.host?el.hostname:el.pathname+el.hash;
      if(el.closest('nav')) target='nav:'+target;
    } else {
      target=el.id || el.getAttribute('aria-controls') || el.textContent.trim();
      if(el.closest('#report')) target='report-tab';
    }
    record('click',target);
  });
  document.addEventListener('submit',()=>record('submit','competitor-brief'));
}

const siteBar=document.querySelector('.site-bar');
const hero=document.querySelector('.cover .hero')?.parentElement;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
reduceMotion.addEventListener('change',syncNavigation);
function sizeName(){
  for(const part of siteBar.querySelectorAll('.tail')){
    const range=document.createRange();
    range.selectNodeContents(part);
    part.style.setProperty('--full-width',(range.getBoundingClientRect().width+2)+'px');
  }
}
sizeName();
document.fonts.ready.then(sizeName);
window.addEventListener('resize',sizeName);
function syncNavigation(){
  const y=Math.max(window.scrollY,human.scrollTop);
  siteBar.classList.toggle('scrolled',y>12);
  const distance=hero ? hero.offsetHeight-siteBar.offsetHeight-8 : innerHeight*.7;
  const fraction=Math.min(1,Math.max(0,y/Math.max(1,distance)));
  const remaining=reduceMotion.matches ? Number(fraction<1) : 1-fraction;
  siteBar.style.setProperty('--name-width',remaining);
  if(y>0) siteBar.classList.add('has-moved');
}
new ResizeObserver(()=>{
  document.documentElement.style.setProperty('--nav-offset',(siteBar.offsetHeight+8)+'px');
}).observe(siteBar);
window.addEventListener('scroll',syncNavigation,{passive:true});
human.addEventListener('scroll',syncNavigation,{passive:true});
window.addEventListener('pageshow',syncNavigation);
syncNavigation();
window.addEventListener('resize',syncNavigation,{passive:true});

const menuToggle=document.getElementById('menu-toggle');
function toggleMenu(open){
  siteBar.classList.toggle('menu-open',open);
  menuToggle.setAttribute('aria-expanded',String(open));
  menuToggle.setAttribute('aria-label',open?'Close menu':'Open menu');
}
menuToggle.onclick=()=>toggleMenu(!siteBar.classList.contains('menu-open'));
document.addEventListener('click',event=>{
  if(!menuToggle.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && siteBar.classList.contains('menu-open')){
    toggleMenu(false);
    menuToggle.focus();
  }
});
document.addEventListener('focusin',event=>{
  if(!siteBar.contains(event.target)) toggleMenu(false);
});
matchMedia('(max-width: 950px)').addEventListener('change',()=>toggleMenu(false));
