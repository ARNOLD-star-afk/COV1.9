document.addEventListener('DOMContentLoaded', () => {
  const svg = d3.select('#svg');
  const stage = document.getElementById('stage');
  const worldG = svg.append('g');
  const rootsG = worldG.append('g');

  const NODE = { w: 300, h: 100, vgap: 80, hgap: 200, pad: 16 };
  const DUR = 260;

  const url = new URL(window.location.href);
  const BOARD_ID = url.searchParams.get('board') || 'default';
  const PRIMARY_KEY = `todo.tidyTree.v18::${BOARD_ID}`;

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
  const short = (s, n) => s && s.length > n ? s.slice(0, n-1) + '…' : s || '';

  function initNode(n, isRoot = false) {
    n.id = n.id || uid();
    n.title = n.title || '';
    n.desc = n.desc || '';
    n.due = n.due || '';
    n.done = !!n.done;
    n.collapsed = !!n.collapsed;
    n.children = Array.isArray(n.children) ? n.children : [];
    if (isRoot) { n.tx = n.tx || 0; n.ty = n.ty || 0; }
    n._match = true;
    n.children.forEach(c => initNode(c, false));
  }

  function load() {
    try {
      const raw = localStorage.getItem(PRIMARY_KEY);
      if (raw) {
        const o = JSON.parse(raw);
        if (o && Array.isArray(o.forest)) {
          o.forest.forEach(r => initNode(r, true));
          return o;
        }
      }
    } catch (e) { console.warn('Load error:', e); }
    return { forest: [], layout: 'tree' };
  }

  let store = load();
  function save() { localStorage.setItem(PRIMARY_KEY, JSON.stringify(store)); }

  const zoom = d3.zoom().scaleExtent([0.6, 2.6]).on('zoom', ev => worldG.attr('transform', ev.transform));
  svg.call(zoom);

  function findWithParent(id) {
    for (const r of store.forest) {
      const f = dfs(r, null, id);
      if (f) return f;
    }
    return null;
  }

  function dfs(node, parent, id) {
    if (node.id === id) return { node, parent };
    for (const c of node.children || []) {
      const r = dfs(c, node, id);
      if (r) return r;
    }
    return null;
  }

  function createTree() {
    const root = { id: uid(), title: 'New Task', desc: '', due: '', done: false, collapsed: false, children: [], tx: 0, ty: 0 };
    store.forest.push(root);
    save();
    render();
    openEditor(root.id);
  }

  function addChild(parentId) {
    const f = findWithParent(parentId);
    if (f) {
      const child = { id: uid(), title: 'New Task', desc: '', due: '', done: false, collapsed: false, children: [] };
      f.node.children.push(child);
      save();
      render();
      openEditor(child.id);
    }
  }

  function deleteNode(id) {
    for (let i = 0; i < store.forest.length; i++) {
      if (store.forest[i].id === id) {
        store.forest.splice(i, 1);
        save();
        render();
        return;
      }
    }
    const f = findWithParent(id);
    if (f && f.parent) {
      const idx = f.parent.children.indexOf(f.node);
      if (idx > -1) {
        f.parent.children.splice(idx, 1);
        save();
        render();
      }
    }
  }

  function openEditor(id) {
    const f = findWithParent(id);
    if (!f) return;
    
    const editor = document.getElementById('editor');
    editor.innerHTML = `
      <div class="editor-panel">
        <h3>Edit Task</h3>
        <input id="editTitle" placeholder="Task title" value="${f.node.title}">
        <textarea id="editDesc" placeholder="Description">${f.node.desc}</textarea>
        <div class="fake-date" id="editDue" data-value="${f.node.due}">
          <span id="dueDateLabel">${f.node.due || 'Pick deadline…'}</span><span class="muted">▾</span>
        </div>
        <div class="editor-actions">
          <button id="saveTask" class="btn primary">Save</button>
          <button id="cancelEdit" class="btn ghost">Cancel</button>
        </div>
      </div>
    `;
    
    editor.hidden = false;
    
    document.getElementById('editDue').onclick = () => openDateModal(id);
    
    document.getElementById('saveTask').onclick = () => {
      f.node.title = document.getElementById('editTitle').value || 'Untitled';
      f.node.desc = document.getElementById('editDesc').value;
      f.node.due = document.getElementById('editDue').dataset.value;
      save();
      render();
      editor.hidden = true;
    };
    
    document.getElementById('cancelEdit').onclick = () => {
      editor.hidden = true;
    };
  }

  function toggleDone(id) {
    const f = findWithParent(id);
    if (f) {
      f.node.done = !f.node.done;
      save();
      render();
    }
  }

  function computeLayout() {
    return store.forest.map(root => {
      const h = d3.hierarchy(root, d => d.collapsed ? [] : d.children);
      
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      
      if (store.layout === 'cluster') {
        d3.cluster().nodeSize([NODE.h + 40, NODE.w + 50])(h);
      } else if (store.layout === 'rtree') {
        d3.tree().size([2 * Math.PI, Math.min(width, height) / 2 - 100]).separation((a, b) => (a.parent == b.parent ? 3 : 5) / a.depth)(h);
      } else if (store.layout === 'rcluster') {
        d3.cluster().size([2 * Math.PI, Math.min(width, height) / 2 - 100]).separation((a, b) => (a.parent == b.parent ? 3 : 5) / a.depth)(h);
      } else {
        d3.tree().nodeSize([NODE.h + 40, NODE.w + 50])(h);
      }
      
      h.descendants().forEach(d => {
        if (store.layout === 'rtree' || store.layout === 'rcluster') {
          d._lx = width / 2 + (d.y + 50) * Math.cos(d.x - Math.PI / 2);
          d._ly = height / 2 + (d.y + 50) * Math.sin(d.x - Math.PI / 2);
        } else {
          d._lx = d.y + 50;
          d._ly = d.x + 50;
        }
      });
      
      return h;
    });
  }

  function render() {
    const roots = computeLayout();
    const rootSel = rootsG.selectAll('g.rootG').data(roots, h => h.data.id);

    const rootEnter = rootSel.enter().append('g').attr('class', 'rootG')
      .attr('transform', h => `translate(${h.data.tx || 0},${h.data.ty || 0})`);

    rootEnter.append('g').attr('class', 'nodes');
    rootSel.exit().remove();

    rootSel.merge(rootEnter)
      .attr('transform', h => `translate(${h.data.tx || 0},${h.data.ty || 0})`)
      .each(function(h) {
      const nodeLayer = d3.select(this).select('g.nodes');
      const nodes = h.descendants();
      
      // Draw links
      const linkSel = nodeLayer.selectAll('path.link').data(h.links(), d => d.target.data.id);
      linkSel.enter().append('path').attr('class', 'link')
        .merge(linkSel)
        .attr('d', d => {
          if (store.layout === 'rtree' || store.layout === 'rcluster') {
            return d3.linkRadial()
              .angle(d => d.x)
              .radius(d => d.y)(d);
          } else {
            return d3.linkHorizontal()
              .x(d => d.y)
              .y(d => d.x)(d);
          }
        })
        .attr('transform', store.layout === 'rtree' || store.layout === 'rcluster' ? 
          `translate(${stage.clientWidth/2},${stage.clientHeight/2})` : 
          'translate(100,50)');
      linkSel.exit().remove();

      const nodeSel = nodeLayer.selectAll('g.node').data(nodes, d => d.data.id);
      const enterN = nodeSel.enter().append('g').attr('class', 'node');

      enterN.append('rect').attr('class', 'card')
        .attr('width', NODE.w).attr('height', NODE.h).attr('rx', 18);

      // Title at top left
      enterN.append('text').attr('class', 'title')
        .attr('x', NODE.pad).attr('y', NODE.pad + 16)
        .text(d => d.data.title || 'Untitled')
        .style('cursor', 'pointer')
        .on('click', (e, d) => { e.stopPropagation(); openEditor(d.data.id); });

      // Description below title
      enterN.append('text').attr('class', 'desc')
        .attr('x', NODE.pad).attr('y', NODE.pad + 36)
        .text(d => d.data.desc ? d.data.desc.substring(0, 30) + '...' : '');

      // Due date below description
      enterN.append('text').attr('class', 'due')
        .attr('x', NODE.pad).attr('y', NODE.pad + 54)
        .text(d => d.data.due || '');

      // Top action buttons (add, edit, delete)
      const topActionsG = enterN.append('g').attr('class', 'top-actions')
        .attr('transform', `translate(${NODE.w - 100}, 10)`);

      topActionsG.append('circle').attr('class', 'btn-add')
        .attr('cx', 15).attr('cy', 15).attr('r', 10)
        .style('cursor', 'pointer')
        .on('click', (e, d) => { e.stopPropagation(); addChild(d.data.id); });
      
      topActionsG.append('text').attr('class', 'btn-add-icon')
        .attr('x', 15).attr('y', 19).attr('text-anchor', 'middle')
        .text('+').style('pointer-events', 'none');

      topActionsG.append('circle').attr('class', 'btn-edit')
        .attr('cx', 40).attr('cy', 15).attr('r', 10)
        .style('cursor', 'pointer')
        .on('click', (e, d) => { e.stopPropagation(); openEditor(d.data.id); });
      
      topActionsG.append('text').attr('class', 'btn-edit-icon')
        .attr('x', 40).attr('y', 19).attr('text-anchor', 'middle')
        .text('✎').style('pointer-events', 'none');

      topActionsG.append('circle').attr('class', 'btn-delete')
        .attr('cx', 65).attr('cy', 15).attr('r', 10)
        .style('cursor', 'pointer')
        .on('click', (e, d) => { e.stopPropagation(); deleteNode(d.data.id); });
      
      topActionsG.append('text').attr('class', 'btn-delete-icon')
        .attr('x', 65).attr('y', 19).attr('text-anchor', 'middle')
        .text('🗑').style('pointer-events', 'none');

      // Bottom action buttons (check, X)
      const bottomActionsG = enterN.append('g').attr('class', 'bottom-actions')
        .attr('transform', `translate(${NODE.w - 70}, ${NODE.h - 25})`);

      bottomActionsG.append('circle').attr('class', 'btn-check')
        .attr('cx', 15).attr('cy', 15).attr('r', 12)
        .style('cursor', 'pointer')
        .on('click', (e, d) => { e.stopPropagation(); toggleDone(d.data.id); });
      
      bottomActionsG.append('text').attr('class', 'btn-check-icon')
        .attr('x', 15).attr('y', 19).attr('text-anchor', 'middle')
        .text(d => d.data.done ? '✓' : '✓').style('pointer-events', 'none');

      bottomActionsG.append('circle').attr('class', 'btn-close')
        .attr('cx', 40).attr('cy', 15).attr('r', 12)
        .style('cursor', 'pointer')
        .on('click', (e, d) => { e.stopPropagation(); deleteNode(d.data.id); });
      
      bottomActionsG.append('text').attr('class', 'btn-close-icon')
        .attr('x', 40).attr('y', 19).attr('text-anchor', 'middle')
        .text('✕').style('pointer-events', 'none');

      nodeSel.merge(enterN)
        .transition().duration(750)
        .attr('transform', d => `translate(${d._lx - NODE.w/2},${d._ly - NODE.h/2})`)
        .attr('class', d => `node ${d.data.done ? 'done' : ''}`);

      nodeSel.exit().remove();
    });
  }

  document.getElementById('createTree')?.addEventListener('click', createTree);
  document.getElementById('emptyCreate')?.addEventListener('click', createTree);

  if (svg) {
    const defs = svg.append('defs');
    const grad = defs.append('linearGradient').attr('id', 'cardFill');
    grad.append('stop').attr('offset', '0%').attr('stop-color', '#f9f7ff');
    grad.append('stop').attr('offset', '100%').attr('stop-color', '#f3efff');
  }

  function openDateModal(taskId) {
    const modal = document.getElementById('dateModal');
    modal.style.display = 'flex';
    
    const today = new Date();
    let currentMonth = today.getMonth();
    let currentYear = today.getFullYear();
    
    function renderCalendar() {
      const title = document.getElementById('calTitle');
      const grid = document.getElementById('calGrid');
      
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
      
      title.textContent = `${monthNames[currentMonth]} ${currentYear}`;
      
      const firstDay = new Date(currentYear, currentMonth, 1).getDay();
      const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      
      grid.innerHTML = '';
      
      ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].forEach(day => {
        const wd = document.createElement('div');
        wd.className = 'cal-wd';
        wd.textContent = day;
        grid.appendChild(wd);
      });
      
      for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement('div');
        empty.className = 'cal-day out';
        grid.appendChild(empty);
      }
      
      for (let day = 1; day <= daysInMonth; day++) {
        const dayEl = document.createElement('div');
        dayEl.className = 'cal-day';
        dayEl.textContent = day;
        dayEl.onclick = () => selectDate(currentYear, currentMonth, day);
        grid.appendChild(dayEl);
      }
    }
    
    function selectDate(year, month, day) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dueDateEl = document.getElementById('editDue');
      const labelEl = document.getElementById('dueDateLabel');
      
      dueDateEl.dataset.value = dateStr;
      labelEl.textContent = dateStr;
      
      modal.style.display = 'none';
    }
    
    document.getElementById('prevM').onclick = () => {
      currentMonth--;
      if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
      }
      renderCalendar();
    };
    
    document.getElementById('nextM').onclick = () => {
      currentMonth++;
      if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
      }
      renderCalendar();
    };
    
    document.getElementById('cancelBtn').onclick = () => {
      modal.style.display = 'none';
    };
    
    document.getElementById('okBtn').onclick = () => {
      modal.style.display = 'none';
    };
    
    renderCalendar();
  }

  // Layout form handler
  document.getElementById('layoutForm').addEventListener('change', (e) => {
    if (e.target.name === 'layout') {
      store.layout = e.target.value;
      save();
      render();
    }
  });

  render();
});