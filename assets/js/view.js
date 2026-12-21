// Full-screen view; turns the landscape page sideways on an upright phone
export function initViewer() {
  for (const button of document.querySelectorAll('[data-view]')) {
    button.onclick = () => {
      const box = document.body.appendChild(document.createElement('dialog'));
      box.className = 'view';
      const page = box.appendChild(document.querySelector(button.dataset.view).cloneNode(true));
      const close = box.appendChild(document.createElement('button'));
      close.textContent = 'Close';
      close.onclick = () => box.close();
      const fit = () => {
        const turn = innerHeight > innerWidth;
        const [w, h] = turn ? [innerHeight, innerWidth] : [innerWidth, innerHeight];
        page.style.transform = `translate(-50%,-50%) rotate(${turn ? 90 : 0}deg) scale(${Math.min(w / page.offsetWidth, h / page.offsetHeight) * 0.96})`;
      };
      box.onclose = () => { removeEventListener('resize', fit); box.remove(); };
      box.showModal();
      addEventListener('resize', fit);
      fit();
    };
  }
}
