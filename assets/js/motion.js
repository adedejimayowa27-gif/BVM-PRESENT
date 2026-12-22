const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Cross-fades between scenes and updates the step indicator
export function swap(change, step) {
  const run = () => { if (step) document.body.dataset.step = step; change(); };
  if (document.startViewTransition && !calm()) document.startViewTransition(run); else run();
}

// Envelope follows the pointer in 3D
export function tilt(stage) {
  if (calm()) return;
  let frame = 0;
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' || frame || stage.classList.contains('lift')) return;
    frame = requestAnimationFrame(() => {
      const r = stage.getBoundingClientRect();
      stage.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - .5) * 14}deg`);
      stage.style.setProperty('--rx', `${(.5 - (e.clientY - r.top) / r.height) * 10}deg`);
      frame = 0;
    });
  });
  stage.addEventListener('pointerleave', () => { stage.style.setProperty('--rx', '0deg'); stage.style.setProperty('--ry', '0deg'); });
}
