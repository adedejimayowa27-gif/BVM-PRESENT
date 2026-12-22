import { tilt } from './motion.js';
const $ = (id) => document.getElementById(id);
const STEPS = [['lift', 0], ['break', 500], ['unfold', 1100], ['rise', 2000], ['done', 3600]];
let timers = [];
let busy = false;

function scatter(box, count) {
  for (let i = 0; i < count; i++) {
    const dot = box.appendChild(document.createElement('span'));
    const t = 14 + Math.random() * 14;
    dot.style.setProperty('--x', `${Math.random() * 100}%`);
    dot.style.setProperty('--s', `${(2 + Math.random() * 3).toFixed(1)}px`);
    dot.style.setProperty('--t', `${t.toFixed(1)}s`);
    dot.style.setProperty('--d', `${(-Math.random() * t).toFixed(1)}s`);
  }
}

function finish() {
  $('ready').hidden = false;
  $('ready').querySelector('h2').focus({ preventScroll: true });
  $('ready').scrollIntoView({ block: 'nearest' });
}

function open() {
  if (busy) return;
  busy = true;
  $('seal').disabled = true;
  $('stage').scrollIntoView({ behavior: 'smooth', block: 'center' });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  timers = STEPS.map(([name, ms]) => setTimeout(() => {
    $('stage').classList.add(name);
    if (name === 'done') finish();
  }, calm ? 0 : ms));
}

function replay() {
  timers.forEach(clearTimeout);
  $('stage').className = 'stage reset';
  void $('stage').offsetWidth; // apply the closed state without transitions
  $('stage').className = 'stage';
  $('ready').hidden = true;
  $('note').textContent = '';
  $('seal').disabled = false;
  busy = false;
  $('seal').focus();
}

function fail(title, text) {
  $('loading').hidden = true;
  $('missing-title').textContent = title;
  $('missing-text').textContent = text;
  $('missing').hidden = false;
}

const notFound = () => fail('THIS PRESENT COULD NOT BE FOUND.', 'Please check the link you received from Mayorcity, or ask for it to be sent again.');

export async function initEnvelope() {
  scatter($('dust'), 36);
  const colors = ['#f6e7bb', '#ffd98a', '#9fe3c4', '#fff5dc'];
  for (let i = 0; i < 18; i++) {   // string of lights along the wire
    const x = i / 17 * 100, t = (x % 25) / 25, bulb = $('lights').appendChild(document.createElement('span'));
    bulb.style.setProperty('--x', `${x}%`);
    bulb.style.setProperty('--y', `${(8 + 104 * t * (1 - t)) / 40 * 56}px`);
    bulb.style.setProperty('--c', colors[i % 4]);
    bulb.style.setProperty('--d', `${(i * 0.37 % 2.5).toFixed(2)}s`);
  }
  const preview = new URLSearchParams(location.search).has('preview') && sessionStorage.getItem('mc-preview');
  const token = preview ? 'preview' : location.pathname.match(/^\/p\/([\w-]+)/)?.[1] ?? new URLSearchParams(location.hash.slice(1)).get('t');
  addEventListener('hashchange', () => location.reload());
  if (!token) return notFound();
  let data = preview ? JSON.parse(preview) : null;
  if (preview) document.body.insertAdjacentHTML('afterbegin', '<p class="center"><strong>Preview only. Close this tab to return to editing.</strong></p>');
  else try {
    const res = await fetch('/api/envelope', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token })
    });
    if (res.status === 404) return notFound();
    if (!res.ok) throw new Error();
    data = await res.json();
  } catch {
    return fail('Your present is taking a moment.', 'Check your connection, then refresh this page.');
  }
  document.querySelectorAll('[data-name]').forEach((el) => { el.textContent = data.name; });
  for (const dot of Array.from({ length: 30 }, () => $('sparks').appendChild(document.createElement('span')))) {
    const a = Math.random() * 6.283, d = 40 + Math.random() * 120;
    dot.style.setProperty('--dx', `${Math.cos(a) * d}px`); dot.style.setProperty('--dy', `${Math.sin(a) * d - 40}px`);
    dot.style.setProperty('--d', `${(Math.random() * -8).toFixed(1)}s`);
  }
  tilt($('stage')); document.body.dataset.step = 1;
  $('loading').hidden = true;
  $('welcome').hidden = false;
  $('env').onclick = open;
  $('replay').onclick = replay;
  // Prompt 3 integration: listen for "mc:explore", call preventDefault(), show the letter.
  $('explore').onclick = () => {
    const unhandled = dispatchEvent(new CustomEvent('mc:explore', { cancelable: true, detail: { token, ...data } }));
    if (unhandled) $('note').textContent = 'Your Christmas letter is still being prepared. Keep your link to return.';
  };
}
