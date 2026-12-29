const machine = document.querySelector('#machine');
const pause = document.querySelector('#pause');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function setPaused(paused) {
  if (paused) machine.pauseAnimations();
  else machine.unpauseAnimations();
  pause.textContent = paused ? '▶' : 'Ⅱ';
  pause.setAttribute('aria-label', paused ? 'Play workflow' : 'Pause workflow');
}
setPaused(motion.matches);
motion.addEventListener('change', () => setPaused(motion.matches));
pause.addEventListener('click', () => setPaused(!machine.animationsPaused()));

// Keep the moving balls round as the pipe stretches across different viewports.
new ResizeObserver(() => {
  const ratio = (machine.clientHeight / 280) / (machine.clientWidth / 1200);
  for (const ball of machine.querySelectorAll("ellipse")) {
    ball.setAttribute("rx", 16 * ratio);
  }
}).observe(machine);

const metrics = document.querySelectorAll('.metrics button');
for (const metric of metrics) {
  metric.addEventListener('click', () => {
    for (const option of metrics) {
      const selected = metric === option;
      option.setAttribute('aria-expanded', String(selected));
      document.getElementById(option.getAttribute('aria-controls')).hidden = !selected;
    }
  });
}

const tip = document.querySelector('#tip');
let active;
function hide() {
  tip.hidden = true;
  active?.removeAttribute('aria-describedby');
  active = null;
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
    if (e.pointerType === 'mouse') hide();
  });
  target.addEventListener('focus', e => show(target, e));
  target.addEventListener('click', e => show(target, e));
  target.addEventListener('blur', hide);
}
document.addEventListener('pointerdown', e => {
  if (!active?.contains(e.target)) hide();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') hide();
});
window.addEventListener('scroll', hide);
window.addEventListener('resize', hide);
