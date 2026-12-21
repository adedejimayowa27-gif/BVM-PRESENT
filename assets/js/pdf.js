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
