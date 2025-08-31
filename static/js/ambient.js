// static/js/ambient.js
(function(){
  const root = document.documentElement;

  // cursor vars
  function onMove(e){
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    root.style.setProperty('--mx', `${(e.clientX / w) * 100}%`);
    root.style.setProperty('--my', `${(e.clientY / h) * 100}%`);
  }
  window.addEventListener('mousemove', onMove, {passive:true});

  // darken header on scroll (supports .app-header / .site-header)
  const header = document.querySelector('.app-header, .site-header, .nav');
  if(header){
    const onScroll = () => {
      const y = window.scrollY || 0;
      header.style.background = y>10
        ? 'linear-gradient(to bottom, rgba(10,17,32,.80), rgba(10,17,32,.35))'
        : 'linear-gradient(to bottom, rgba(10,17,32,.65), rgba(10,17,32,.20))';
    };
    window.addEventListener('scroll', onScroll, {passive:true});
    onScroll();
  }
})();
