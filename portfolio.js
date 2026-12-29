const machine = document.querySelector('#machine');
const pause = document.querySelector('#pause');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

function setPaused(paused) {
  document.body.classList.toggle("paused",paused);
  document.querySelector("#flow-toggle").textContent = paused ? "Play motion" : "Pause motion";
  document.querySelector("#flow-toggle").setAttribute("aria-label",paused ? "Play motion" : "Pause motion");
  if (paused) machine.pauseAnimations();
  else machine.unpauseAnimations();
  pause.textContent = paused ? '▶' : 'Ⅱ';
  pause.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion');
}
setPaused(motion.matches);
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

const research = document.querySelector('#research');
const progress = document.querySelector('#progress');
const report = document.querySelector('#report');

function displayBrief(result) {
  report.replaceChildren();
  const line = (tag, text) => {
    const element = document.createElement(tag);
    element.textContent = text;
    report.append(element);
    return element;
  };
  line('h3', result.domain);
  line('p', result.start + ' to ' + result.end + ' UTC');
  for (const item of result.updates) {
    line('h4', item.kind);
    line('p', item.text);
    const link = line('a', item.date + ' · Read source ↗');
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  for (const note of result.notes) line('p', note);
  report.hidden = false;
  report.focus();
}

research.addEventListener('submit', async event => {
  event.preventDefault();
  const button = research.querySelector('button');
  if (button.disabled) return;
  const payload = Object.fromEntries(new FormData(research));
  payload.consent = research.elements.consent.checked;
  button.disabled = true;
  report.hidden = true;
  progress.textContent = 'Checking dated sources. This can take up to a minute…';
  try {
    const response = await fetch('/api/brief', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) {
      progress.textContent = result.error;
      return;
    }
    progress.textContent = 'Request saved. Review the sources below.';
    displayBrief(result);
    research.reset();
  } catch {
    progress.textContent = 'The service could not return a brief. Please try later.';
  } finally {
    button.disabled = false;
  }
});

if (document.body.dataset.research) {
  const mode = document.body.dataset.research;
  document.querySelector('#coverage').textContent = (mode.includes('search')
    ? 'Checks the website and publicly indexed LinkedIn posts from the company, CEO, CTO and product team.'
    : 'Website only. LinkedIn search is offline.') +
    (mode.includes('ai') ? ' DeepSeek summarizes available sources.' : ' Showing source excerpts without AI.') +
    ' Five requests per day across all visitors. Results appear here.';
  document.querySelector('#brief-example').hidden = true;
  research.hidden = false;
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
