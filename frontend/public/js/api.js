const API = (() => {
  let token = localStorage.getItem('token') || null;
  const headers = () => token ? { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' };

  const setToken = (t) => { token = t; if (t) localStorage.setItem('token', t); else localStorage.removeItem('token'); };

  const get = (url) => fetch(url, { headers: headers() }).then(async r => {
    if (!r.ok) throw await r.json().catch(() => ({}));
    return r.json();
  });
  const post = (url, body) => fetch(url, { method: 'POST', headers: headers(), body: JSON.stringify(body || {}) }).then(async r => {
    if (r.status === 204) return null;
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw data;
    return data;
  });
  const del = (url) => fetch(url, { method: 'DELETE', headers: headers() }).then(async r => {
    if (r.status === 204) return null;
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw data;
    return data;
  });

  return {
    // auth
    async loginByClock(clock_number) { const res = await post('/api/auth/login', { clock_number }); setToken(res.token); return res.user; },
    async me() { return get('/api/auth/me'); },
    async logout() { await post('/api/auth/logout', {}); setToken(null); },

    // users (admin)
    async usersList(){ return get('/api/users'); },
    async usersCreate({name, clock_number, is_admin}){ return post('/api/users', { name, clock_number, is_admin }); },
    async usersDelete(id){ return del(`/api/users/${id}`); },

    // categories
    async getCategories(){ return get('/api/categories'); },
    async addCategory(name){ return post('/api/categories', { name }); },
    async deleteCategory(id){ return del(`/api/categories/${id}`); },

    // threads
    async getThreads(params={}){
      const q = new URLSearchParams(params).toString();
      return get('/api/threads' + (q ? '?' + q : ''));
    },
    async addThread(data){ return post('/api/threads', data); },
    async getThread(id){ return get('/api/threads/'+id); },
    async deleteThread(id){ return del(`/api/threads/${id}`); },

    // comments
    async getComments(threadId){ return get(`/api/threads/${threadId}/comments`); },
    async addComment(threadId, body){ return post(`/api/threads/${threadId}/comments`, { body }); },
    async vote(commentId, delta){ return post(`/api/comments/${commentId}/vote`, { delta }); },
    async deleteComment(id){ return del(`/api/comments/${id}`); },

    setToken,
  };
})();