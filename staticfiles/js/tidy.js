document.addEventListener('DOMContentLoaded', () => {
  const svg   = d3.select('#svg');
  const stage = document.getElementById('stage');

  // Scene container for all tree elements
  const worldG = svg.append('g');
  const rootsG = worldG.append('g');

  const btnCreate   = document.getElementById('createTree');
  const emptyCreate = document.getElementById('emptyCreate');
  const searchEl    = document.getElementById('search');
  const layoutForm  = document.getElementById('layoutForm');

  // Calendar / Editor
  const modal   = document.getElementById('dateModal');
  const calGrid = document.getElementById('calGrid');
  const calTitle= document.getElementById('calTitle');
  const prevM   = document.getElementById('prevM');
  const nextM   = document.getElementById('nextM');
  const okBtn   = document.getElementById('okBtn');
  const cancelBtn = document.getElementById('cancelBtn');

  // ==== improved spacing for better readability
  const NODE = { w: 300, h: 100, vgap: 80, hgap: 200, pad: 16 };
  const DUR  = 260;

  // ===== storage
  const url = new URL(window.location.href);
  const BOARD_ID = url.searchParams.get('board') || 'default';
  const PRIMARY_KEY = `todo.tidyTree.v18::${BOARD_ID}`; // v++
  const ALT_KEYS = [
    `todo.tidyTree.v17::${BOARD_ID}`,
    `todo.tidyTree.v16::${BOARD_ID}`,
    `todo.tidyTree.${BOARD_ID}`
  ];

  // Generate unique ID with better entropy
  const uid = () => {
    if (crypto && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  };
  const short = (s,n) => (s && s.length>n ? s.slice(0,n-1)+'…' : (s||''));
  // Cache today's date to avoid repeated Date object creation
  let cachedToday = null;
  let lastDateCheck = 0;
  const todayISO = () => {
    const now = Date.now();
    if (!cachedToday || now - lastDateCheck > 60000) {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      cachedToday = d.toISOString().slice(0, 10);
      lastDateCheck = now;
    }
    return cachedToday;
  };
  
  function stateOf(n) {
    if (n.done) return 'done';
    if (n.due) {
      const d = new Date(n.due);
      d.setHours(0, 0, 0, 0);
      if (d < new Date(todayISO())) return 'overdue';
    }
    return 'pending';
  }

  function initNode(n,isRoot=false){
    n.id = n.id || uid();
    n.title = n.title || '';
    n.desc  = n.desc || n.description || '';
    n.due   = n.due  || n.deadline || '';
    n.done  = !!n.done;
    n.collapsed = !!n.collapsed;
    n.children = Array.isArray(n.children) ? n.children : [];
    if(isRoot){ n.tx = Number.isFinite(n.tx) ? n.tx : 0; n.ty = Number.isFinite(n.ty) ? n.ty : 0; }
    n._match = true;
    n.children.forEach(c=>initNode(c,false));
  }

  function loadRaw(key){
    try{
      const raw = localStorage.getItem(key); if(!raw) return null;
      const o = JSON.parse(raw); if(!o || !Array.isArray(o.forest)) return null;
      o.layout = o.layout || 'tree';
      o.forest.forEach(r=>initNode(r,true));
      return o;
    }catch{ return null; }
  }
  function loadSeed(){
    try{
      const tag=document.getElementById('seed-data'), raw=tag?.textContent?.trim();
      if(!raw) return null;
      const seed=JSON.parse(raw);
      if(Array.isArray(seed)){ seed.forEach(r=>initNode(r,true)); return {forest:seed, layout:'tree'}; }
      if(seed && Array.isArray(seed.forest)){ seed.forest.forEach(r=>initNode(r,true)); seed.layout=seed.layout||'tree'; return seed; }
      return null;
    }catch{ return null; }
  }
  function load(){
    let o=loadRaw(PRIMARY_KEY); if(o) return o;
    for(const k of ALT_KEYS){ o=loadRaw(k); if(o){ localStorage.setItem(PRIMARY_KEY, JSON.stringify(o)); return o; } }
    o=loadSeed(); if(o){ localStorage.setItem(PRIMARY_KEY, JSON.stringify(o)); return o; }
    return {forest:[], layout:'tree'};
  }
  let store = load();
  function save(){ localStorage.setItem(PRIMARY_KEY, JSON.stringify(store)); updateStats(); }

  // ===== Zoom/панорама
  const zoom = d3.zoom().scaleExtent([0.6,2.6]).on('zoom', ev => worldG.attr('transform', ev.transform));
  svg.call(zoom);

  // Плавное панорамирование по пустому фону (без выделения текста)
  svg.on('mousedown', (ev) => {
    if (ev.target.tagName === 'svg') ev.preventDefault();
  });

  // ===== Editor
  const editor = document.getElementById('editor');
  editor.innerHTML = `
    <label for="editorInput">Title</label>
    <input id="editorInput" placeholder="e.g., Prepare quarterly report">
    <label for="editorDesc">Description</label>
    <textarea id="editorDesc" placeholder="Optional details…"></textarea>
    <label for="editorDue">Deadline</label>
    <div style="display:flex;gap:8px;align-items:center">
      <input id="editorDue" placeholder="yyyy-mm-dd" readonly>
      <button id="openCal" class="btn small">📅</button>
      <button id="clearDue" class="btn ghost small">Clear</button>
    </div>
    <div class="editor-actions">
      <button id="editorSave" class="btn primary">Save</button>
      <button id="editorCancel" class="btn ghost">Cancel</button>
    </div>`;
  const editorTitle = editor.querySelector('#editorInput');
  const editorDesc  = editor.querySelector('#editorDesc');
  const editorDue   = editor.querySelector('#editorDue');
  editor.querySelector('#openCal').addEventListener('click',()=>openPicker({ initial: editorDue.value || todayISO(), onSelect: iso => editorDue.value=iso }));
  editor.querySelector('#clearDue').addEventListener('click',()=> editorDue.value='');
  let editingId=null, cancelRemovesId=null;
  function openEditor(id,node){
    editingId=id;
    cancelRemovesId = (node && !node.title && !node.desc && !node.children?.length) ? id : null;
    editor.hidden=false;
    editorTitle.value=node?.title||'';
    editorDesc.value =node?.desc ||'';
    editorDue.value  =node?.due  ||'';
    setTimeout(()=>editorTitle.focus(),0);
  }
  function closeEditor(){ editor.hidden=true; editingId=null; cancelRemovesId=null; }
  editor.querySelector('#editorSave').onclick = ()=>{ if(!editingId) return; rename(editingId, editorTitle.value, editorDesc.value, editorDue.value); closeEditor(); };
  editor.querySelector('#editorCancel').onclick= ()=>{ if(cancelRemovesId) removeNode(cancelRemovesId); closeEditor(); };
  editor.addEventListener('keydown',e=>{ if(e.key==='Escape') editor.querySelector('#editorCancel').click(); if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)) editor.querySelector('#editorSave').click(); });

  // ===== Calendar
  let selISO=null, viewY=0, viewM=0, pickCb=null;
  const wd=['Mo','Tu','We','Th','Fr','Sa','Su'];
  function drawCal(){
    calGrid.innerHTML='';
    wd.forEach(w=>{ const d=document.createElement('div'); d.className='cal-wd'; d.textContent=w; calGrid.appendChild(d); });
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

  // ===== Data ops
  function dfs(node,parent,id){ if(node.id===id) return {node,parent,root:getRoot(node)}; for(const c of node.children||[]){ const r=dfs(c,node,id); if(r) return r; } return null; }
  function getRoot(n){ let r=n; while(r && !store.forest.includes(r)){ r = findParent(r) || r; if(store.forest.includes(r)) break; } return r; }
  function findParent(target){ for(const root of store.forest){ const p=_fp(root,target); if(p) return p; } return null; }
  function _fp(cur,target){ if(cur.children?.includes(target)) return cur; for(const c of cur.children||[]){ const r=_fp(c,target); if(r) return r; } return null; }
  function findWithParent(id){ for(const r of store.forest){ const f=dfs(r,null,id); if(f) return f; } return null; }
  function walk(fn){ for(const r of store.forest)(function rec(n){ fn(n,r); (n.children||[]).forEach(rec); })(r); }

  // Position new root trees to the right with proper spacing
  function nextRootPosition(){
    if(store.forest.length===0) return {tx:NODE.w, ty:0};
    let maxTx = -Infinity;
    store.forest.forEach(r=>{ 
      const rootTx = (r.tx || 0);
      maxTx = Math.max(maxTx, rootTx); 
    });
    const spacing = Math.min(800, stage.clientWidth * 0.3);
    return {tx: maxTx + NODE.w + spacing, ty: 0};
  }

  function createTree(){
    if(searchEl){ searchEl.value=''; query=''; }
    const pos = nextRootPosition();
    const root = { id:uid(), title:'', desc:'', due:'', done:false, collapsed:false, children:[], tx:pos.tx, ty:pos.ty };
    store.forest.push(root); save(); render();
    openEditor(root.id, root);
  }
  function addChild(id) {
    const f = findWithParent(id);
    if (!f || !f.node) return;
    
    if (!Array.isArray(f.node.children)) {
      f.node.children = [];
    }
    
    const n = {
      id: uid(),
      title: '',
      desc: '',
      due: '',
      done: false,
      collapsed: false,
      children: []
    };
    
    f.node.children.push(n);
    f.node.collapsed = false;
    save();
    render();
    openEditor(n.id, n);
  }
  function removeNode(id) {
    const f = findWithParent(id);
    if (!f || !f.node) return;
    
    if (!f.parent) {
      store.forest = store.forest.filter(r => r.id !== id);
    } else if (Array.isArray(f.parent.children)) {
      f.parent.children = f.parent.children.filter(x => x.id !== id);
    }
    
    save();
    render();
  }
  function toggleDone(id){ const f=findWithParent(id); if(!f) return; f.node.done=!f.node.done; save(); render(); }
  function toggleCollapse(id){ const f=findWithParent(id); if(!f) return; f.node.collapsed=!f.node.collapsed; save(); render(); }
  function rename(id,title,desc,due){ const f=findWithParent(id); if(!f) return; f.node.title=(String(title??'').trim()||'Untitled'); f.node.desc=String(desc??'').trim(); f.node.due=String(due??'').trim(); save(); render(); }

  // ===== Filter
  let query='';
  function applyFilter(){
    const t=(query||'').toLowerCase().trim();
    if(!t){ walk(n=> n._match=true); return; }
    function mark(n){ const self=(n.title||'').toLowerCase().includes(t)||(n.desc||'').toLowerCase().includes(t); let child=false; for(const c of n.children) child=mark(c)||child; n._match=self||child; return n._match; }
    for(const r of store.forest) mark(r);
  }

  // ===== Layout (Tree / Cluster / Radials) — tidy без «сползания вниз»
  function computePerRoot(){
    const layout = store.layout || 'tree';
    const radial = (layout==='rtree'||layout==='rcluster');
    const cx=stage.clientWidth/2, cy=stage.clientHeight/2;

    return store.forest.map(root => {
      const h = d3.hierarchy(root, d => (d.collapsed ? [] : d.children));
      const sep=(a,b)=> (a.parent===b.parent ? 1.8 : 3.2);

      if(radial){
        const radius = Math.min(stage.clientWidth, stage.clientHeight)/2 - 200;
        (layout==='rtree'? d3.tree(): d3.cluster())
          .size([2*Math.PI, radius])
          .separation((a,b) => (a.parent === b.parent ? 2.5 : 4.0))(h);
      } else {
        (layout==='tree'? d3.tree(): d3.cluster())
          .nodeSize([NODE.h+NODE.vgap, NODE.w+NODE.hgap])
          .separation(sep)(h);
        
        // Center root node and fix positioning
        const descendants = h.descendants();
        const root = descendants[0];
        
        // Center the root at origin
        if (root) {
          const rootOffset = root.x;
          descendants.forEach(d => {
            d.x -= rootOffset; // Center tree around root
          });
        }
        
        // Prevent sibling overlap
        const levels = {};
        descendants.forEach(d => {
          if (!levels[d.depth]) levels[d.depth] = [];
          levels[d.depth].push(d);
        });
        
        Object.values(levels).forEach(levelNodes => {
          if (levelNodes.length > 1) {
            levelNodes.sort((a, b) => a.x - b.x);
            const minGap = NODE.h + 40;
            for (let i = 1; i < levelNodes.length; i++) {
              const prev = levelNodes[i - 1];
              const curr = levelNodes[i];
              if (Math.abs(curr.x - prev.x) < minGap) {
                curr.x = prev.x + (curr.x >= prev.x ? minGap : -minGap);
              }
            }
          }
        });
      }

      // Convert to pixel coordinates with proper centering
      h.descendants().forEach(d=>{
        if(radial){ 
          const ang = d.x - Math.PI/2;
          const r = Math.max(80, d.y); // Minimum radius to prevent overlap
          d._lx = cx + Math.cos(ang) * r - NODE.w/2;
          d._ly = cy + Math.sin(ang) * r - NODE.h/2;
        } else { 
          d._lx = Math.max(NODE.pad, d.y);
          d._ly = d.x + cy; // Center vertically in viewport
        }
      });

      // ВАЖНО: никаких ручных push-down/anti-collision — tidy уже развёл уровни.
      return h;
    });
  }

  // ===== Enhanced drag for entire trees with smooth movement
  const dragRoot = d3.drag()
    .on('start', function(event, h){
      event.sourceEvent.stopPropagation();
      const selection = d3.select(this);
      selection.classed('dragging', true).style('cursor', 'grabbing');
      h.data._drag = {
        sx: h.data.tx || 0, 
        sy: h.data.ty || 0,
        startX: event.x,
        startY: event.y
      };
      // Bring to front
      this.parentNode.appendChild(this);
    })
    .on('drag', function(event, h){
      const dx = event.x - h.data._drag.startX;
      const dy = event.y - h.data._drag.startY;
      h.data.tx = h.data._drag.sx + dx;
      h.data.ty = h.data._drag.sy + dy;
      d3.select(this).attr('transform', `translate(${h.data.tx},${h.data.ty})`);
    })
    .on('end', function(event, h){
      h.data._drag = null;
      d3.select(this).classed('dragging', false).style('cursor', 'grab');
      save();
    });

  function updateStats() {
    let total = 0;
    let done = 0;
    
    walk(n => {
      total++;
      if (n.done) done++;
    });
    
    const el = document.getElementById('stats');
    if (el) {
      el.textContent = `${done}/${total} done`;
    }
  }

  function render(){
    applyFilter();

    const roots = computePerRoot().filter(h => h.data._match!==false);
    const rootSel = rootsG.selectAll('g.rootG').data(roots, h=>h.data.id);

    const rootEnter = rootSel.enter().append('g').attr('class','rootG')
      .attr('transform', h => `translate(${h.data.tx||0},${h.data.ty||0})`)
      .call(dragRoot);

    rootEnter.append('g').attr('class','links');
    rootEnter.append('g').attr('class','nodes');

    rootSel.exit().remove();

    rootSel.merge(rootEnter)
      .transition().duration(DUR)
      .attr('transform', h => `translate(${h.data.tx||0},${h.data.ty||0})`);

    rootSel.merge(rootEnter).each(function(h){
      const linkLayer = d3.select(this).select('g.links');
      const nodeLayer = d3.select(this).select('g.nodes');

      const nodes = h.descendants().filter(d=>d.data._match!==false);
      const links = h.links().filter(l=>l.target.data._match!==false);

      function center(d){ return [d._lx + NODE.w/2, d._ly + NODE.h/2]; }
      function elbow(p,c){ const mx=(p[0]+c[0])/2; return `M${p[0]},${p[1]} C${mx},${p[1]} ${mx},${c[1]} ${c[0]},${c[1]}`; }
      const prepared = links.map(l=>({ id:l.target.data.id, d:elbow(center(l.source),center(l.target)), state:stateOf(l.target.data) }));

      const linkSel = linkLayer.selectAll('path.link').data(prepared, d=>d.id);
      linkSel.enter().append('path').attr('class','link').attr('d',d=>d.d)
        .merge(linkSel).transition().duration(DUR).attr('class',d=>`link state-${d.state}`).attr('d',d=>d.d);
      linkSel.exit().remove();

      const nodeSel = nodeLayer.selectAll('g.node').data(nodes, d=>d.data.id);
      const enterN = nodeSel.enter().append('g')
        .attr('class', d => `node state-${stateOf(d.data)} ${d.data.done?'done':''}`);

      enterN.append('rect').attr('class','card')
        .attr('width',NODE.w).attr('height',NODE.h).attr('rx',18).attr('ry',18);

      enterN.append('text').attr('class','caret').attr('x',NODE.pad+20).attr('y',NODE.h/2-12)
        .text(d => d.data.collapsed ? '▸' : (d.children?.length ? '▾' : '·'))
        .style('cursor', 'pointer')
        .on('click',(e,d)=>{ toggleCollapse(d.data.id); e.stopPropagation(); });

      enterN.append('circle').attr('class','tick-circle')
        .attr('cx', NODE.pad+12).attr('cy', NODE.h/2-8).attr('r', 8)
        .style('cursor', 'pointer')
        .on('click',(e,d)=>{ e.stopPropagation(); toggleDone(d.data.id); });
      
      enterN.append('text').attr('class','tick').attr('x',NODE.pad+12).attr('y',NODE.h/2-4)
        .text(d => d.data.done ? '✓' : '')
        .style('cursor', 'pointer')
        .style('text-anchor', 'middle')
        .on('click',(e,d)=>{ e.stopPropagation(); toggleDone(d.data.id); });

      enterN.append('text').attr('class','title').attr('x',NODE.pad+40).attr('y',NODE.h/2-6)
        .text(d => d.data.title || 'Untitled')
        .style('cursor', 'pointer')
        .on('dblclick',(e,d)=>{ openEditor(d.data.id, d.data); e.stopPropagation(); });

      enterN.append('text').attr('class','desc').attr('x',NODE.pad+40).attr('y',NODE.h/2+16)
        .text(d => short(d.data.desc||'', 60));

      enterN.append('foreignObject').attr('x',NODE.w-130).attr('y',12).attr('width',124).attr('height',30)
        .html(d => `<div xmlns="http://www.w3.org/1999/xhtml" class="pill ${stateOf(d.data)}">${d.data.due?`due ${d.data.due}`:'no deadline'}</div>`);

      // Action buttons as SVG elements for better event handling
      const actionsG = enterN.append('g').attr('class', 'actions-group')
        .attr('transform', `translate(${NODE.w-120}, ${NODE.h-30})`);
      
      // Add button
      const addBtn = actionsG.append('g').attr('class', 'action-btn add-btn')
        .attr('transform', 'translate(0, 0)')
        .style('cursor', 'pointer')
        .on('click', (e,d) => { e.stopPropagation(); addChild(d.data.id); });
      addBtn.append('circle').attr('r', 10).attr('class', 'btn-bg');
      addBtn.append('text').attr('text-anchor', 'middle').attr('dy', 4).text('+');
      
      // Edit button
      const editBtn = actionsG.append('g').attr('class', 'action-btn edit-btn')
        .attr('transform', 'translate(25, 0)')
        .style('cursor', 'pointer')
        .on('click', (e,d) => { e.stopPropagation(); openEditor(d.data.id, d.data); });
      editBtn.append('circle').attr('r', 10).attr('class', 'btn-bg');
      editBtn.append('text').attr('text-anchor', 'middle').attr('dy', 4).text('✎');
      
      // Delete button
      const delBtn = actionsG.append('g').attr('class', 'action-btn del-btn')
        .attr('transform', 'translate(50, 0)')
        .style('cursor', 'pointer')
        .on('click', (e,d) => { e.stopPropagation(); removeNode(d.data.id); });
      delBtn.append('circle').attr('r', 10).attr('class', 'btn-bg danger');
      delBtn.append('text').attr('text-anchor', 'middle').attr('dy', 4).text('×');
      


      function translate(d){ return `translate(${d._lx},${d._ly})`; }
      nodeSel.merge(enterN).transition().duration(DUR)
        .attr('class', d => `node state-${stateOf(d.data)} ${d.data.done?'done':''}`)
        .attr('transform', translate);
      // Update existing nodes
      const allNodes = nodeSel.merge(enterN);
      allNodes.select('.tick').text(d => d.data.done ? '✓' : '');
      allNodes.select('.tick-circle').attr('class', d => `tick-circle ${d.data.done ? 'done' : 'pending'}`);
      allNodes.select('.title').text(d => d.data.title || 'Untitled');
      allNodes.select('.desc').text(d => short(d.data.desc||'', 60));
      
      nodeSel.exit().remove();
    });

    document.getElementById('emptyState')?.classList.toggle('is-hidden', store.forest.length>0);
    updateStats();
  }

  // Биндинги
  if(btnCreate) btnCreate.onclick=createTree;
  if(emptyCreate) emptyCreate.onclick=createTree;
  if(searchEl){
    searchEl.addEventListener('input',()=>{ query=searchEl.value; render(); });
    searchEl.addEventListener('keydown',e=>{ if(e.key==='Escape'){ searchEl.value=''; query=''; render(); } });
  }
  if(layoutForm){
    for(const i of layoutForm.querySelectorAll('input[name="layout"]')) i.checked = (i.value === (store.layout||'tree'));
    layoutForm.addEventListener('change',()=>{ 
      const newLayout = String(new FormData(layoutForm).get('layout')||'tree');
      if (newLayout !== store.layout) {
        store.layout = newLayout; 
        save(); 
        // Smooth transition between layouts
        const duration = 800;
        svg.selectAll('.rootG').transition().duration(duration);
        setTimeout(() => render(), 50);
      }
    });
  }

  // defs — мягкая заливка карточек
  const defs = svg.append('defs');
  const grad = defs.append('linearGradient').attr('id','cardFill').attr('x1','0').attr('x2','0').attr('y1','0').attr('y2','1');
  grad.append('stop').attr('offset','0%').attr('stop-color','#f9f7ff');
  grad.append('stop').attr('offset','100%').attr('stop-color','#f3efff');

  // стабильный ререндер на ресайз
  let resizeT=null;
  window.addEventListener('resize', ()=>{ clearTimeout(resizeT); resizeT=setTimeout(()=>render(), 80); });

  render();
  Object.assign(window,{__tidy:{store,render,BOARD_ID,PRIMARY_KEY}});
});
