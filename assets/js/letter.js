export function renderLetter({ message, remarks }) {
  const el = document.getElementById('letter');
  el.textContent = [message, remarks].filter(Boolean).join('\n\n');
  el.hidden = false;
}
