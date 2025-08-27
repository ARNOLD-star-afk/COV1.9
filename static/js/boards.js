// Boards page: localStorage state + UI
document.addEventListener('DOMContentLoaded', () => {
  // ------- DOM nodes -------
  const grid        = document.getElementById('boardGrid');
  const searchInput = document.getElementById('searchInput');
  const newBtn      = document.getElementById('newBoardBtn');

  const modal  = document.getElementById('boardModal');
  const back   = document.getElementById('modalBack');
  const closeX = document.getElementById('modalClose');
  const cancel = document.getElementById('modalCancel');
  const save   = document.getElementById('modalSave');
  const title  = document.getElementById('modalTitle');

  const nameI    = document.getElementById('boardName');
  const descI    = document.getElementById('boardDesc');
  const typeGrid = document.getElementById('typeGrid');

  const tpl     = document.getElementById('cardTpl');
  const chipBar = document.querySelector('.filters');

  // Routes provided by Django in boards.html (used to build overlay link).
  // If a route is '#', clicks will be prevented.
  const ROUTES = (window.ROUTES || {});

  // ------- type meta -------
  const TYPE_INFO = {
    mind:    {icon:'🧠', label:'Mind map',  color:'linear-gradient(135deg, rgba(127,91,255,.2), rgba(127,91,255,.05))'},
    tree:    {icon:'🌳', label:'Tidy tree', color:'linear-gradient(135deg, rgba(77,201,152,.2), rgba(77,201,152,.05))'},
    graph:   {icon:'🕸️', label:'Graph',    color:'linear-gradient(135deg, rgba(255,177,91,.2), rgba(255,177,91,.05))'},
    table:   {icon:'📊', label:'Table',     color:'linear-gradient(135deg, rgba(91,140,255,.2), rgba(91,140,255,.05))'},
    columns: {icon:'🧱', label:'Columns',   color:'linear-gradient(135deg, rgba(255,91,126,.2), rgba(255,91,126,.05))'}
  };

  // ------- State (localStorage) -------
  let boards = load() || [];      // start empty — user creates boards manually
  let editingId = null;
  let filterType = 'all';

  function load(){
    try { return JSON.parse(localStorage.getItem('todo.boards')); }
    catch { return null; }
  }
  function saveState(){
    localStorage.setItem('todo.boards', JSON.stringify(boards));
  }

  // ------- Helpers -------
  // Map board type -> page URL. We pass board id as query for future use.
  function hrefForBoard(type, id){
    const map = {
      tree: ROUTES.tree || ROUTES.tidy || '#',
      columns: ROUTES.columns || '#',
      table: ROUTES.table || '#',
      mind: ROUTES.mind || '#',
      graph: ROUTES.graph || '#'
    };
    const base = map[type] || '#';
    if (base === '#' || !base) return '#';
    const sep = base.includes('?') ? '&' : '?';
    return `${base}${sep}board=${encodeURIComponent(id)}`;
  }

  // ------- Render grid -------
  function render(){
    grid.innerHTML = '';
    const term = (searchInput?.value || '').toLowerCase();

    boards
      .filter(b => (filterType === 'all' || b.type === filterType))
      .filter(b => b.name.toLowerCase().includes(term))
      .forEach(b => grid.appendChild(renderCard(b)));

    // pointer glow per card
    grid.querySelectorAll('.card').forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${e.clientX - r.left}px`);
        card.style.setProperty('--my', `${e.clientY - r.top}px`);
      });
    });
  }

  function renderCard(b){
    const node = tpl.content.firstElementChild.cloneNode(true);

    // badges
    const typeBadge = node.querySelector('.badge.type');
    typeBadge.textContent = `${TYPE_INFO[b.type].icon} ${TYPE_INFO[b.type].label}`;
    typeBadge.title = TYPE_INFO[b.type].label;

    node.querySelector('.badge.date').textContent = b.created;

    // mid background hint per type
    node.querySelector('.card-mid').style.background = TYPE_INFO[b.type].color;

    // footer
    node.querySelector('.pill.tasks').textContent = `${b.tasks ?? 0} tasks`;
    node.querySelector('.title').textContent = b.name;

    // menu (stop propagation so overlay link doesn't capture the click)
    const menuBtn = node.querySelector('.more');
    const dd = node.querySelector('.dropdown');
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dd.style.display = dd.style.display === 'block' ? 'none' : 'block';
      const closeOnce = () => { dd.style.display = 'none'; document.removeEventListener('click', closeOnce); };
      document.addEventListener('click', closeOnce);
    });
    dd.addEventListener('click', e => e.stopPropagation());

    node.querySelector('.drop-item.rename').addEventListener('click', () => {
      openModal('rename', b);
    });
    node.querySelector('.drop-item.retype').addEventListener('click', () => {
      openModal('retype', b);
    });
    node.querySelector('.drop-item.delete').addEventListener('click', () => {
      boards = boards.filter(x => x.id !== b.id);
      saveState(); render();
    });

    // overlay link: whole card is clickable; if route is '#', cancel navigation
    const link = node.querySelector('.open-link');
    if (link) {
      const href = hrefForBoard(b.type, b.id);
      link.href = href;
      if (href === '#') {
        link.addEventListener('click', e => e.preventDefault()); // no route yet
      }
    }

    return node;
  }

  // ------- Modal helpers -------
  function selectedType(){
    const r = [...typeGrid.querySelectorAll('input[name="btype"]')].find(i => i.checked);
    return r ? r.value : 'columns';
  }
  function selectType(t){
    const card = typeGrid.querySelector(`.type-card[data-type="${t}"]`);
    if(card){
      typeGrid.querySelectorAll('.type-card').forEach(x => x.classList.remove('active'));
      card.classList.add('active');
      card.querySelector('input').checked = true;
    }
  }

  function openModal(mode, board){
    back.hidden = false;
    modal.hidden = false;
    document.body.style.overflow = 'hidden'; // lock scroll

    // reset selection
    typeGrid.querySelectorAll('.type-card').forEach(el => {
      el.classList.remove('active');
      el.querySelector('input').checked = false;
    });

    if(mode === 'create'){
      editingId = null;
      title.textContent = 'Create board';
      nameI.value = '';
      descI.value = '';
      // preselect current filter if not "all"
      selectType(filterType === 'all' ? 'columns' : filterType);
      save.textContent = 'Create';
    }else{
      editingId = board.id;
      title.textContent = (mode === 'rename' ? 'Rename board' : 'Change board type');
      nameI.value = board.name;
      descI.value = board.desc || '';
      selectType(board.type);
      save.textContent = 'Save';
    }
    nameI.focus();
  }

  function closeModal(){
    back.hidden = true;
    modal.hidden = true;
    document.body.style.overflow = '';
  }

  // entire type card behaves like a radio
  typeGrid.querySelectorAll('.type-card').forEach(card => {
    card.addEventListener('click', () => selectType(card.dataset.type));
  });

  // ------- Events -------
  newBtn?.addEventListener('click', () => openModal('create'));
  closeX.addEventListener('click', closeModal);
  cancel.addEventListener('click', closeModal);
  back.addEventListener('click', closeModal);

  // Save on click
  save.addEventListener('click', saveOrUpdate);
  // Save on Enter in the name field (common quick action)
  nameI.addEventListener('keydown', (e) => {
    if(e.key === 'Enter'){ e.preventDefault(); saveOrUpdate(); }
  });
  // Close on Esc for convenience
  document.addEventListener('keydown', (e) => {
    if(!modal.hidden && e.key === 'Escape'){ closeModal(); }
  });

  function saveOrUpdate(){
    const name = (nameI.value || '').trim() || 'Untitled';
    const desc = (descI.value || '').trim();
    const type = selectedType();

    if(editingId){
      const i = boards.findIndex(b => b.id === editingId);
      if(i > -1){
        boards[i].name = name;
        boards[i].type = type;
        boards[i].desc = desc;
      }
    }else{
      boards.unshift({
        id: String(Date.now() + Math.random()),
        name,
        desc,
        type,
        tasks: 0,
        created: new Date().toISOString().slice(0,10)
      });
    }
    saveState(); render(); closeModal();
  }

  chipBar?.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip'); if(!btn) return;
    chipBar.querySelectorAll('.chip').forEach(x => x.classList.remove('is-active'));
    btn.classList.add('is-active');
    filterType = btn.dataset.type;
    render();
  });

  searchInput?.addEventListener('input', render);

  // initial paint
  render();
});
