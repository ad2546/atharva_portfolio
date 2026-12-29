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
if(document.body.hasAttribute('data-count')){
  document.addEventListener('click',event=>{
    const link = event.target.closest('a');
    if (!link && !event.target.closest('.view-switch')) return;
    const action = !link ? 'view-mode' : link.protocol==='mailto:' ? 'email' :
      link.host!==location.host ? 'outbound' : link.pathname.endsWith('.md') ? 'markdown' :
      link.pathname.includes('competitor-brief') ? 'free-brief' : 'internal';
    navigator.sendBeacon('/events/'+action);
  });
}
