const machine = document.querySelector('#machine');
const pause = document.querySelector('#pause');
let inView = true;
const film = document.querySelector('.meadow-film');
function updateFilm() {
  if (!film) return;
  if (document.hidden || !inView || document.body.classList.contains('paused') || document.documentElement.classList.contains('agent-open')) {
    film.pause();
    return;
  }
  if (!film.src) {
    const mp4 = innerWidth <= 800 ? 'assets/meadow-small.mp4' : 'assets/meadow-loop.mp4';
    film.src = film.canPlayType('video/mp4; codecs="avc1.42E01E"') ? mp4 : 'assets/meadow.webm';
  }
  film.muted = true;
  film.play().catch(()=>{ /* The poster remains visible if playback is restricted. */ });
}
document.addEventListener('visibilitychange', updateFilm);
new MutationObserver(updateFilm).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
new IntersectionObserver(([entry])=>{
  inView=entry.isIntersecting;
  updateFilm();
}).observe(film);
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function setPaused(paused) {
  document.body.classList.toggle("paused",paused);
  document.querySelector("#flow-toggle").textContent = paused ? "Play motion" : "Pause motion";
  document.querySelector("#flow-toggle").setAttribute("aria-label",paused ? "Play motion" : "Pause motion");
  if (paused) machine.pauseAnimations();
  else machine.unpauseAnimations();
  updateFilm();
  pause.textContent = paused ? '▶' : 'Ⅱ';
  pause.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion');
}
setPaused(motion.matches || !!navigator.connection?.saveData);
motion.addEventListener('change', () => setPaused(motion.matches));
pause.addEventListener('click', () => setPaused(!machine.animationsPaused()));
document.querySelector("#flow-toggle").addEventListener("click", () => setPaused(!machine.animationsPaused()));

// Keep the signal markers round at every screen width.
new ResizeObserver(() => {
  const ratio = (machine.clientHeight / 30) / (machine.clientWidth / 600);
  for (const ball of machine.querySelectorAll("ellipse")) {
    ball.setAttribute("rx", 4 * ratio);
  }
}).observe(machine);

const tip = document.querySelector('#tip');
let active;
let pinned = false;
function hide() {
  tip.hidden = true;
  active?.removeAttribute('aria-describedby');
  active = null;
  pinned = false;
}
function show(target, event) {
  if (active !== target) {
    hide();
    active = target;
    tip.textContent = target.dataset.tip;
    tip.hidden = false;
    target.setAttribute('aria-describedby', 'tip');
  }
  const rect = target.getBoundingClientRect();
  const mouse = event.pointerType === 'mouse';
  const x = mouse ? event.clientX + 16 : rect.left + (rect.width - tip.offsetWidth) / 2;
  const y = mouse ? event.clientY + 18 : rect.bottom + 8;
  tip.style.left = Math.max(8, Math.min(x, innerWidth - tip.offsetWidth - 8)) + 'px';
  tip.style.top = (y + tip.offsetHeight + 8 < innerHeight ? y : rect.top - tip.offsetHeight - 8) + 'px';
}
for (const target of document.querySelectorAll('[data-tip]')) {
  target.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') show(target, e);
  });
  target.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse' && !pinned) hide();
  });
  target.addEventListener('focus', e => show(target, e));
  target.addEventListener('click', e => {
    show(target, e);
    pinned = true;
  });
  target.addEventListener('blur', hide);
}
document.addEventListener('pointerdown', e => {
  if (!active?.contains(e.target)) hide();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') hide();
});
window.addEventListener('scroll', () => {
  if (!pinned || !active) {
    hide();
    return;
  }
  const rect=active.getBoundingClientRect();
  if (!rect.height || rect.bottom <= 0 || rect.top >= innerHeight) hide();
  else show(active,{});
},{passive:true});
window.addEventListener('resize', hide);

const filters=document.querySelectorAll('.tool-filters button');
for(const filter of filters){
  filter.onclick=()=>{
    for(const option of filters) option.setAttribute('aria-pressed',String(option===filter));
    for(const tool of document.querySelectorAll('.directory a')){
      tool.hidden=filter.textContent!=='All' && tool.dataset.group!==filter.textContent;
    }
  };
}

const views = document.querySelectorAll('.focus-switch button');
for (const button of views) {
  button.addEventListener('click', () => {
    hide();
    for (const option of views) {
      const selected = button === option;
      option.setAttribute('aria-pressed', String(selected));
      document.getElementById(option.getAttribute('aria-controls')).hidden = !selected;
    }
  });
}

const graphObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    entry.target.classList.toggle('on-screen', entry.isIntersecting);
  }
}, {threshold:0.3});
document.querySelectorAll('.landscape').forEach(figure => graphObserver.observe(figure));

for (const card of document.querySelectorAll('.case-view')){
  let start;
  card.addEventListener('touchstart',e=>{start=e.touches.length===1?e.touches[0]:null},{passive:true});
  card.addEventListener('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX;
    const dy=e.changedTouches[0].clientY-start.clientY;
    start=null;
    if(Math.abs(dx)<50 || Math.abs(dx)<2*Math.abs(dy))return;
    const current=Array.from(views).findIndex(btn=>btn.getAttribute('aria-controls')===card.id);
    views[(current-Math.sign(dx)+views.length)%views.length].click();
  },{passive:true});
}
