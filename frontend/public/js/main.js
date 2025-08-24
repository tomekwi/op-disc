const $ = (s,r=document)=>r.querySelector(s);

function go(hash){ location.hash = hash; }
function route(){
  const p=location.hash.slice(1).split('/').filter(Boolean);
  if(p[0]==='cat') return {name:'cat', id:Number(p[1])};
  if(p[0]==='thread') return {name:'thread', id:Number(p[1])};
  return {name:'home'};
}

let currentUser = null;

async function ensureAuthedUI() {
  try {
    const me = await API.me();
    currentUser = me;
    $('#userBadge').textContent = `Signed in as ${me.name} (#${me.clock_number})`;
    $('#userBadge').classList.remove('hidden');
    $('#logoutBtn').classList.remove('hidden');
    $('#loginBtn').classList.add('hidden');
    $('#newCategoryBtn').classList.toggle('hidden', !me.is_admin);
    $('#adminBtn').classList.toggle('hidden', !me.is_admin);
    return me;
  } catch {
    currentUser = null;
    $('#userBadge').classList.add('hidden');
    $('#logoutBtn').classList.add('hidden');
    $('#loginBtn').classList.remove('hidden');
    $('#newCategoryBtn').classList.add('hidden');
    $('#adminBtn').classList.add('hidden');
    return null;
  }
}

async function showLogin() {
  const ov = $('#loginOverlay');
  ov.classList.remove('hidden');
  const input = $('#scanInput');
  input.value='';
  input.focus();

  const close = () => ov.classList.add('hidden');
  $('#closeLogin').onclick = close;

  const doLogin = async () => {
    const clk = input.value.trim();
    if (!clk) return;
    $('#loginError').classList.add('hidden');
    try {
      await API.loginByClock(clk);
      await ensureAuthedUI();
      close();
    } catch (e) {
      $('#loginError').textContent = e?.error || 'Login failed';
      $('#loginError').classList.remove('hidden');
      input.select();
    }
  };

  input.onkeydown = (ev) => { if (ev.key === 'Enter') doLogin(); };
}

// Admin UI
function showAdmin() {
  const ov = $('#adminOverlay');
  ov.classList.remove('hidden');
  $('#adminClose').onclick = () => ov.classList.add('hidden');

  // Users
  const refreshUsers = async () => {
    try {
      const users = await API.usersList();
      $('#userList').innerHTML = users.map(u => (
        `<li class="flex items-center justify-between bg-white/5 ring-1 ring-white/10 rounded-lg px-3 py-2">
          <span>${escapeHtml(u.name)} (#${escapeHtml(u.clock_number)}) ${u.is_admin ? '<span class="text-emerald-300 text-xs ml-1">admin</span>':''}</span>
          <button data-del-user="${u.id}" class="btn">Delete</button>
        </li>`
      )).join('');
      [...document.querySelectorAll('[data-del-user]')].forEach(btn => {
        btn.onclick = async () => { await API.usersDelete(btn.getAttribute('data-del-user')); refreshUsers(); };
      });
    } catch (e) {
      $('#userList').innerHTML = `<div class="text-sm text-red-300">${e?.error || 'Cannot load users'}</div>`;
    }
  };
  refreshUsers();

  $('#userAdd').onclick = async () => {
    const name = $('#userName').value.trim();
    const clock = $('#userClock').value.trim();
    const is_admin = $('#userAdmin').checked;
    if(!name || !clock){ $('#userMsg').textContent='Name and clock required'; return; }
    try{
      await API.usersCreate({name, clock_number:clock, is_admin});
      $('#userMsg').textContent='User added';
      $('#userName').value=''; $('#userClock').value=''; $('#userAdmin').checked=false;
      refreshUsers();
    }catch(e){ $('#userMsg').textContent = e?.error || 'Error'; }
  };

  // Categories
  const refreshCats = async () => {
    const cats = await API.getCategories();
    $('#catList').innerHTML = cats.map(c => (
      `<li class="flex items-center justify-between bg-white/5 ring-1 ring-white/10 rounded-lg px-3 py-2">
        <span>${escapeHtml(c.name)}</span>
        <button data-del-cat="${c.id}" class="btn">Delete</button>
      </li>`
    )).join('');
    [...document.querySelectorAll('[data-del-cat]')].forEach(btn => {
      btn.onclick = async () => { await API.deleteCategory(btn.getAttribute('data-del-cat')); await renderCategories(); refreshCats(); };
    });
  };
  refreshCats();

  $('#catAdd').onclick = async () => {
    const name = $('#catName').value.trim(); if(!name) return;
    await API.addCategory(name); $('#catName').value=''; renderCategories(); refreshCats();
  };
}

async function renderCategories(){
  const list = $('#categoryList'); list.innerHTML='';
  const cats = await API.getCategories();
  const all = document.createElement('div');
  all.className = 'flex items-center justify-between';
  const btnAll = document.createElement('button');
  btnAll.className = `text-left px-3 py-2 rounded-xl hover:bg-white/5 ${route().name==='home' ? 'bg-white/5 ring-1 ring-white/10' : ''}`;
  btnAll.textContent = 'All Threads'; btnAll.onclick=()=>go(''); 
  all.appendChild(btnAll);
  list.appendChild(all);
  cats.forEach(c=>{ 
    const row = document.createElement('div'); row.className='flex items-center justify-between group';
    const btn=document.createElement('button'); btn.className=`text-left px-3 py-2 rounded-xl hover:bg-white/5 ${route().id===c.id? 'bg-white/5 ring-1 ring-white/10':''}`; btn.innerHTML=`<span>${escapeHtml(c.name)}</span>`; btn.onclick=()=>go(`#/cat/${c.id}`);
    row.appendChild(btn);
    if (currentUser?.is_admin){
      const del=document.createElement('button'); del.className='btn opacity-0 group-hover:opacity-100'; del.textContent='×'; del.onclick=async ()=>{ await API.deleteCategory(c.id); await renderCategories(); await render(); };
      row.appendChild(del);
    }
    list.appendChild(row); 
  });
  $('#catCount').textContent = `${cats.length} total`;
}

async function renderHome(){
  const view = $('#view');
  const q = $('#searchInput').value.trim();
  const threads = await API.getThreads({ q });
  view.innerHTML = `<div class='glass rounded-2xl ring-1 ring-white/10 p-4'><h2 class='font-semibold mb-3'>All Threads</h2><div id='threadCards' class='grid gap-3'></div></div>`;
  const cards = $('#threadCards');
  threads.forEach(t=>cards.appendChild(threadCard(t)));
}

async function renderCategory(catId){
  const view = $('#view');
  const q = $('#searchInput').value.trim();
  const threads = await API.getThreads({ category_id: catId, q });
  view.innerHTML = `<div class='glass rounded-2xl ring-1 ring-white/10 p-4'><div class='flex items-center justify-between mb-3'><h2 class='font-semibold'>Category #${catId}</h2><span class='text-sm text-slate-400'>${threads.length} thread(s)</span></div><div id='threadCards' class='grid gap-3'></div></div>`;
  const cards = $('#threadCards');
  threads.forEach(t=>cards.appendChild(threadCard(t)));
}

function threadCard(t){
  const el = document.createElement('div'); el.className='rounded-xl p-4 ring-1 ring-white/10 bg-white/5 hover:bg-white/[.07] transition';
  el.innerHTML = `<div class='grid gap-1'>
    <div class="flex items-center justify-between">
      <button class='text-left text-lg font-medium hover:underline' data-link>${escapeHtml(t.title)}</button>
      ${currentUser?.is_admin ? `<button data-del-thread class="btn">Delete</button>` : ''}
    </div>
    <p class='text-sm text-slate-400 line-clamp-2'>${escapeHtml((t.body||'').slice(0,160))}</p>
    <span class='text-xs text-slate-500'>${new Date(t.created_at).toLocaleString()}</span></div>`;
  el.querySelector('[data-link]').onclick = () => go(`#/thread/${t.id}`);
  if (currentUser?.is_admin) {
    el.querySelector('[data-del-thread]').onclick = async () => { await API.deleteThread(t.id); await render(); };
  }
  return el;
}

async function renderThread(id){
  const t = await API.getThread(id);
  const view = $('#view');
  const comments = await API.getComments(id);
  await ensureAuthedUI();

  view.innerHTML = `<div class='glass rounded-2xl ring-1 ring-white/10 p-4 space-y-4'>
    <div>
      <button class='text-sm text-slate-400 hover:underline' id='backBtn'>← Back</button>
      <div class='flex items-center justify-between'>
        <h2 class='text-xl font-semibold mt-1'>${escapeHtml(t.title)}</h2>
        ${currentUser?.is_admin ? `<button id='delThreadBtn' class='btn'>Delete Thread</button>` : ''}
      </div>
      <p class='text-slate-300 mt-1'>${escapeHtml(t.body||'')}</p>
      <div class='text-xs text-slate-500 mt-2'>Created ${new Date(t.created_at).toLocaleString()}</div>
    </div>
    <div class='border-t border-white/10 pt-4'>
      <h3 class='font-semibold mb-2'>Comments</h3>
      <div id='comments' class='grid gap-3'></div>
      <div class='mt-4 grid gap-2'>
        <textarea id='newCommentBody' rows='3' placeholder='Write a comment…' class='px-3 py-2 rounded-xl bg-white/5 ring-1 ring-white/10'></textarea>
        <div class='flex justify-between items-center'>
          <div class='text-xs text-slate-400'>${currentUser ? `Commenting as ${currentUser.name} (#${currentUser.clock_number})` : 'Sign in to comment'}</div>
          <div class='flex gap-2'>
            <button id='addCommentBtn' class='btn'>Add Comment</button>
          </div>
        </div>
      </div>
    </div>
  </div>`;
  $('#backBtn').onclick = () => history.back();
  if (currentUser?.is_admin) { $('#delThreadBtn').onclick = async () => { await API.deleteThread(id); go(''); await render(); }; }
  $('#addCommentBtn').onclick = async () => {
    const body = $('#newCommentBody').value.trim(); if(!body) return;
    try { await API.addComment(id, body); await renderThread(id); } catch(e){ if ((e && e.error) === 'Unauthorized') { showLogin(); } }
  };
  const list = $('#comments');
  comments.forEach(c=> list.appendChild(commentItem(c)) );
}

function commentItem(c){
  const canDelete = currentUser?.is_admin || (currentUser && c.user_id === currentUser.id);
  const el = document.createElement('div'); el.className='rounded-xl p-3 ring-1 ring-white/10 bg-white/5 flex gap-3 items-start';
  const author = c.author_name ? `<div class='text-xs text-slate-400'>by ${escapeHtml(c.author_name)}</div>` : '';
  el.innerHTML = `<div class='grid place-items-center'>
      <button class='px-2 py-1 rounded-lg bg-white/5 ring-1 ring-white/10' data-up>▲</button>
      <div class='text-sm font-semibold' data-score>${c.score}</div>
      <button class='px-2 py-1 rounded-lg bg-white/5 ring-1 ring-white/10' data-down>▼</button>
    </div>
    <div class='flex-1'>
      <p>${escapeHtml(c.body)}</p>
      <div class='flex gap-2 items-center mt-1'>
        ${author}
        <div class='text-xs text-slate-500'>${new Date(c.created_at).toLocaleString()}</div>
      </div>
    </div>
    <div class='flex items-center gap-2'>
      ${canDelete ? `<button class='btn' data-del>Delete</button>` : ''}
      <div class='opacity-60 text-xs'>#${c.id}</div>
    </div>`;
  el.querySelector('[data-up]').onclick = async () => { await API.vote(c.id, 1); await rerenderThreadFromHash(); };
  el.querySelector('[data-down]').onclick = async () => { await API.vote(c.id, -1); await rerenderThreadFromHash(); };
  if (canDelete) el.querySelector('[data-del]').onclick = async () => { await API.deleteComment(c.id); await rerenderThreadFromHash(); };
  return el;
}

async function rerenderThreadFromHash(){ const r = route(); if(r.name==='thread') await renderThread(r.id); }

function escapeHtml(str){ return String(str).replace(/[&<>"']/g, s=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;' }[s])); }

async function render(){ const r=route(); if(r.name==='home') return renderHome(); if(r.name==='cat') return renderCategory(r.id); if(r.name==='thread') return renderThread(r.id); }

function bind(){
  document.getElementById('newCategoryBtn').onclick = async () => {
    const name = prompt('New category name'); if(!name) return;
    try { await API.addCategory(name); await renderCategories(); await render(); } catch(e){ alert(e?.error || 'Error'); }
  };
  document.getElementById('newThreadBtn').onclick = async () => {
    await ensureAuthedUI();
    if (!currentUser) { showLogin(); return; }
    await openThreadOverlay();
  };
  document.getElementById('searchInput').oninput = () => render();
  document.getElementById('loginBtn').onclick = () => showLogin();
  document.getElementById('logoutBtn').onclick = async () => { await API.logout(); await ensureAuthedUI(); };
  document.getElementById('adminBtn').onclick = () => showAdmin();
}

async function openThreadOverlay(){
  const ov = document.getElementById('threadOverlay');
  const thCat = document.getElementById('thCat');
  const thTitle = document.getElementById('thTitle');
  const thBody = document.getElementById('thBody');
  const thMsg = document.getElementById('thMsg');
  const r = route();

  const cats = await API.getCategories();
  thCat.innerHTML = cats.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('');
  if (r.name === 'cat') thCat.value = String(r.id);
  thTitle.value=''; thBody.value=''; thMsg.textContent='';
  ov.classList.remove('hidden');

  const close = () => ov.classList.add('hidden');
  document.getElementById('thClose').onclick = close;
  document.getElementById('thSave').onclick = async () => {
    const category_id = Number(thCat.value);
    const title = thTitle.value.trim();
    const body = thBody.value.trim();
    if (!category_id || !title) { thMsg.textContent = 'Please select a category and enter a title.'; return; }
    try {
      const res = await API.addThread({ category_id, title, body });
      close();
      location.hash = `#/thread/${res.id}`;
      await render();
    } catch (e) {
      if ((e && e.error) === 'Unauthorized') { close(); showLogin(); }
      else { thMsg.textContent = e?.error || 'Error creating thread.'; }
    }
  };
}

window.addEventListener('hashchange', ()=>{ renderCategories(); render(); });

(async function init(){
  bind();
  await ensureAuthedUI();
  await renderCategories();
  await render();
  if (!currentUser) showLogin();
})();