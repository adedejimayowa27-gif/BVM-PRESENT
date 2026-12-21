const LIB = 'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js';
const GREEN = '#0c2a20', GOLD = '#8a6d2f', LIGHT = '#c5a35e', PALE = '#f6e7bb';

const loadLib = () => window.jspdf ? Promise.resolve() : new Promise((done, fail) => {
  const tag = document.createElement('script');
  tag.src = LIB;
  tag.onload = done;
  tag.onerror = () => { tag.remove(); fail(new Error('library')); };
  document.head.append(tag);
});

async function font(doc, file, style) {
  const res = await fetch(`/assets/fonts/${file}`);
  if (!res.ok) throw new Error('font');
  const blob = await res.blob();
  const url = await new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result);
    reader.readAsDataURL(blob);
  });
  doc.addFileToVFS(file, url.split(',')[1]);
  doc.addFont(file, 'garamond', style);
}

async function start() {
  await loadLib();
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  await font(doc, 'EBGaramond-Regular.ttf', 'normal');
  await font(doc, 'EBGaramond-Italic.ttf', 'italic');
  const clean = (t) => String(t).normalize('NFC').replace(/\r/g, '').replace(/\t/g, ' ');
  const set = (size, color = GREEN, style = 'normal') => doc.setFont('garamond', style).setFontSize(size).setTextColor(color);
  // One centred line, shrunk if wider than max
  const mid = (text, x, y, size, color, style, max = 240) => {
    set(size, color, style);
    const wide = doc.getTextWidth(clean(text));
    if (wide > max) doc.setFontSize(size * max / wide);
    doc.text(clean(text), x, y, { align: 'center' });
  };
  const wrap = (text, width) => clean(text).split('\n').flatMap((p) => (p ? doc.splitTextToSize(p, width) : ['']));
  const seal = (x, y, r) => {
    doc.setFillColor(LIGHT).circle(x, y, r, 'F');
    doc.setFillColor(PALE).circle(x, y, r * 0.75, 'F');
    doc.setDrawColor(GOLD).setLineWidth(0.5).circle(x, y, r * 0.88);
    mid('M', x, y + r * 0.27, r * 2.2, GREEN, 'normal', r * 2);
  };
  const save = (kind, name) => doc.save(`Mayorcity-${kind}-${name.replace(/[^\p{L}\p{N}]+/gu, '-')}.pdf`);
  return { doc, set, mid, wrap, seal, save };
}

export async function savePdf({ name, message, remarks }) {
  const { doc, set, mid, wrap, seal, save } = await start();
  let y;
  const page = () => {
    doc.setFillColor('#fbf6e8').rect(0, 0, 297, 210, 'F');
    doc.setFillColor(GREEN).rect(0, 0, 90, 210, 'F');
    doc.setFillColor(LIGHT).rect(90, 0, 2.2, 210, 'F');
    doc.setDrawColor(GOLD).setLineWidth(0.3).rect(98, 6, 193, 198).rect(100, 8, 189, 194);
    seal(45, 62, 15);
    mid('MAYORCITY', 45, 95, 26, PALE, 'normal', 76);
    mid('CHRISTMAS 2026', 45, 107, 12, LIGHT);
    mid('A PERSONAL MESSAGE FOR YOU', 45, 115, 10, LIGHT);
    y = 24;
  };
  const write = (text, size, color, style) => {
    set(size, color, style);
    for (const line of wrap(text, 166)) {
      if (y > 192) { doc.addPage(); page(); }
      set(size, color, style);
      doc.text(line, 111, y);
      y += size * 0.5;
    }
  };
  page();
  write('Dear', 14);
  y += 3;
  write(name, 25, GOLD, 'italic');
  y += 3;
  write(message, message.length > 700 ? 11.5 : 14);
  y += 6;
  write('With appreciation,', 13, GREEN, 'italic');
  y += 2;
  write('MAYORCITY', 20, GOLD);
  if (remarks?.trim()) { y += 3; write(remarks, 11, '#5d6b60', 'italic'); }
  save('Christmas-Letter', name);
}

export async function saveCertificate({ name, award, citation }) {
  const { doc, set, mid, wrap, seal, save } = await start();
  const frame = () => {
    doc.setFillColor('#fbf6e6').rect(0, 0, 297, 210, 'F');
    doc.setDrawColor(GREEN).setLineWidth(5.5).rect(2.75, 2.75, 291.5, 204.5);
    doc.setDrawColor(LIGHT).setLineWidth(1.5).rect(6.5, 6.5, 284, 197);
    doc.setDrawColor(GOLD).setLineWidth(0.3).rect(10, 10, 277, 190);
    doc.setFillColor(GOLD);
    for (const [x, y] of [[10, 10], [278, 10], [10, 191], [278, 191]]) doc.rect(x, y, 9, 9, 'F');
    seal(148.5, 182, 13);
    doc.setLineWidth(0.3).line(32, 182, 108, 182).line(189, 182, 265, 182);
    mid('PRESENTED BY MAYORCITY', 70, 188, 10, GOLD);
    mid('CHRISTMAS 2026', 227, 188, 10, GOLD);
  };
  frame();
  mid('MAYORCITY PRESENTS', 148.5, 23, 11, GOLD);
  mid('THE BETTER VERSION OF MAYORCITY', 148.5, 35, 27);
  mid('2026 END-OF-YEAR RECOGNITION', 148.5, 43, 11, GOLD);
  mid('PROUDLY PRESENTED TO', 148.5, 55, 10, GOLD);
  mid(name, 148.5, 72, 46, GREEN, 'italic');
  doc.setDrawColor(LIGHT).setLineWidth(0.6).line(65, 77, 232, 77);
  doc.setFillColor(GREEN).rect(38, 83, 221, 19, 'F');
  doc.setDrawColor(LIGHT).line(38, 85, 259, 85).line(38, 100, 259, 100);
  mid('A BETTER VERSION OF MAYORCITY', 148.5, 96, 27, PALE);
  mid(award, 148.5, 115, 21, GOLD);
  let size = 15, lines;
  for (; ; size -= 1) {
    set(size);
    lines = wrap(citation, 220);
    if (lines.length * size * 0.45 <= 38 || size === 10) break;
  }
  let y = 126;
  for (const line of lines) {
    if (y > 164) { doc.addPage(); frame(); mid(name, 148.5, 35, 24, GREEN, 'italic'); y = 55; }
    mid(line, 148.5, y, size);
    y += size * 0.45;
  }
  save('Recognition', name);
}
