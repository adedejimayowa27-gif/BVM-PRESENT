const LIB = 'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js';
const GREEN = '#0c2a20';
const GOLD = '#8c713a';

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
  const url = await new Promise(async (done) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result);
    reader.readAsDataURL(await res.blob());
  });
  doc.addFileToVFS(file, url.split(',')[1]);
  doc.addFont(file, 'garamond', style);
}

export async function savePdf({ name, message, remarks }) {
  await loadLib();
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' });
  await font(doc, 'EBGaramond-Regular.ttf', 'normal');
  await font(doc, 'EBGaramond-Italic.ttf', 'italic');

  const paper = () => {
    doc.setFillColor('#fbf7ea').rect(0, 0, 210, 297, 'F');
    doc.setDrawColor(GOLD).setLineWidth(0.4).rect(10, 10, 190, 277);
  };
  let y = 28;
  const write = (text, { size = 13, style = 'normal', color = GREEN, center = false } = {}) => {
    doc.setFont('garamond', style).setFontSize(size);
    const step = size * 0.53;
    for (const paragraph of String(text).normalize('NFC').replace(/\r/g, '').replace(/\t/g, '    ').split('\n')) {
      for (const line of paragraph ? doc.splitTextToSize(paragraph, 160) : ['']) {
        if (y > 272) { doc.addPage(); paper(); y = 28; }
        doc.setFont('garamond', style).setFontSize(size).setTextColor(color);
        doc.text(line, center ? 105 : 25, y, center ? { align: 'center' } : undefined);
        y += step;
      }
    }
  };

  paper();
  write('MAYORCITY', { size: 26, center: true });
  write('CHRISTMAS 2026\nA PERSONAL MESSAGE FOR YOU', { size: 10, color: GOLD, center: true });
  doc.setDrawColor(GOLD).line(75, y, 135, y);
  y += 12;
  write(`Dear ${name},`, { size: 17, style: 'italic' });
  y += 4;
  write(message);
  if (y > 245) { doc.addPage(); paper(); y = 28; }
  y += 8;
  write('With appreciation,', { style: 'italic' });
  write('MAYORCITY', { size: 20, color: GOLD });
  if (remarks?.trim()) {
    y += 6;
    doc.setDrawColor(GOLD).line(25, y - 4, 75, y - 4);
    y += 3;
    write(remarks, { style: 'italic' });
  }
  doc.save(`Mayorcity-Christmas-Letter-${name.replace(/[^\p{L}\p{N}]+/gu, '-')}.pdf`);
}

export async function saveCertificate({ name, award, citation }) {
  await loadLib();
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: 'landscape' });
  await font(doc, 'EBGaramond-Regular.ttf', 'normal');
  await font(doc, 'EBGaramond-Italic.ttf', 'italic');
  const clean = (t) => String(t).normalize('NFC').replace(/\r/g, '').replace(/\t/g, ' ');
  const frame = () => {
    doc.setFillColor('#fbf7ea').rect(0, 0, 297, 210, 'F');
    doc.setDrawColor('#14503b').setLineWidth(1.2).rect(8, 8, 281, 194);
    doc.setDrawColor(GOLD).setLineWidth(0.5).rect(11.5, 11.5, 274, 187);
    for (const [x, y, dx, dy] of [[15, 15, 1, 1], [282, 15, -1, 1], [15, 195, 1, -1], [282, 195, -1, -1]]) {
      doc.setLineWidth(1).line(x, y, x + 16 * dx, y).line(x, y, x, y + 16 * dy);
    }
      doc.setDrawColor(GOLD).setLineWidth(0.3).line(30, 184, 267, 184);
    doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(GOLD);
    doc.text('PRESENTED BY MAYORCITY', 30, 190);
    doc.text('CHRISTMAS 2026', 267, 190, { align: 'right' });
  };
  let y;
  // Centred text that shrinks to fit one line
  const line = (text, at, size, color = GREEN, face = 'garamond', style = 'normal') => {
    doc.setFont(face, style).setFontSize(size).setTextColor(color);
    const width = doc.getTextWidth(clean(text));
    if (width > 240) doc.setFontSize(size * 240 / width);
    doc.text(clean(text), 148.5, at, { align: 'center' });
  };
  frame();
  line('MAYORCITY PRESENTS', 25, 10, GOLD, 'helvetica');
  line('THE BETTER VERSION OF MAYORCITY', 35, 23);
  line('2026 END-OF-YEAR RECOGNITION', 43, 10, GOLD, 'helvetica');
  line('PROUDLY PRESENTED TO', 55, 9, GOLD, 'helvetica');
  line(name, 70, 36, GREEN, 'garamond', 'italic');
  doc.setFillColor(GREEN).rect(30, 77, 237, 20, 'F');
  line('A BETTER VERSION OF MAYORCITY', 90, 28, '#d8c08a');
  line(award, 109, 18, GOLD);

  // Largest size (down to 10pt) at which the citation fits; otherwise continue on page two
  let size = 15;
  let lines;
  for (; ; size -= 1) {
    doc.setFont('garamond', 'normal').setFontSize(size);
    lines = clean(citation).split('\n').flatMap((p) => (p ? doc.splitTextToSize(p, 220) : ['']));
    if (lines.length * size * 0.5 <= 62 || size === 10) break;
  }
  y = 119;
  for (const text of lines) {
    if (y > 180) { doc.addPage(); frame(); line('A BETTER VERSION OF MAYORCITY', 28, 20); line(name, 39, 16); y = 54; }
    line(text, y, size);
    y += size * 0.5;
  }
  doc.save(`Mayorcity-Recognition-${name.replace(/[^\p{L}\p{N}]+/gu, '-')}.pdf`);
}
