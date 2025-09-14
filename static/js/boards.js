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

  const ROUTES = (window.ROUTES || {});

  // ------- type meta -------
  const TYPE_INFO = {
    kanban:    {icon:'🧱', label:'Kanban',     color:'linear-gradient(135deg, rgba(255,91,126,.2), rgba(255,91,126,.05))'},
    list:      {icon:'📋', label:'List',       color:'linear-gradient(135deg, rgba(91,140,255,.2), rgba(91,140,255,.05))'},
    calendar:  {icon:'📅', label:'Calendar',   color:'linear-gradient(135deg, rgba(255,177,91,.2), rgba(255,177,91,.05))'},
    dashboard: {icon:'📊', label:'Dashboard',  color:'linear-gradient(135deg, rgba(127,91,255,.2), rgba(127,91,255,.05))'},
    mindmap:   {icon:'🧠', label:'Mind map',   color:'linear-gradient(135deg, rgba(255,91,255,.2), rgba(255,91,255,.05))'},
    mind:      {icon:'🧠', label:'Mind map',   color:'linear-gradient(135deg, rgba(255,91,255,.2), rgba(255,91,255,.05))'},
    tree:      {icon:'🌳', label:'Tidy tree',  color:'linear-gradient(135deg, rgba(77,201,152,.2), rgba(77,201,152,.05))'},
    focus:     {icon:'🎯', label:'Focus',      color:'linear-gradient(135deg, rgba(255,127,91,.2), rgba(255,127,91,.05))'}
  };

  // ------- State (Django backend) -------
  let boards = window.INITIAL_BOARDS || [];
  let editingId = null;
  let filterType = 'all';

  async function loadBoards(){
    try {
      const response = await fetch('/api/boards/');
      if (response.ok) {
        boards = await response.json();
        console.log('Loaded boards:', boards);
        render();
      } else {
        console.error('Failed to load boards:', response.status);
        // Fallback to empty array
        boards = [];
        render();
      }
    } catch (error) {
      console.error('Failed to load boards:', error);
      boards = [];
      render();
    }
  }

  async function createBoard(boardData) {
    try {
      console.log('Creating board:', boardData);
      const response = await fetch('/api/boards/create/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': getCSRFToken()
        },
        body: JSON.stringify(boardData)
      });
      console.log('Create response:', response.status);
      if (response.ok) {
        const newBoard = await response.json();
        console.log('New board created:', newBoard);
        boards.unshift(newBoard);
        render();
        return newBoard;
      } else {
        const errorText = await response.text();
        console.error('Create failed:', errorText);
      }
    } catch (error) {
      console.error('Failed to create board:', error);
    }
  }

  function getCSRFToken() {
    const token = document.querySelector('[name=csrfmiddlewaretoken]');
    if (token) return token.value;
    const metaToken = document.querySelector('meta[name="csrf-token"]');
    if (metaToken) return metaToken.getAttribute('content');
    return getCookie('csrftoken');
  }

  function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
      const cookies = document.cookie.split(';');
      for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i].trim();
        if (cookie.substring(0, name.length + 1) === (name + '=')) {
          cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
          break;
        }
      }
    }
    return cookieValue;
  }

  // ------- GLOBAL DROPDOWN (portal in <body>) -------
  // We create a single dropdown element and reuse it for all cards.
  const GLOBAL_DD = document.createElement('div');
  GLOBAL_DD.className = 'dropdown';
  document.body.appendChild(GLOBAL_DD);

  // Render dropdown content and attach action handlers for a given board
  function fillDropdownForBoard(board){
    // Build inner HTML each time to ensure fresh handlers
    GLOBAL_DD.innerHTML = `
      <button class="drop-item rename">Rename</button>
      <button class="drop-item retype">Change type</button>
      <button class="drop-item danger delete">Delete</button>
    `;

    // Bind actions
    GLOBAL_DD.querySelector('.rename').onclick = () => openModal('rename', board);
    GLOBAL_DD.querySelector('.retype').onclick = () => openModal('retype', board);
    GLOBAL_DD.querySelector('.delete').onclick = async () => {
      if (confirm('Are you sure you want to delete this board?')) {
        try {
          const response = await fetch(`/api/boards/${board.id}/delete/`, {
            method: 'POST',
            headers: {
              'X-CSRFToken': getCSRFToken()
            }
          });
          if (response.ok) {
            boards = boards.filter(x => x.id !== board.id);
            render();
          }
        } catch (error) {
          console.error('Failed to delete board:', error);
        }
      }
      hideDropdown();
    };
  }

  function showDropdown(anchorBtn, board){
    fillDropdownForBoard(board);
    GLOBAL_DD.style.visibility = 'hidden';
    GLOBAL_DD.style.display = 'block';

    // Force layout so offsetHeight becomes correct even right after display:block
    const rBtn  = anchorBtn.getBoundingClientRect();
    const menuW = 210; // CSS width
    const menuH = Math.min(280, GLOBAL_DD.offsetHeight || 0);

    const spaceBelow = window.innerHeight - rBtn.bottom;
    const openUp = spaceBelow < menuH + 12;

    const left = Math.min(window.innerWidth - 12 - menuW, rBtn.right - menuW);
    const top  = openUp ? (rBtn.top - menuH - 8) : (rBtn.bottom + 8);

    GLOBAL_DD.style.left = `${Math.max(12, left)}px`;
    GLOBAL_DD.style.top  = `${Math.max(12, top)}px`;
    GLOBAL_DD.style.visibility = 'visible';

    // Reposition on viewport changes
    const reflow = () => showDropdown(anchorBtn, board);
    // Save references so we can remove later
    GLOBAL_DD._reflow = reflow;
    window.addEventListener('resize', reflow);
    window.addEventListener('scroll', reflow, true);

    // Close on outside click
    const closeOnce = (e) => {
      if(!GLOBAL_DD.contains(e.target) && e.target !== anchorBtn){
        hideDropdown();
      }
    };
    setTimeout(() => document.addEventListener('click', closeOnce, { once:true }), 0);
  }

  function hideDropdown(){
    GLOBAL_DD.style.display = 'none';
    // Cleanup listeners
    if(GLOBAL_DD._reflow){
      window.removeEventListener('resize', GLOBAL_DD._reflow);
      window.removeEventListener('scroll', GLOBAL_DD._reflow, true);
      GLOBAL_DD._reflow = null;
    }
  }

  // ------- Helpers -------
  function hrefForBoard(type, id){
    const map = {
      tree: ROUTES.tree || '#',
      kanban: ROUTES.kanban || '#',
      list: ROUTES.list || '#',
      calendar: ROUTES.calendar || '#',
      dashboard: ROUTES.dashboard || '#',
      mind: ROUTES.mind || '#',
      mindmap: ROUTES.mind || '#',
      focus: ROUTES.focus || '#'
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
    const typeInfo = TYPE_INFO[b.type] || TYPE_INFO['list'];
    typeBadge.textContent = `${typeInfo.icon} ${typeInfo.label}`;
    typeBadge.title = typeInfo.label;

    node.querySelector('.badge.date').textContent = b.created;

    // mid background hint per type
    node.querySelector('.card-mid').style.background = typeInfo.color;

    // footer
    node.querySelector('.pill.tasks').textContent = `${b.tasks ?? 0} tasks`;
    node.querySelector('.title').textContent = b.name;

    // --- menu button ---
    const menuBtn = node.querySelector('.more');

    // Open the *global* dropdown (portal) near this button.
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // do not trigger overlay link
      showDropdown(menuBtn, b);
    });

    // overlay link
    const link = node.querySelector('.open-link');
    if (link) {
      const href = hrefForBoard(b.type, b.id);
      link.href = href;
      if (href === '#') {
        link.addEventListener('click', e => e.preventDefault());
      }
    }

    return node;
  }

  // ------- Modal helpers -------
  function selectedType(){
    const r = [...typeGrid.querySelectorAll('input[name="btype"]')].find(i => i.checked);
    return r ? r.value : 'list';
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
    hideDropdown(); // close menu when opening any modal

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
      selectType(filterType === 'all' ? 'kanban' : filterType);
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
  save.addEventListener('click', (e) => {
    e.preventDefault();
    console.log('Save button clicked');
    saveOrUpdate();
  });
  // Save on Enter in the name field
  nameI.addEventListener('keydown', (e) => {
    if(e.key === 'Enter'){ e.preventDefault(); saveOrUpdate(); }
  });
  // Close on Esc
  document.addEventListener('keydown', (e) => {
    if(!modal.hidden && e.key === 'Escape'){ closeModal(); }
  });

  async function saveOrUpdate(){
    const name = (nameI.value || '').trim() || 'Untitled';
    const desc = (descI.value || '').trim();
    const type = selectedType();

    if(editingId){
      // Update existing board
      try {
        const response = await fetch(`/api/boards/${editingId}/update/`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-CSRFToken': getCSRFToken()
          },
          body: JSON.stringify({ title: name, description: desc, board_type: type })
        });
        if (response.ok) {
          const updatedBoard = await response.json();
          const i = boards.findIndex(b => b.id === editingId);
          if (i > -1) {
            boards[i] = updatedBoard;
          }
          render();
        }
      } catch (error) {
        console.error('Failed to update board:', error);
      }
    } else {
      // Create new board
      await createBoard({
        title: name,
        description: desc,
        board_type: type
      });
    }
    closeModal();
  }

  chipBar?.addEventListener('click', (e) => {
    const btn = e.target.closest('.chip'); if(!btn) return;
    chipBar.querySelectorAll('.chip').forEach(x => x.classList.remove('is-active'));
    btn.classList.add('is-active');
    filterType = btn.dataset.type;
    render();
  });

  searchInput?.addEventListener('input', render);

  // initial load
  if (boards.length > 0) {
    render(); // Use initial data
  }
  loadBoards(); // Then load fresh data
});
