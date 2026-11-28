/* OSSim 商店应用 · 待办清单 —— 清单分组、截止日期、优先级、提醒、搜索、持久化 */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
& .t-wrap{position:absolute;inset:0;display:flex}
& .t-side{width:190px;flex:none;border-right:1px solid var(--line);padding:10px 8px;display:flex;flex-direction:column;gap:2px;background:var(--surface2);overflow:auto}
& .t-side .sa-btn{justify-content:flex-start;border:0;background:transparent;width:100%}
& .t-side .sa-btn.on{background:var(--tint);color:var(--accent);font-weight:600}
& .t-side .sa-btn em{margin-left:auto;font-style:normal;color:var(--fg3);font-size:12px}
& .t-side h5{margin:10px 8px 4px;color:var(--fg3);font-size:11px;font-weight:600}
& .t-main{flex:1;min-width:0;display:flex;flex-direction:column;padding:12px 16px;gap:8px}
& .t-main h2{margin:0;font-size:20px}
& .t-add{display:flex;gap:6px;flex:none;flex-wrap:wrap}
& .t-add .sa-input{flex:1;min-width:120px}
& .t-list{flex:1;overflow:auto;display:flex;flex-direction:column;gap:4px}
& .t-it{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:var(--rb);background:var(--surface);border:1px solid var(--line)}
& .t-it.done .tx{text-decoration:line-through;color:var(--fg3)}
& .t-it .tx{flex:1;min-width:0;word-break:break-all;cursor:text}
& .t-it .dt{font-size:11px;color:var(--fg2)}
& .t-it .dt.od{color:var(--danger)}
& .t-it .pr{width:8px;height:8px;border-radius:50%;flex:none}
& .t-it .x{opacity:0;border:0;background:none;color:var(--fg2);cursor:pointer}
& .t-it:hover .x{opacity:1}
& .t-empty{color:var(--fg3);text-align:center;margin-top:40px}
&.sa-sm .t-side{width:56px}&.sa-sm .t-side .nm,&.sa-sm .t-side h5,&.sa-sm .t-side em{display:none}
`;
  const PRI = ['var(--fg3)', 'var(--warn)', 'var(--danger)'], PN = ['普通', '重要', '紧急'];
  K.app('todo', function (root, api) {
    const c = K.setup(root, api, 'todo', CSS), st = c.store;
    let items = st.get('items', null), lists = st.get('lists', null);
    if (!items) items = [{ id: 1, t: '欢迎使用待办清单', done: false, list: '默认', due: '', pri: 0 }];
    if (!lists) lists = ['默认', '工作', '生活'];
    let cur = 'today', q = '', seq = Math.max(1, ...items.map(i => i.id)) + 1;
    const save = () => { st.set('items', items); st.set('lists', lists); };
    const dstr = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    const today = () => dstr(new Date());
    const views = [['today', '今天'], ['all', '全部'], ['upcoming', '计划中'], ['done', '已完成']];
    const match = i => {
      if (q && i.t.indexOf(q) < 0) return false;
      if (cur === 'all') return !i.done; if (cur === 'done') return i.done;
      if (cur === 'today') return !i.done && i.due && i.due <= today();
      if (cur === 'upcoming') return !i.done && i.due && i.due > today();
      return i.list === cur.slice(2) && !i.done;
    };
    const cnt = f => items.filter(i => f(i)).length;
    function render() {
      const side = views.map(v => `<button class="sa-btn ${cur === v[0] ? 'on' : ''}" data-v="${v[0]}"><span class="nm">${v[1]}</span><em>${cnt(i => { const s = cur; cur = v[0]; const r = match(i); cur = s; return r; })}</em></button>`).join('')
        + '<h5>清单</h5>' + lists.map(l => `<button class="sa-btn ${cur === 'l:' + l ? 'on' : ''}" data-v="l:${c.esc(l)}"><span class="nm">${c.esc(l)}</span><em>${cnt(i => i.list === l && !i.done)}</em></button>`).join('')
        + '<button class="sa-btn" data-act="newlist">＋ <span class="nm">新建清单</span></button>' + (cur.startsWith('l:') ? '<button class="sa-btn" data-act="dellist">－ <span class="nm">删除当前清单</span></button>' : '');
      const title = (views.find(v => v[0] === cur) || [0, cur.slice(2)])[1];
      const list = items.filter(match).sort((a, b) => (a.due || '9') < (b.due || '9') ? -1 : (a.due || '9') > (b.due || '9') ? 1 : b.pri - a.pri);
      const dl = cur.startsWith('l:') ? cur.slice(2) : lists[0];
      const keep = c.$('.t-in') ? c.$('.t-in').value : '';
      root.innerHTML = `<div class="t-wrap"><div class="t-side sa-scroll">${side}</div><div class="t-main">
        <div style="display:flex;align-items:center;gap:8px"><h2>${c.esc(title)}</h2><input class="sa-input t-q" style="margin-left:auto;max-width:160px" placeholder="搜索" value="${c.esc(q)}"></div>
        <div class="t-add"><input class="sa-input t-in" placeholder="添加待办，回车确认" value="${c.esc(keep)}"><input class="sa-input t-due" type="date" value="${cur === 'today' ? today() : ''}">
          <select class="sa-select t-pri">${PN.map((n, i) => `<option value="${i}">${n}</option>`).join('')}</select><button class="sa-btn pri t-ok">添加</button></div>
        <div class="t-list sa-scroll">${list.length ? list.map(i => `<div class="t-it ${i.done ? 'done' : ''}" data-id="${i.id}"><input type="checkbox" ${i.done ? 'checked' : ''} data-act="chk"><span class="pr" style="background:${PRI[i.pri]}" title="${PN[i.pri]}"></span>
          <span class="tx" data-act="edit">${c.esc(i.t)}</span>${i.due ? `<span class="dt ${!i.done && i.due < today() ? 'od' : ''}">${i.due}</span>` : ''}<span class="dt">${c.esc(i.list)}</span><button class="x" data-act="del" title="删除">✕</button></div>`).join('') : '<div class="t-empty">这里空空如也</div>'}</div>
        ${cur === 'done' && list.length ? '<button class="sa-btn t-clr" style="align-self:flex-start">清除已完成</button>' : ''}</div></div>`;
      root.dataset.dl = dl;
      api.setTitle('待办清单');
    }
    function add() {
      const inp = c.$('.t-in'), t = inp.value.trim(); if (!t) return;
      const list = cur.startsWith('l:') ? cur.slice(2) : lists[0];
      items.push({ id: seq++, t, done: false, list, due: c.$('.t-due').value, pri: +c.$('.t-pri').value, rem: false });
      inp.value = ''; save(); render(); c.$('.t-in').focus();
    }
    const itemOf = e => items.find(i => i.id === +e.target.closest('.t-it').dataset.id);
    c.on(root, 'click', '[data-v]', e => { cur = e.target.closest('[data-v]').dataset.v; render(); });
    c.on(root, 'click', '.t-ok', add);
    c.on(root, 'keydown', '.t-in', e => { if (e.key === 'Enter') add(); });
    c.on(root, 'input', '.t-q', e => { q = e.target.value; const p = e.target.selectionStart; render(); const n = c.$('.t-q'); n.focus(); n.setSelectionRange(p, p); });
    c.on(root, 'change', '[data-act=chk]', e => { const i = itemOf(e); i.done = e.target.checked; save(); render(); });
    c.on(root, 'click', '[data-act=del]', e => { const i = itemOf(e); items = items.filter(x => x !== i); save(); render(); });
    c.on(root, 'click', '.t-clr', () => { items = items.filter(i => !i.done); save(); render(); });
    c.on(root, 'click', '[data-act=edit]', async e => {
      const i = itemOf(e); const v = await c.prompt('编辑待办', i.t);
      if (v) { i.t = v; save(); render(); }
    });
    c.on(root, 'click', '[data-act=newlist]', async () => {
      const v = await c.prompt('新建清单', '', '清单名称');
      if (v && lists.indexOf(v) < 0) { lists.push(v); cur = 'l:' + v; save(); render(); }
    });
    c.on(root, 'click', '[data-act=dellist]', async () => {
      const n = cur.slice(2);
      if (lists.length > 1 && await c.confirm('删除清单“' + n + '”及其待办？', '删除', true)) { lists = lists.filter(l => l !== n); items = items.filter(i => i.list !== n); cur = 'all'; save(); render(); }
      else if (lists.length <= 1) c.toast('至少保留一个清单');
    });
    /* 到期提醒：每 20 秒检查今天到期且未提醒的 */
    const remind = () => items.forEach(i => { if (!i.done && i.due === today() && !i.rem) { i.rem = true; save(); api.notify('待办到期', i.t); c.toast('今日待办：' + i.t); } });
    c.interval(remind, 20000); c.timeout(remind, 600);
    render();
    return { destroy() { c.destroy(); } };
  });
});
