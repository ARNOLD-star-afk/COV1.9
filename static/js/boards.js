// Boards page: localStorage state + UI
document.addEventListener('DOMContentLoaded', () => {
  // DOM nodes
  const grid       = document.getElementById('boardGrid');
  const searchInput= document.getElementById('searchInput');
  const newBtn     = document.getElementById('newBoardBtn');

  const modal  = document.getElementById('boardModal');
  const back   = document.getElementById('modalBack');
  const closeX = document.getElementById('modalClose');
  const cancel = document.getElementById('modalCancel');
  const save   = document.getElementById('modalSave');
  const title  = document.getElementById('modalTitle');

  const nameI = document.getElementById('boardName');
  const descI = document.getElementById('boardDesc'); // description was added in HTML
  const typeGrid = document.getElementById('typeGrid');

  const tpl   = document.getElementById('cardTpl');
  const chipBar = document.querySelector('.filters');

  // Icons/colors for badges
  const TYPE_INFO = {
    mind:    {icon:'🧠', label:'Mind map',  color:'linear-gradient(135deg, rgba(127,91,255,.2), rgba(127,91,255,.05))'},
    tree:    {icon:'🌳', label:'Tidy tree', color:'linear-gradient(135deg, rgba(77,201,152,.2), rgba(77,201,152,.05))'},
    graph:   {icon:'🕸️', label:'Graph',    color:'linear-gradient(135deg, rgba(255,177,91,.2), rgba(255,177,91,.05))'},
    table:   {icon:'📊', label:'Table',     color:'linear-gradient(135deg, rgba(91,140,255,.2), rgba(91,140,255,.05))'},
    columns: {icon:'🧱', label:'Columns',   color:'linear-gradient(135deg, rgba(255,91,126,.2), rgba(255,91,126,.05))'}
  };

  // ---- State in localStorage (no demo seed) ----
  let boards = load() || [];        // start empty
  let editingId = null;
  let filterType = 'all';

  function load(){
    try { return JSON.parse(localStorage.getItem('todo.boards')); }
    catch { return null; }
  }
  function saveState(){
    localStorage.setItem('todo.boards', JSON.stringify(boards));
  }

  // ---- Render grid ----
  function render(){
    grid.innerHTML = '';
    const term = (searchInput.value || '').toLowerCase();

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

    const date = node.querySelector('.badge.date');
    date.textContent = b.created;

    // mid background hint per type
    node.querySelector('.card-mid').style.background = TYPE_INFO[b.type].color;

    // footer
    node.querySelector('.pill.tasks').textContent = `${b.tasks ?? 0} tasks`;
    node.querySelector('.title').textContent = b.name;

    // menu
    const menuBtn = node.querySelector('.more');
    const dd = node.querySelector('.dropdown');
    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      dd.style.display = dd.style.display === 'block' ? 'none' : 'block';
      document.addEventListener('click', () => dd.style.display = 'none', { once:true });
    });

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

    // no link overlay on purpose (cards are not clickable yet)
    return node;
  }

  // ---- Modal helpers ----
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
    document.body.style.overflow = 'hidden'; // prevent page scroll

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

  // ---- Events ----
  newBtn?.addEventListener('click', () => openModal('create'));
  closeX.addEventListener('click', closeModal);
  cancel.addEventListener('click', closeModal);
  back.addEventListener('click', closeModal);

  save.addEventListener('click', () => {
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
  });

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
