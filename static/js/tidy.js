/* TidyTree v3 (SVG + D3)
   What's new:
   - Node description field (desc)
   - Action dot below each node opens Add / Edit / Delete menu
   - Thicker links, clearer UI labels
*/

document.addEventListener('DOMContentLoaded', () => {
  // ---------- Constants & state ----------
  const STORE_KEY = 'todo.tidyTree.v3';
  const svg = d3.select('#svg');
  const stage = document.getElementById('stage');
  const g = svg.append('g');
  const linkLayer = g.append('g');
  const nodeLayer = g.append('g');

  // Node layout sizes
  const NODE = { w: 260, h: 64, vgap: 22, hgap: 44, pad: 12 };

  // Data shape: { id, title, desc, done, collapsed, children[] }
  let data = load() || seedFromServer() || seed();
  let query = '';

  // ---------- Persistence ----------
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)); } catch { return null; }
  }
  function save() {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
    updateStats();
  }

  // ---------- Seed ----------
  const uid = () => (Date.now().toString(36) + Math.random().toString(36).slice(2,7));
  function seed() {
    const id = uid();
    return {
      id, title:'Main task', desc:'Double-click to edit. Click the dot below for actions.',
      done:false, collapsed:false,
      children:[
        { id:uid(), title:'Sub task A', desc:'Example note', done:false, collapsed:false, children:[] },
        { id:uid(), title:'Sub task B', desc:'Another note', done:false, collapsed:false, children:[] }
      ]
    };
  }
  function seedFromServer() {
    try {
      const el = document.getElementById('seed-data');
      if (!el || !el.textContent.trim()) return null;
      // Ensure desc for old seeds
      const parsed = JSON.parse(el.textContent);
      ensureDesc(parsed);
      return parsed;
    } catch { return null; }
  }
  function ensureDesc(node) {
    if (node.desc == null) node.desc = '';
    for (const ch of node.children || []) ensureDesc(ch);
  }

  // ---------- Utils ----------
  function findWithParent(node, id, parent=null) {
    if (!node) return null;
    if (node.id === id) return { node, parent };
    for (const ch of node.children || []) {
      const r = findWithParent(ch, id, node);
      if (r) return r;
    }
    return null;
  }
  function walk(node, fn) { fn(node); for (const c of node.children||[]) walk(c, fn); }
  function wrapperRoot() {
    if (Array.isArray(data.__forest)) {
      return { id:'_wrapper_', title:'_wrapper_', desc:'', done:false, collapsed:false, children:data.__forest };
    }
    return data;
  }
  const short = (s, n) => (s && s.length>n ? s.slice(0,n-1)+'…' : (s||''));

  // ---------- Mutations ----------
  function addRoot() {
    const n = { id:uid(), title:'New root task', desc:'', done:false, collapsed:false, children:[] };
    if (!Array.isArray(data.__forest)) data.__forest = [data];
    data.__forest.push(n);
    save(); render(true);
  }
  function addChild(id) {
    const { node } = findWithParent(wrapperRoot(), id);
    node.children.push({ id:uid(), title:'New task', desc:'', done:false, collapsed:false, children:[] });
    node.collapsed = false;
    save(); render(true);
  }
  function removeNode(id) {
    const f = findWithParent(wrapperRoot(), id);
    if (!f) return;
    if (!f.parent) {
      if (Array.isArray(data.__forest)) {
        data.__forest = data.__forest.filter(n => n.id !== id);
        if (data.__forest.length === 1) { data = data.__forest[0]; delete data.__forest; }
      } else {
        data = seed();
      }
    } else {
      f.parent.children = f.parent.children.filter(n => n.id !== id);
    }
    save(); render(true);
  }
  function toggleDone(id) {
    const { node } = findWithParent(wrapperRoot(), id);
    node.done = !node.done;
    save(); render(false);
  }
  function toggleCollapse(id) {
    const { node } = findWithParent(wrapperRoot(), id);
    node.collapsed = !node.collapsed;
    save(); render(true);
  }
  function rename(id, title, desc) {
    const { node } = findWithParent(wrapperRoot(), id);
    if (title != null) node.title = (title.trim() || 'Untitled');
    if (desc != null) node.desc = desc.trim();
    save(); render(false);
  }
  function expandAll(){ walk(wrapperRoot(), n => n.collapsed=false); save(); render(true); }
  function collapseAll(){ walk(wrapperRoot(), n => { if(n.children.length) n.collapsed=true; }); save(); render(true); }
  function clearAll(){ if(!confirm('Clear the whole tree?')) return; data=seed(); save(); render(true); }
  function exportJSON(){
    const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement('a'),{href:url,download:'tidy-tree.json'}).click();
    URL.revokeObjectURL(url);
  }
  function importJSON(file){
    const r = new FileReader();
    r.onload = e => {
      try{
        const obj = JSON.parse(String(e.target.result));
        ensureDesc(obj); data = obj; save(); render(true);
      }catch{ alert('Invalid JSON file'); }
    };
    r.readAsText(file);
  }

  // ---------- Search ----------
  let queryTerm = '';
  function applyFilter(){
    const term = (queryTerm||'').toLowerCase().trim();
    if(!term){ walk(wrapperRoot(), n=> n._match=true); return; }
    function mark(node) {
      const self = (node.title.toLowerCase().includes(term) || (node.desc||'').toLowerCase().includes(term));
      let child=false; for (const c of node.children) child = mark(c)||child;
      node._match = self || child; return node._match;
    }
    mark(wrapperRoot());
  }

  // ---------- Editor popup (title + desc) ----------
  const editor = document.getElementById('editor');
  editor.innerHTML = `
    <input id="editorInput" placeholder="Title">
    <textarea id="editorDesc" placeholder="Description (optional)"></textarea>
    <div class="editor-actions">
      <button id="editorSave" class="btn primary" title="Save (Enter)">Save</button>
      <button id="editorCancel" class="btn ghost">Cancel</button>
    </div>`;
  const editorTitle = editor.querySelector('#editorInput');
  const editorDesc  = editor.querySelector('#editorDesc');
  let editTargetId = null;
  function openEditor(id, initialTitle, initialDesc){
    editTargetId = id; editor.hidden=false;
    editorTitle.value = initialTitle||''; editorDesc.value = initialDesc||'';
    editorTitle.focus(); editorTitle.select();
  }
  function closeEditor(){ editor.hidden=true; editTargetId=null; }
  editor.querySelector('#editorSave').onclick = () => {
    if (editTargetId) rename(editTargetId, editorTitle.value, editorDesc.value);
    closeEditor();
  };
  editor.querySelector('#editorCancel').onclick = closeEditor;
  editor.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeEditor();
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { editor.querySelector('#editorSave').click(); }
  });

  // ---------- Zoom/pan ----------
  const zoom = d3.zoom().scaleExtent([0.4, 2.2]).on('zoom', (ev)=> g.attr('transform', ev.transform));
  svg.call(zoom);
  function centerInitial(){
    const rect = stage.getBoundingClientRect();
    svg.call(zoom.transform, d3.zoomIdentity.translate(rect.width*0.08, 40).scale(0.9));
  }
  centerInitial();

  // Close all menus when clicking empty space
  svg.on('click', (ev)=>{
    const target = ev.target;
    if (!target.closest || !target.closest('.menu') ) {
      walk(wrapperRoot(), n=> n._menuOpen=false);
      render(false);
    }
  });

  // ---------- Stats ----------
  function updateStats(){
    let total=0, done=0;
    walk(wrapperRoot(), n => { if(n.id!=='_wrapper_'){ total++; if(n.done) done++; }});
    document.getElementById('stats').textContent = `${done}/${total} done`;
  }

  // ---------- Render ----------
  function render(recalcLayout){
    applyFilter();

    const root = d3.hierarchy(wrapperRoot(), d => (d.collapsed ? [] : d.children));
    if (recalcLayout) d3.tree().nodeSize([NODE.h + NODE.vgap, NODE.w + NODE.hgap])(root);

    const nodes = root.descendants().filter(d => d.data.id !== '_wrapper_' && d.data._match !== false);
    const links = root.links().filter(l => l.source.data.id !== '_wrapper_' && l.target.data._match !== false);

    const diagonal = d3.linkHorizontal().x(d=>d.y).y(d=>d.x);

    // Links
    const linkSel = linkLayer.selectAll('path.link').data(links, d => d.target.data.id);
    linkSel.enter().append('path')
      .attr('class','link')
      .attr('d', d => diagonal({source:d.source, target:d.source}))
      .merge(linkSel).transition().duration(300).attr('d', diagonal);
    linkSel.exit().transition().duration(250)
      .attr('d', d => diagonal({source:d.source, target:d.source})).remove();

    // Nodes
    const nodeSel = nodeLayer.selectAll('g.node').data(nodes, d => d.data.id);

    const enter = nodeSel.enter().append('g')
      .attr('class', d => `node ${d.data.done?'done':''}`)
      .attr('transform', d => `translate(${d.y},${d.x})`)
      .style('opacity',0);

    // Card
    enter.append('rect').attr('width', NODE.w).attr('height', NODE.h);

    // Caret
    enter.append('text')
      .attr('class','caret').attr('x', NODE.pad).attr('y', NODE.h/2 - 12)
      .text(d => d.data.collapsed ? '▸' : (d.children?.length ? '▾' : '·'))
      .append('title').text('Expand / Collapse');
    enter.select('text.caret').on('click', (e,d)=>{ toggleCollapse(d.data.id); e.stopPropagation(); });

    // Checkbox
    enter.append('circle')
      .attr('class','dot').attr('cx', NODE.pad + 18).attr('cy', NODE.h/2 - 16).attr('r', 8)
      .append('title').text('Mark as done');
    enter.select('circle.dot').on('click', (e,d)=>{ toggleDone(d.data.id); e.stopPropagation(); });

    // Title
    enter.append('text')
      .attr('class','title').attr('x', NODE.pad + 36).attr('y', NODE.h/2 - 12)
      .text(d => d.data.title)
      .append('title').text('Double-click to edit');
    enter.select('text.title').on('dblclick', (e,d)=>{ openEditor(d.data.id, d.data.title, d.data.desc); e.stopPropagation(); });

    // Description (single line, truncated)
    enter.append('text')
      .attr('class','desc').attr('x', NODE.pad + 36).attr('y', NODE.h/2 + 10)
      .text(d => short(d.data.desc, 60));

    // Top-right quick buttons (optional keep)
    enter.append('foreignObject')
      .attr('x', NODE.w - 112).attr('y', 6).attr('width', 104).attr('height', 28)
      .html(() => `
        <div xmlns="http://www.w3.org/1999/xhtml" style="display:flex;gap:6px;justify-content:flex-end">
          <button class="btnpill add" title="Add child">＋</button>
          <button class="btnpill edit" title="Edit">✎</button>
        </div>
      `)
      .on('click', (e,d)=>{
        const t = e.target;
        if (t.classList.contains('add')) addChild(d.data.id);
        if (t.classList.contains('edit')) openEditor(d.data.id, d.data.title, d.data.desc);
        e.stopPropagation();
      });

    // Action dot under the node
    enter.append('circle')
      .attr('class','menu-dot')
      .attr('cx', NODE.w/2).attr('cy', NODE.h + 14).attr('r', 8)
      .on('click', (e,d)=>{
        // toggle the menu for this node, close others
        walk(wrapperRoot(), n => n._menuOpen = (n.id===d.data.id) ? !n._menuOpen : false);
        render(false); e.stopPropagation();
      })
      .append('title').text('Actions');

    // Menu (foreignObject)
    enter.append('foreignObject')
      .attr('class','menu-fo')
      .attr('x', NODE.w/2 - 110)
      .attr('y', NODE.h + 24)
      .attr('width', 220)
      .attr('height', 40)
      .html(() => `
        <div xmlns="http://www.w3.org/1999/xhtml" class="menu">
          <button data-act="add"  title="Add child">Add</button>
          <button data-act="edit" title="Edit title & description">Edit</button>
          <button data-act="del"  class="danger" title="Delete node">Delete</button>
        </div>
      `)
      .on('click', (e,d)=>{
        const act = e.target?.dataset?.act;
        if (!act) return;
        if (act==='add') addChild(d.data.id);
        if (act==='edit') openEditor(d.data.id, d.data.title, d.data.desc);
        if (act==='del') { if (confirm('Delete this task and its subtree?')) removeNode(d.data.id); }
        // close menus after action
        walk(wrapperRoot(), n => n._menuOpen=false);
        render(false);
        e.stopPropagation();
      });

    enter.transition().duration(250).style('opacity',1);

    // Update
    nodeSel.merge(enter)
      .attr('class', d => `node ${d.data.done?'done':''}`)
      .transition().duration(300)
      .attr('transform', d => `translate(${d.y},${d.x})`);

    nodeSel.merge(enter).select('text.caret')
      .text(d => d.data.collapsed ? '▸' : (d.children?.length ? '▾' : '·'));
    nodeSel.merge(enter).select('text.title').text(d=>d.data.title);
    nodeSel.merge(enter).select('text.desc').text(d=>short(d.data.desc, 60));

    // Toggle menu visibility
    nodeSel.merge(enter).selectAll('foreignObject.menu-fo')
      .attr('display', d => d.data._menuOpen ? 'block' : 'none');

    // Exit
    nodeSel.exit().transition().duration(250).style('opacity',0).remove();

    updateStats();
  }

  // ---------- Toolbar events ----------
  document.getElementById('addRoot').addEventListener('click', addRoot);
  document.getElementById('expandAll').addEventListener('click', expandAll);
  document.getElementById('collapseAll').addEventListener('click', collapseAll);
  document.getElementById('clearAll').addEventListener('click', clearAll);
  document.getElementById('exportBtn').addEventListener('click', exportJSON);
  document.getElementById('importInput').addEventListener('change', e=>{
    const f=e.target.files?.[0]; if(f) importJSON(f); e.target.value='';
  });

  const search = document.getElementById('search');
  search.addEventListener('input', ()=>{ queryTerm = search.value; render(true); });
  search.addEventListener('keydown', (e)=>{ if(e.key==='Escape'){ search.value=''; queryTerm=''; render(true);} });

  // First paint
  render(true);
});
