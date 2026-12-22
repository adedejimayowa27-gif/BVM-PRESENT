import { swap } from './motion.js';
const $ = (id) => document.getElementById(id);
let person;

function go(id) {
  swap(() => {
    for (const view of ['letter-view', 'award-view', 'closing']) $(view).hidden = view !== id;
    scrollTo(0, 0);
    $(id).querySelector('h2').focus({ preventScroll: true });
  }, id === 'letter-view' ? 2 : id === 'award-view' ? 3 : 4);
}

function render({ name, award, citation }) {
  const ready = Boolean(award?.trim() && citation?.trim());
  $('a-name').textContent = $('c-name').textContent = name;
  $('a-title').textContent = award ?? '';
  $('a-cite').textContent = citation ?? '';
  $('a-cite').classList.toggle('long', (citation?.length ?? 0) > 450);
  for (const id of ['cert', 'a-pdf', 'a-print']) $(id).hidden = !ready;
  $('a-missing').hidden = ready;
}

async function download() {
  $('a-pdf').disabled = true;
  $('a-status').textContent = 'Preparing your certificate…';
  try {
    const { saveCertificate } = await import('./pdf.js');
    await saveCertificate(person);
    $('a-status').textContent = 'Your PDF is ready. If nothing downloaded, open your link in Chrome or Safari.';
  } catch {
    $('a-status').textContent = 'The PDF could not be made. Check your connection and try again, or use Print certificate.';
  }
  $('a-pdf').disabled = false;
}

export function initAward() {
  addEventListener('mc:recognition', (e) => {
    e.preventDefault();
    person = e.detail;
    render(person);
    go('award-view');
  });
  $('a-pdf').onclick = download;
  $('a-print').onclick = () => print();
  $('a-back').onclick = () => go('letter-view');
  $('keep').onclick = () => go('closing');
  $('c-back').onclick = () => go('award-view');
}
