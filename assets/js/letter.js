import { swap } from './motion.js';
const $ = (id) => document.getElementById(id);
let letter;

function show(open) {
  swap(() => {
    $('letter-view').hidden = !open;
    $('welcome').hidden = open;
    scrollTo(0, 0);
    (open ? $('letter-view') : $('stage')).querySelector(open ? 'h2' : '.wax, button')?.focus({ preventScroll: true });
  }, open ? 2 : 1);
}

function render({ name, message, remarks }) {
  const has = Boolean(message?.trim());
  $('l-name').textContent = name;
  $('l-body').textContent = has ? message.replace(/^[ \t]+/gm, '') : 'Your letter is still being written. Please check back soon, or ask Mayorcity about it.';
  const size = message?.length ?? 0;
  $('l-body').classList.toggle('mid', size > 350 && size <= 700);
  $('l-body').classList.toggle('long', size > 700);
  $('l-extra').textContent = (remarks ?? '').replace(/^[ \t]+/gm, '');
  $('l-extra').hidden = !has || !remarks?.trim();
  for (const id of ['l-close', 'pdf', 'print']) $(id).hidden = !has;
}

async function download() {
  $('pdf').disabled = true;
  $('l-status').textContent = 'Preparing your PDF…';
  try {
    const { savePdf } = await import('./pdf.js');
    await savePdf(letter);
    $('l-status').textContent = 'Your PDF is ready. If nothing downloaded, open your link in Chrome or Safari.';
  } catch {
    $('l-status').textContent = 'The PDF could not be made. Check your connection and try again, or use Print letter.';
  }
  $('pdf').disabled = false;
}

export function initLetter() {
  addEventListener('mc:explore', (e) => {
    e.preventDefault();
    letter = e.detail;
    render(letter);
    show(true);
  });
  $('pdf').onclick = download;
  $('print').onclick = () => print();
  $('back').onclick = () => show(false);
  $('again').onclick = () => document.querySelector('.paper').scrollIntoView();
  // Prompt 4 integration: listen for "mc:recognition" and call preventDefault().
  $('next').onclick = () => {
    const unhandled = dispatchEvent(new CustomEvent('mc:recognition', { cancelable: true, detail: letter }));
    if (unhandled) $('l-status').textContent = 'Your recognition is still being prepared. Your letter stays here for you.';
  };
}
