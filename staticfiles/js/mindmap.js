/* global d3 */
document.addEventListener('DOMContentLoaded', () => {
  const BOOT  = window.MINDMAP_BOOT || {};
  const svg   = d3.select('#svg');
  const stage = document.getElementById('stage');

  // размеры карточки
  const NODE_W = 360, NODE_H = 140;

  // корневые группы
  const worldG = svg.append('g');
  const linksG = worldG.append('g').attr('class', 'links');
  const nodesG = worldG.append('g').attr('class', 'nodes');

  // zoom/pan
  const zoom = d3.zoom().scaleExtent([0.4, 3]).on('zoom', ev => worldG.attr('transform', ev.transform));
  svg.call(zoom).on('dblclick.zoom', null);

  // UI
  const addRootBtn = document.getElementById('addRootBtn');
  const emptyCreate= document.getElementById('emptyCreate');
  const emptyState = document.getElementById('emptyState');
  const searchEl   = document.getElementById('search');

  // ===== Editor
  const editor = document.getElementById('editor');
  editor.innerHTML = `
    <label for="editorInput">Title</label>
    <input id="editorInput" placeholder="e.g., Brainstorm landing">
    <label for="editorDesc">Description</label>
    <textarea id="editorDesc" placeholder="Optional details…"></textarea>
    <label for="editorDue">Deadline</label>
    <div style="display:flex;gap:8px;align-items:center">
      <input id="editorDue" placeholder="yyyy-mm-dd" readonly>
      <button id="openCal" class="btn small">📅</button>
      <button id="clearDue" class="btn ghost small">Clear</button>
    </div>
    <label for="editorStatus">Status</label>
    <select id="editorStatus">
      <option value="progress">In progress</option>
      <option value="done">Done</option>
      <option value="outdated">Outdated</option>
    </select>
    <div class="editor-actions">
      <button id="editorSave" class="btn primary">Save</button>
      <button id="editorCancel" class="btn ghost">Cancel</button>
    </div>`;
  const editorTitle  = editor.querySelector('#editorInput');
  const editorDesc   = editor.querySelector('#editorDesc');
  const editorDue    = editor.querySelector('#editorDue');
  const editorStatus = editor.querySelector('#editorStatus');
  editor.querySelector('#openCal').addEventListener('click',()=>openPicker({ initial: editorDue.value || todayISO(), onSelect: iso => editorDue.value=iso }));
  editor.querySelector('#clearDue').addEventListener('click',()=> editorDue.value='');
  let editingId=null, cancelRemovesId=null;

  function openEditor(id,node){
    editingId=id;
    cancelRemovesId = (node && !node.title && !node.desc && !node.children?.length) ? id : null;
    editor.hidden=false;
    editorTitle.value = node?.title  || '';
    editorDesc.value  = node?.desc   || '';
    editorDue.value   = node?.due    || '';
    editorStatus.value= node?.status || 'progress';
    setTimeout(()=>editorTitle.focus(),0);
  }
  function closeEditor(){ editor.hidden=true; editingId=null; cancelRemovesId=null; }

  editor.querySelector('#editorSave').onclick = ()=>{
    if(!editingId) return;
    rename(editingId, editorTitle.value, editorDesc.value, editorDue.value, editorStatus.value);
    closeEditor();
  };
  editor.querySelector('#editorCancel').onclick= ()=>{ if(cancelRemovesId) removeNode(cancelRemovesId); closeEditor(); };
  editor.addEventListener('keydown',e=>{ if(e.key==='Escape') editor.querySelector('#editorCancel').click(); if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)) editor.querySelector('#editorSave').click(); });

  // ===== Календарь
  const modal   = document.getElementById('dateModal');
  const calGrid = document.getElementById('calGrid');
  const calTitle= document.getElementById('calTitle');
  const prevM   = document.getElementById('prevM');
  const nextM   = document.getElementById('nextM');
  const okBtn   = document.getElementById('okBtn');
  const cancelBtn = document.getElementById('cancelBtn');
  let selISO=null, viewY=0, viewM=0, pickCb=null;
  const wd=['Mo','Tu','We','Th','Fr','Sa','Su'];
  function todayISO(){ const d=new Date(); d.setHours(0,0,0,0); return d.toISOString().slice(0,10); }
  function drawCal(){
    calGrid.innerHTML=''; wd.forEach(w=>{ const d=document.createElement('div'); d.className='cal-wd'; d.textContent=w; calGrid.appendChild(d); });
    const first=new Date(viewY,viewM,1), start=(first.getDay()+6)%7, days=new Date(viewY,viewM+1,0).getDate();
    calTitle.textContent=first.toLocaleString('en-GB',{month:'long',year:'numeric'});
    for(let i=0;i<start;i++){ const f=document.createElement('div'); f.className='cal-day out'; calGrid.appendChild(f); }
    for(let d=1; d<=days; d++){ const iso=new Date(viewY,viewM,d).toISOString().slice(0,10); const el=document.createElement('div'); el.className='cal-day'; el.textContent=d; if(iso===selISO) el.classList.add('sel'); el.onclick=()=>{ selISO=iso; drawCal(); }; calGrid.appendChild(el); }
  }
  function openPicker({initial,onSelect}){ selISO=initial; const dt=new Date(initial||todayISO()); viewY=dt.getFullYear(); viewM=dt.getMonth(); pickCb=onSelect; drawCal(); modal.style.display='flex'; modal.setAttribute('aria-hidden','false'); }
  function closePicker(){ modal.style.display='none'; modal.setAttribute('aria-hidden','true'); }
  prevM.onclick=()=>{ viewM--; if(viewM<0){viewM=11; viewY--; } drawCal(); };
  nextM.onclick=()=>{ viewM++; if(viewM>11){viewM=0; viewY++; } drawCal(); };
  okBtn.onclick =()=>{ if(pickCb) pickCb(selISO||todayISO()); closePicker(); };
  cancelBtn.onclick=closePicker;
  modal.addEventListener('click',e=>{ if(e.target===modal) closePicker(); });

  // ===== Storage
  const BOARD_ID = BOOT.boardId || 'default';
  const KEY = `todo.mindmap.v4::${BOARD_ID}`;

  function load(){
    try{
      const raw = localStorage.getItem(KEY);
      if(!raw) return {nodes:[], links:[]};
      const o = JSON.parse(raw);
      o.nodes.forEach(n=>{ n.children = []; });
      const map = new Map(o.nodes.map(n=>[String(n.id), n]));
      o.links.forEach(l => {
        const p = map.get(String(l.source));
        const c = map.get(String(l.target));
        if(p && c){ c.parent = p.id; p.children.push(c); }
      });
      return o;
    }catch{ return {nodes:[], links:[]}; }
  }
  function save(){
    const nodes = data.nodes.map(n => ({
      id:n.id, title:n.title||'', desc:n.desc||'', due:n.due||'',
      status:n.status||'progress',
      fx:n.fx??n.x??0, fy:n.fy??n.y??0
    }));
    const links = data.links.map(l => ({ source: idOf(l.source), target: idOf(l.target) }));
    localStorage.setItem(KEY, JSON.stringify({nodes,links}));
    updateStats();
  }
  function idOf(x){ return (typeof x==='object') ? x.id : x; }

  // ===== Model
  let data = load();
  const uid = () => (Date.now().toString(36)+Math.random().toString(36).slice(2,7));
  function getNode(id){ return data.nodes.find(n=>String(n.id)===String(id)); }

  function addRoot(){
    const n = { id: uid(), title:'', desc:'', due:'', status:'progress', fx: 0, fy: 0, children:[] };
    data.nodes.push(n); save(); build(); openEditor(n.id, n);
  }
  function addChild(id){
    const p = getNode(id); if(!p) return;
    const n = { id: uid(), title:'', desc:'', due:'', status:'progress', fx:(p.fx||p.x||0)+200, fy:(p.fy||p.y||0)+60, children:[], parent:id };
    data.nodes.push(n);
    data.links.push({ source:id, target:n.id });
    save(); build(); openEditor(n.id, n);
  }

  function removeNode(id){
    const toDel = new Set();
    (function rec(cur){
      toDel.add(String(cur));
      // удалить всех потомков
      data.links.filter(l=>String(idOf(l.source))===String(cur))
        .forEach(l=>rec(l.target));
    })(id);
    data.nodes = data.nodes.filter(n=>!toDel.has(String(n.id)));
    data.links = data.links.filter(l=>!toDel.has(String(idOf(l.source))) && !toDel.has(String(idOf(l.target))));
    save();
    build();                // пересобрать и очистить рёбра
    emptyState.classList.toggle('hidden', data.nodes.length>0);
  }

  function rename(id, title, desc, due, status){
    const n = getNode(id); if(!n) return;
    n.title = String(title??'').trim() || 'Untitled';
    n.desc  = String(desc??'').trim();
    n.due   = String(due??'').trim();
    n.status= status || 'progress';
    save(); renderStatic();
  }

  // ===== Visuals
  let sim, nodeSel, linkSel, linkShadowSel, labelTitleSel, labelDescSel, rectSel;

  function statusPaint(d){
    switch(d.status){
      case 'done':     return { stroke:'#15803d', fill:'#ecfdf5' }; // зелёный бордер, светло-зеленая заливка
      case 'outdated': return { stroke:'#0b0b0b', fill:'#f3f4f6' }; // чёрный бордер, светло-сер.
      default:         return { stroke:'#b91c1c', fill:'#fff1f2' }; // красный бордер, розоватая заливка (in progress)
    }
  }

  build();

  function build(){
    sim?.stop();
    sim = d3.forceSimulation(data.nodes)
      .force('charge', d3.forceManyBody().strength(-280))
      .force('link', d3.forceLink(data.links).id(d=>d.id).distance(220).strength(0.9))
      .force('center', d3.forceCenter(stage.clientWidth/2, stage.clientHeight/2))
      .force('collide', d3.forceCollide().radius(() => 110).strength(0.95))
      .on('tick', ticked);

    // links
    linkShadowSel = linksG.selectAll('path.shadow')
      .data(data.links, d=>d.id || (d.id=`L${idOf(d.source)}-${idOf(d.target)}`));
    linkShadowSel.exit().remove();
    linkShadowSel = linkShadowSel.enter().append('path').attr('class','link shadow').merge(linkShadowSel);

    linkSel = linksG.selectAll('path.link').data(data.links, d=>d.id);
    linkSel.exit().remove();
    linkSel = linkSel.enter().append('path').attr('class','link').merge(linkSel);

    // nodes
    nodeSel = nodesG.selectAll('g.node').data(data.nodes, d=>d.id);
    nodeSel.exit().remove();

    const enter = nodeSel.enter().append('g').attr('class','node')
      .call(d3.drag().on('start', dragStart).on('drag', dragged).on('end', dragEnd));

    // card
    rectSel = enter.append('rect').attr('class','card')
      .attr('x', -NODE_W/2).attr('y', -NODE_H/2).attr('width', NODE_W).attr('height', NODE_H).attr('rx', 16).attr('ry', 16);

    // texts
    enter.append('text').attr('class','title').attr('text-anchor','left').attr('x', -NODE_W/2 + 24).attr('y', -8)
      .text(d => d.title || 'Untitled')
      .on('dblclick', (e,d)=>{ openEditor(d.id, d); e.stopPropagation(); });
    enter.append('text').attr('class','desc').attr('text-anchor','left').attr('x', -NODE_W/2 + 24).attr('y', 18)
      .text(d => short(d.desc, 60));

    // deadline (inside top-right)
    enter.append('foreignObject').attr('class','fo-pill')
      .attr('x',  NODE_W/2 - 160)
      .attr('y', -NODE_H/2 + 10)
      .attr('width', 160)
      .attr('height', 32)
      .html(d => `<div xmlns="http://www.w3.org/1999/xhtml" class="pill">${d.due?`no later than ${d.due}`:'no deadline'}</div>`);

    // actions (inside bottom-right) — using data-action
    enter.append('foreignObject').attr('class','fo-actions')
      .attr('x',  NODE_W/2 - 116)
      .attr('y',  NODE_H/2 - 38)
      .attr('width', 112)
      .attr('height', 32)
      .html(() => `
        <div xmlns="http://www.w3.org/1999/xhtml" class="actions-chips">
          <button class="chip-mini" data-action="add" title="Add child">＋</button>
          <button class="chip-mini" data-action="edit" title="Edit">✎</button>
          <button class="chip-mini danger" data-action="del" title="Delete">🗑</button>
        </div>
      `)
      .on('click', (e,d) => {
        const btn = e.target.closest('.chip-mini');
        if(!btn) return;
        const a = btn.dataset.action;
        if(a==='add') addChild(d.id);
        else if(a==='edit') openEditor(d.id, d);
        else if(a==='del') removeNode(d.id);
        e.stopPropagation();
      });

    nodeSel = enter.merge(nodeSel);
    rectSel = nodeSel.select('rect.card');
    labelTitleSel = nodeSel.select('text.title');
    labelDescSel  = nodeSel.select('text.desc');

    // восстановление фиксированных координат
    data.nodes.forEach(n => {
      if(typeof n.fx === 'number' && typeof n.fy === 'number'){ n.x = n.fx; n.y = n.fy; }
    });

    emptyState.classList.toggle('hidden', data.nodes.length>0);
    updateStats();
    renderStatic();
  }

  function short(s,n){ s=String(s||''); return (s.length>n ? s.slice(0,n-1)+'…' : s); }

  function ticked(){
    const curve = (s, t) => {
      const dx = t.x - s.x, dy = t.y - s.y;
      const mx = (s.x + t.x)/2, my = (s.y + t.y)/2;
      const norm = Math.hypot(dx, dy) || 1;
      const off = Math.min(90, norm/3);
      const cx = mx + (-dy / norm) * off;
      const cy = my + ( dx / norm) * off;
      return `M${s.x},${s.y} Q${cx},${cy} ${t.x},${t.y}`;
    };
    linkShadowSel.attr('d', d => curve(d.source, d.target));
    linkSel.attr('d', d => curve(d.source, d.target));
    nodeSel.attr('transform', d => `translate(${d.x},${d.y})`);
  }

  // обновление визуала после редактирования
  function renderStatic(){
    labelTitleSel.text(d => d.title || 'Untitled');
    labelDescSel.text(d => short(d.desc, 60));
    nodeSel.selectAll('.fo-pill').html(d =>
      `<div xmlns="http://www.w3.org/1999/xhtml" class="pill">${d.due?`no later than ${d.due}`:'no deadline'}</div>`
    );
    rectSel
      .attr('stroke', d => statusPaint(d).stroke)
      .attr('fill',   d => statusPaint(d).fill);
    save();
  }

  // drag
  function dragStart(event, d){
    d3.select(this).classed('dragging', true);
    if(!event.active) sim.alphaTarget(0.25).restart();
    d.fx = d.x; d.fy = d.y;
  }
  function dragged(event, d){ d.fx = event.x; d.fy = event.y; }
  function dragEnd(event, d){
    d3.select(this).classed('dragging', false);
    if(!event.active) sim.alphaTarget(0);
    savePos(d.id, d.fx, d.fy);
    save();
  }

  // поиск
  if(searchEl){
    searchEl.addEventListener('input', ()=>{
      const q = searchEl.value.trim().toLowerCase();
      nodeSel.classed('dim', d => q && !(d.title||'').toLowerCase().includes(q) && !(d.desc||'').toLowerCase().includes(q));
    });
    searchEl.addEventListener('keydown', e=>{ if(e.key==='Escape'){ searchEl.value=''; searchEl.dispatchEvent(new Event('input')); } });
  }

  // статистика
  function updateStats(){
    const el = document.getElementById('stats'); if(!el) return;
    el.textContent = `${data.nodes.length} topics`;
  }

  // кнопки
  addRootBtn?.addEventListener('click', addRoot);
  emptyCreate?.addEventListener('click', addRoot);

  // сохранение позиций (опционально API)
  let saveDebounce = null;
  function savePos(id, x, y){
    clearTimeout(saveDebounce);
    saveDebounce = setTimeout(async ()=>{
      try{
        const res = await fetch(BOOT.apiSavePosUrl, {
          method:'POST',
          headers:{'Content-Type':'application/json','X-Requested-With':'XMLHttpRequest'},
          body: JSON.stringify({ id, x, y })
        });
        if(!res.ok) throw 0;
      }catch(_){ /* offline ok */ }
    }, 150);
  }

  // resize
  let resizeT=null;
  window.addEventListener('resize', ()=>{ clearTimeout(resizeT); resizeT=setTimeout(()=>sim?.alpha(0.15).restart(), 80); });
});
