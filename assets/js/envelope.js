import { renderLetter } from './letter.js';
import { renderAward } from './award.js';

export async function loadEnvelope() {
  const token = new URLSearchParams(location.hash.slice(1)).get('t');
  if (!token) return;
  const status = document.getElementById('status');
  const button = document.getElementById('open');
  status.textContent = 'Preparing your envelope…';
  try {
    const res = await fetch('/api/envelope', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token })
    });
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    status.textContent = `A Christmas present for ${data.name}`;
    button.hidden = false;
    button.onclick = () => {
      renderLetter(data); renderAward(data);
      document.getElementById('envelope').hidden = true;
    };
  } catch {
    status.textContent = 'This envelope could not be opened. Check your link or ask Mayorcity for a new one.';
  }
}
