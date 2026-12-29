const controls = document.querySelector('.listen');
const player = controls.querySelector('audio');
const play = controls.querySelector('.play');
const slider = controls.querySelector('input');
const speed = controls.querySelector('.speed');
const time = controls.querySelector('.time');
const heard = controls.querySelector('.heard');
const lines = Array.from(document.querySelectorAll('[data-start]'));
const starts = lines.map(line => Number(line.dataset.start));
const rates = [1,1.15,1.25,1.5,2,0.85];
let active = -1;
function clock(seconds) {
  return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');
}
function refresh() {
  const duration = player.duration;
  if (!Number.isFinite(duration) || !duration) return;
  const now = player.currentTime;
  let total = 0;
  const ranges = player.played;
  for (let i=0; i<ranges.length; i++) total+=ranges.end(i)-ranges.start(i);
  const percent = Math.min(100,Math.floor(100*total/duration));
  heard.textContent = (player.ended && total>=duration-0.1 ? 100 : percent)+'% heard';
  time.textContent = clock(now)+' / '+clock(duration);
  slider.max=duration;
  slider.value=now;
  slider.disabled=false;
  slider.setAttribute('aria-valuetext',clock(now)+' of '+clock(duration));
  slider.style.setProperty('--pos',(100*now/duration)+'%');
  const index = player.ended || !now && player.paused ? -1 : starts.findLastIndex(t=>t<=now);
  if (active===index) return;
  lines[active]?.classList.remove('reading');
  active=index;
  const line=lines[index];
  if (!line) return;
  line.classList.add('reading');
  const bounds=line.getBoundingClientRect();
  const top=controls.getBoundingClientRect().bottom+10;
  if (!player.paused && (bounds.top<top || bounds.bottom>innerHeight-86))
    line.scrollIntoView({block:'center'});
}
function setButton() {
  play.setAttribute('aria-label',player.ended?'Replay article':player.paused?'Play article':'Pause article');
  play.querySelector('path').setAttribute('d',player.paused?'M6 3v18l15-9z':'M5 4h5v16H5zM14 4h5v16h-5z');
}
function unavailable() {
  heard.textContent='Audio unavailable';
  play.disabled=true;
  slider.disabled=true;
}
play.onclick=()=>{
  if(player.paused) player.play().catch(error=>{if(error.name!=='AbortError') unavailable();});
  else player.pause();
};
slider.oninput=()=>{player.currentTime=slider.valueAsNumber;refresh();};
for(const button of controls.querySelectorAll('[data-skip]')){
  button.onclick=()=>{
    if (!Number.isFinite(player.duration)) return;
    player.currentTime=Math.max(0,Math.min(player.duration,player.currentTime+Number(button.dataset.skip)));
    refresh();
  };
}
speed.onclick=()=>{
  const rate=rates[(rates.indexOf(player.playbackRate)+1)%rates.length];
  player.playbackRate=rate;
  speed.textContent=rate+'×';
};
for(const event of ['loadedmetadata','timeupdate','seeked','ended','pause','play','durationchange'])
  player.addEventListener(event,()=>{refresh();setButton();});
player.addEventListener('error',unavailable);
document.querySelector('.view-switch button:last-child').addEventListener('click',()=>player.pause());
window.addEventListener('pagehide',()=>player.pause());
controls.hidden=false;
setButton();
refresh();
if(player.error) unavailable();
