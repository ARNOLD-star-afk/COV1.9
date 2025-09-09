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
    const root = { id: uid(), title: '', desc: '', due: '', done: false, collapsed: false, children: [], tx: 0, ty: 0 };
    store.forest.push(root);
    save();
    render();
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
      d3.tree().nodeSize([NODE.h + NODE.vgap, NODE.w + NODE.hgap])(h);
      
      h.descendants().forEach(d => {
        d._lx = Math.max(NODE.pad, d.y);
        d._ly = d.x + stage.clientHeight / 2;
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

    rootSel.merge(rootEnter).each(function(h) {
      const nodeLayer = d3.select(this).select('g.nodes');
      const nodes = h.descendants();

      const nodeSel = nodeLayer.selectAll('g.node').data(nodes, d => d.data.id);
      const enterN = nodeSel.enter().append('g').attr('class', 'node');

      enterN.append('rect').attr('class', 'card')
        .attr('width', NODE.w).attr('height', NODE.h).attr('rx', 18);

      enterN.append('circle').attr('class', 'tick-circle')
        .attr('cx', NODE.pad + 12).attr('cy', NODE.h / 2).attr('r', 8)
        .style('cursor', 'pointer')
        .on('click', (e, d) => { e.stopPropagation(); toggleDone(d.data.id); });

      enterN.append('text').attr('class', 'tick')
        .attr('x', NODE.pad + 12).attr('y', NODE.h / 2 + 4)
        .attr('text-anchor', 'middle')
        .text(d => d.data.done ? '✓' : '');

      enterN.append('text').attr('class', 'title')
        .attr('x', NODE.pad + 40).attr('y', NODE.h / 2)
        .text(d => d.data.title || 'Untitled');

      nodeSel.merge(enterN)
        .attr('transform', d => `translate(${d._lx},${d._ly})`)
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

  render();
});