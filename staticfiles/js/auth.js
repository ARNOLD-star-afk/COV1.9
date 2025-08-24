// Animated segmented switch: slides the pill then navigates.
(function () {
  const seg = document.querySelector('.tabs.seg');
  if (!seg) return;

  // create indicator if missing
  let ind = seg.querySelector('.seg-indicator');
  if (!ind) {
    ind = document.createElement('span');
    ind.className = 'seg-indicator';
    seg.prepend(ind);
  }

  const tabs = Array.from(seg.querySelectorAll('.tab'));
  const current = seg.dataset.active || (tabs.find(t => t.classList.contains('active'))?.dataset.key);
  const idx = current === 'register' ? 1 : 0;

  // set initial position without animation
  ind.style.transition = 'none';
  ind.style.transform = `translateX(${idx * 100}%)`;
  requestAnimationFrame(()=> ind.style.transition = '');

  tabs.forEach((t, i) => {
    t.addEventListener('click', (e) => {
      if (t.classList.contains('active')) return; // already there
      e.preventDefault();
      // animate pill
      ind.style.transform = `translateX(${i * 100}%)`;
      tabs.forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      const href = t.getAttribute('href');
      // small delay to let the slide play, then navigate
      setTimeout(() => { window.location.href = href; }, 280);
    }, { passive: false });
  });
})();
