// Advanced interactive demo + Trash: groups by due date, DnD, custom calendar, toasts.
document.addEventListener('DOMContentLoaded',()=>{
  // utils
  const $=(s,r=document)=>r.querySelector(s);
  const $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const uid=()=>Math.floor(Math.random()*1e9);
  const todayISO=()=>new Date().toISOString().slice(0,10);
  const fmtHuman=iso=>new Date(iso).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'});
  const toasts=$('#toasts');
  const toast=(m,t='info')=>{
    if(!toasts) return;
    const d=document.createElement('div');
    d.className='toast '+t; d.textContent=m;
    toasts.appendChild(d);
    setTimeout(()=>d.remove(),3500);
  };
  const escapeHtml=s=>String(s).replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));

  // storage
  const KEY='todo-demo-v6';
  const KEY_TRASH='todo-demo-trash-v1';
  let tasks=[], trash=[];
  try{ tasks=JSON.parse(localStorage.getItem(KEY)||'[]'); }catch{ tasks=[]; }
  try{ trash=JSON.parse(localStorage.getItem(KEY_TRASH)||'[]'); }catch{ trash=[]; }
  const save =()=>localStorage.setItem(KEY, JSON.stringify(tasks));
  const saveTrash =()=>localStorage.setItem(KEY_TRASH, JSON.stringify(trash));

  // logic
  function deriveCol(t){
    if(t.done) return 'done';
    if(!t.due) return 'upcoming';
    const td=todayISO();
    if(t.due<td) return 'overdue';
    if(t.due===td) return 'today';
    return 'upcoming';
  }
  const priMap={h:'High',m:'Medium',l:'Low'};
  const priScore=p=>({h:0,m:1,l:2}[p]??3);

  // render board
  function render(){
    const groups={overdue:[],today:[],upcoming:[],done:[]};
    tasks.forEach(t=>groups[deriveCol(t)].push(t));
    const sortFn=(a,b)=>{
      const p=priScore(a.pri)-priScore(b.pri);
      if(p) return p;
      const da=(a.due||''), db=(b.due||'');
      if(da!==db) return da.localeCompare(db);
      return a.text.localeCompare(b.text);
    };
    Object.keys(groups).forEach(k=>groups[k].sort(sortFn));

    $$('.lane').forEach(l=>{
      const col=l.dataset.col, list=$('.list',l);
      list.innerHTML='';
      groups[col].forEach(t=>{
        const el=document.createElement('div');
        el.className=`task ${col}`;
        el.dataset.id=t.id;
        el.draggable=true;
        el.innerHTML=`
          <div class="task-title">
            ${t.done?'✔ ':''}${escapeHtml(t.text)}
            <span class="pill ${t.pri}" data-act="pri">${priMap[t.pri]}</span>
          </div>
          <div class="meta">
            <span class="muted">Due: ${t.due?fmtHuman(t.due):'—'}</span>
            ${col!=='done'
              ? '<button class="icon-btn icon-done" data-act="done" title="Mark done">✓</button>'
              : '<button class="icon-btn icon-undo" data-act="undone" title="Undo">↺</button>'}
            <button class="icon-btn icon-del" data-act="del" title="Delete">✕</button>
          </div>
        `;
        el.addEventListener('click',e=>{
          const act=e.target?.dataset?.act;
          if(!act) return;
          if(act==='done'){ t.done=true; save(); render(); toast('Done','ok'); }
          if(act==='undone'){ t.done=false; save(); render(); toast('Reopened','info'); }
          if(act==='del'){
            // move to trash instead of hard delete
            trash.unshift({...t, deletedAt: new Date().toISOString()});
            tasks=tasks.filter(x=>x.id!==t.id);
            save(); saveTrash(); render(); renderTrashBadge();
            toast('Moved to Trash','err');
          }
          if(act==='pri'){ t.pri=t.pri==='h'?'m':t.pri==='m'?'l':'h'; save(); render(); }
        });
        el.addEventListener('dragstart',()=>{ el.classList.add('drag'); });
        el.addEventListener('dragend',()=>{ el.classList.remove('drag'); });
        list.appendChild(el);
      });
      $('.count',l).textContent=groups[col].length;
    });
  }

  // Drag & drop between lanes
  $$('.lane').forEach(l=>{
    l.addEventListener('dragover',e=>{
      e.preventDefault();
      l.classList.add('drop');
    });
    l.addEventListener('dragleave',()=> l.classList.remove('drop'));
    l.addEventListener('drop',e=>{
      e.preventDefault();
      l.classList.remove('drop');
      const dragging=document.querySelector('.task.drag');
      if(!dragging) return;
      const id=+dragging.dataset.id;
      const t=tasks.find(x=>x.id===id);
      if(!t) return;
      const col=l.dataset.col;
      const d=new Date();
      if(col==='done'){
        t.done=true;
      } else {
        t.done=false;
        if(col==='today') t.due=todayISO();
        if(col==='upcoming'){ d.setDate(d.getDate()+1); t.due=d.toISOString().slice(0,10); }
        if(col==='overdue'){ d.setDate(d.getDate()-1); t.due=d.toISOString().slice(0,10); }
      }
      save(); render();
    });
  });

  // Composer
  const cText=$('#cText'), cPri=$('#cPri'), cDate=$('#cDate'), cDateLabel=$('#cDateLabel'), cAdd=$('#cAdd');
  let compDue=null;
  const setCompDue=iso=>{
    compDue=iso;
    cDate.dataset.value=iso||'';
    cDate.setAttribute('aria-expanded','false');
    cDateLabel.textContent=iso?fmtHuman(iso):'Pick deadline…';
  };
  cAdd.addEventListener('click', ()=>{
    const text=(cText.value||'').trim();
    if(!text){ toast('Enter task', 'err'); cText.focus(); return; }
    const due=compDue || todayISO();
    const lc=text.toLowerCase();
    if(tasks.some(x => !x.done && (x.text||'').toLowerCase()===lc && (x.due||todayISO())===due)){
      toast('This task already exists','err'); return;
    }
    tasks.unshift({id:uid(), text, pri:cPri.value, due, done:false});
    save(); render();
    cText.value=''; cPri.value='m'; setCompDue(null);
    toast('Added','ok');
  });
  cText.addEventListener('keydown', e=>{
    if(e.key==='Enter'){ e.preventDefault(); cAdd.click(); }
  });

  // Calendar (custom)
  const modal=$('#dateModal'), calGrid=$('#calGrid'), calTitle=$('#calTitle');
  let selISO=null, viewY=0, viewM=0, pickCb=null;
  const wd=['Mo','Tu','We','Th','Fr','Sa','Su'];

  function drawCal(){
    calGrid.innerHTML='';
    wd.forEach(w=>{
      const d=document.createElement('div'); d.className='cal-wd'; d.textContent=w; calGrid.appendChild(d);
    });
    const first=new Date(viewY,viewM,1),
          start=(first.getDay()+6)%7,
          days=new Date(viewY,viewM+1,0).getDate();
    calTitle.textContent=first.toLocaleString('en-GB',{month:'long',year:'numeric'});
    for(let i=0;i<start;i++){ const f=document.createElement('div'); f.className='cal-day out'; f.textContent=''; calGrid.appendChild(f); }
    for(let d=1; d<=days; d++){
      const iso=new Date(viewY,viewM,d).toISOString().slice(0,10);
      const el=document.createElement('div'); el.className='cal-day'; el.textContent=d;
      if(iso===selISO) el.classList.add('sel');
      el.onclick=()=>{ selISO=iso; drawCal(); };
      calGrid.appendChild(el);
    }
  }
  function openPicker({initial,onSelect}){
    selISO=initial;
    const dt=new Date(initial);
    viewY=dt.getFullYear(); viewM=dt.getMonth();
    pickCb=onSelect; drawCal();
    modal.style.display='flex';
    cDate.setAttribute('aria-expanded','true');
  }
  function closePicker(){
    modal.style.display='none';
    cDate.setAttribute('aria-expanded','false');
  }
  $('#prevM').onclick=()=>{ viewM--; if(viewM<0){viewM=11; viewY--; } drawCal(); };
  $('#nextM').onclick=()=>{ viewM++; if(viewM>11){viewM=0; viewY++; } drawCal(); };
  $('#okBtn').onclick=()=>{ if(pickCb) pickCb(selISO||todayISO()); closePicker(); };
  $('#cancelBtn').onclick=closePicker;
  modal.addEventListener('click',e=>{ if(e.target===modal) closePicker(); });
  cDate.addEventListener('click', ()=> openPicker({
    initial: compDue || todayISO(),
    onSelect: iso=> setCompDue(iso)
  }) );

  // ===== Trash =====
  const trashBtn   = $('#trashBtn');
  const trashBadge = $('#trashBadge');
  const trashModal = $('#trashModal');
  const trashList  = $('#trashList');
  const trashClose = $('#trashClose');
  const trashClose2= $('#trashClose2');
  const trashEmpty = $('#trashEmpty');

  function renderTrashBadge(){ trashBadge.textContent = String(trash.length); }

  function renderTrashModal(){
    trashList.innerHTML='';
    if(trash.length===0){
      const empty=document.createElement('div');
      empty.className='muted';
      empty.style.padding='6px 2px';
      empty.textContent='Trash is empty';
      trashList.appendChild(empty);
      return;
    }
    trash.forEach(item=>{
      const row=document.createElement('div');
      row.className='trash-item';
      row.innerHTML=`
        <div>
          <div class="task-title" style="font-size:1rem">${escapeHtml(item.text)}</div>
          <div class="meta">
            <span class="pill ${item.pri}">${priMap[item.pri]||''}</span>
            <span class="muted">Due: ${item.due?fmtHuman(item.due):'—'}</span>
            <span class="muted">Deleted: ${fmtHuman(item.deletedAt.slice(0,10))}</span>
          </div>
        </div>
        <div style="display:flex; gap:6px">
          <button class="btn small" data-act="restore">Restore</button>
          <button class="btn small" data-act="purge">Delete forever</button>
        </div>
      `;
      row.querySelector('[data-act="restore"]').onclick=()=>{
        // return task to board
        const idx=trash.findIndex(x=>x.id===item.id);
        if(idx>-1){ tasks.unshift(trash[idx]); trash.splice(idx,1); save(); saveTrash(); render(); renderTrashBadge(); renderTrashModal(); toast('Restored','ok'); }
      };
      row.querySelector('[data-act="purge"]').onclick=()=>{
        trash = trash.filter(x=>x.id!==item.id);
        saveTrash(); renderTrashBadge(); renderTrashModal(); toast('Deleted forever','err');
      };
      trashList.appendChild(row);
    });
  }

  function openTrash(){
    renderTrashModal();
    trashModal.style.display='flex';
  }
  function closeTrash(){ trashModal.style.display='none'; }

  trashBtn.addEventListener('click', openTrash);
  trashClose.addEventListener('click', closeTrash);
  trashClose2.addEventListener('click', closeTrash);
  trashModal.addEventListener('click', e=>{ if(e.target===trashModal) closeTrash(); });
  document.addEventListener('keydown', e=>{ if(e.key==='Escape' && trashModal.style.display==='flex') closeTrash(); });

  trashEmpty.addEventListener('click', ()=>{
    if(trash.length===0) return;
    // простая защита от промаха
    if(confirm('Delete all items in Trash permanently?')){
      trash = [];
      saveTrash(); renderTrashBadge(); renderTrashModal(); toast('Trash emptied','err');
    }
  });

  // Reset (clear board)
  $('#reset').addEventListener('click', ()=>{
    tasks=[]; save(); render(); toast('Board cleared','info');
  });

  // first paint
  render();
  renderTrashBadge();
});
