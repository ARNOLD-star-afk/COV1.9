// Drawer, profile dropdown, reveal-on-scroll, and card glow follower
document.addEventListener('DOMContentLoaded', () => {
  // Drawer
  const burger = document.getElementById('hamburger');
  const drawer = document.getElementById('drawer');
  const back   = document.getElementById('drawerBack');
  const closeX = document.getElementById('drawerClose');

  const open = () => {
    drawer.classList.add('open');
    back.classList.add('show');
    burger?.setAttribute('aria-expanded', 'true');
  };
  const close = () => {
    drawer.classList.remove('open');
    back.classList.remove('show');
    burger?.setAttribute('aria-expanded', 'false');
  };

  burger?.addEventListener('click', () => {
    drawer.classList.contains('open') ? close() : open();
  });
  back?.addEventListener('click', close);
  closeX?.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer?.classList.contains('open')) close();
  });

  // Profile dropdown
  const pbtn = document.getElementById('profileBtn');
  const menu = document.getElementById('profileMenu');
  const toggleMenu = () => {
    const shown = menu.style.display === 'block';
    menu.style.display = shown ? 'none' : 'block';
    pbtn?.setAttribute('aria-expanded', shown ? 'false' : 'true');
  };
  pbtn?.addEventListener('click', (e) => { e.stopPropagation(); toggleMenu(); });
  document.addEventListener('click', (e) => {
    if (menu && menu.style.display === 'block' && !pbtn?.contains(e.target)) {
      menu.style.display = 'none';
      pbtn?.setAttribute('aria-expanded', 'false');
    }
  });

  // Reveal on scroll
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // Card glow follows cursor
  document.querySelectorAll('.card.glow').forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  // iOS summary focus fix
  document.querySelectorAll('details > summary').forEach(s => {
    s.addEventListener('click', () => s.blur());
  });
});
