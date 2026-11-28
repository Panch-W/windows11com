/* OSSim 商店应用 · Markdown 笔记 —— 多篇笔记、实时预览（自写解析器）、工具栏、自动保存、导出 .md / .html */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
& .m-wrap{position:absolute;inset:0;display:flex}
& .m-side{width:170px;flex:none;border-right:1px solid var(--line);background:var(--surface2);display:flex;flex-direction:column}
& .m-list{flex:1;overflow:auto;padding:6px}
& .m-note{padding:6px 8px;border-radius:var(--rb);cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
& .m-note:hover{background:var(--hover)}& .m-note.on{background:var(--tint);color:var(--accent)}
& .m-main{flex:1;min-width:0;display:flex;flex-direction:column}
& .m-tb{display:flex;gap:4px;padding:6px;border-bottom:1px solid var(--line);flex-wrap:wrap;align-items:center}
& .m-tb .sa-btn{padding:0 9px}
& .m-pane{flex:1;min-height:0;display:flex}
& .m-ed{flex:1;min-width:0;border:0;resize:none;outline:none;padding:12px;font:13px/1.6 var(--mono);background:var(--surface);color:var(--fg);user-select:text}
& .m-pv{flex:1;min-width:0;overflow:auto;padding:12px 18px;border-left:1px solid var(--line);background:var(--bg);user-select:text;font-size:14px;line-height:1.7}
&.sa-sm .m-side{display:none}&.sa-xs .m-pv.split{display:none}
& .m-pv h1,& .m-pv h2{border-bottom:1px solid var(--line);padding-bottom:4px}
& .m-pv code{font-family:var(--mono);background:var(--surface2);padding:1px 5px;border-radius:4px}
& .m-pv pre{background:var(--surface2);padding:10px;border-radius:var(--rb);overflow:auto}& .m-pv pre code{background:none;padding:0}
& .m-pv blockquote{margin:8px 0;padding:2px 12px;border-left:4px solid var(--accent);color:var(--fg2)}
& .m-pv table{border-collapse:collapse}& .m-pv td,& .m-pv th{border:1px solid var(--line);padding:4px 10px}
& .m-pv img{max-width:100%}& .m-pv a{color:var(--accent)}& .m-pv hr{border:0;border-top:1px solid var(--line)}
& .m-pv a.m-ext,& .m-pv a.m-anc{text-decoration:underline;cursor:pointer}
& .m-pv .m-noimg{display:flex;align-items:center;gap:10px;max-width:420px;margin:6px 0;padding:10px 12px;border:1px dashed var(--fg3);border-radius:var(--rb);background:var(--surface2);color:var(--fg2);font-size:12px;line-height:1.5}
& .m-pv .m-noimg svg{flex:none;width:28px;height:28px;opacity:.7}
& .m-pv .m-noimg b{display:block;color:var(--fg);font-weight:600}& .m-pv .m-noimg small{display:block;word-break:break-all;font-family:var(--mono);font-size:11px}
`;
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const unesc = s => s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  /* 网络策略：OSSim 不连接外部网络（只放行浏览器里的 B 站外链播放器）。
     外部图片不加载 → 占位块；外部链接（含 mailto:）不跳转 → 只显示链接样式，点击给轻提示；
     data: / blob: 图片和本地 VFS 图片（绝对路径或 file:///）照常显示；[文字](#标题) = 预览内跳转 */
  const isExt = u => (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(u) && !/^file:/i.test(u)) || /^(https?|ftp|wss?|mailto|tel):/i.test(u);
  const slug = t => String(t).replace(/<[^>]+>/g, '').trim().toLowerCase().replace(/\s+/g, '-');
  const NOIMG_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/><path d="M3 3l18 18"/></svg>';
  const noImg = (head, u) => '<span class="m-noimg" title="' + u + '">' + NOIMG_ICO + '<span><b>' + head + '</b><small>' + u + '</small></span></span>';
  let ctx = { fs: null };   // md() 渲染时的上下文：系统 VFS（读本地图片用）
  /* 本地图片 → 可显示的 src（data:/blob: 原样；VFS 文件里的 data URL 或 SVG 文本）；读不到返回 null */
  function localSrc(raw) {
    if (/^data:image\//i.test(raw) || /^blob:/i.test(raw)) return raw;
    const fs = ctx.fs; if (!fs) return null;
    let p = raw; try { p = decodeURI(p); } catch (e) {}
    if (/^file:/i.test(p)) { p = p.replace(/^file:\/*/i, ''); p = fs.sep === '/' ? '/' + p : p.replace(/\//g, '\\'); }
    else if (fs.sep !== '/') p = p.replace(/\//g, '\\');
    try {
      const d = String(fs.read(fs.norm(p, fs.home)) || '');
      if (/^data:image\//i.test(d) || /^blob:/i.test(d)) return d;
      if (/^\s*(<\?xml[^>]*>\s*)?<svg[\s>]/i.test(d)) return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(d);
    } catch (e) {}
    return null;
  }
  function inline(s) {
    const codes = [], keep = [];
    const K = h => { keep.push(h); return '\u0002' + (keep.length - 1) + '\u0002'; };
    s = esc(s).replace(/`([^`]+)`/g, (m, x) => { codes.push(x); return '\u0001' + (codes.length - 1) + '\u0001'; });
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, a, u) => {
      if (isExt(unesc(u))) return K(noImg('图片：OSSim 不连接外部网络', u));
      const src = localSrc(unesc(u));
      return K(src ? '<img alt="' + a + '" src="' + esc(src) + '">' : noImg('图片：找不到' + (a ? '“' + a + '”' : '本地图片'), u));
    })
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, a, u) => {
        if (/^#/.test(u)) return K('<a class="m-anc" data-anchor="' + esc(slug(unesc(u).slice(1))) + '">') + a + '</a>';
        if (isExt(unesc(u))) return K('<a class="m-ext" data-href="' + u + '" title="' + u + '（OSSim 不连接外部网络）">') + a + '</a>';
        return a;
      })
      .replace(/\*\*([^*]+)\*\*|__([^_]+)__/g, (m, a, b) => '<strong>' + (a || b) + '</strong>')
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>').replace(/~~([^~]+)~~/g, '<del>$1</del>');
    return s.replace(/\u0002(\d+)\u0002/g, (m, i) => keep[i]).replace(/\u0001(\d+)\u0001/g, (m, i) => '<code>' + codes[i] + '</code>');
  }
  function md(src) {
    const L = src.replace(/\r/g, '').split('\n'), out = []; let i = 0;
    const isBlock = l => /^(#{1,6}\s|```|>|\s*[-*+]\s|\s*\d+\.\s|---+$|\|)/.test(l);
    while (i < L.length) {
      let l = L[i], m;
      if (/^```/.test(l)) { const buf = []; i++; while (i < L.length && !/^```/.test(L[i])) buf.push(L[i++]); i++; out.push('<pre><code>' + esc(buf.join('\n')) + '</code></pre>'); continue; }
      if (m = l.match(/^(#{1,6})\s+(.*)$/)) { const h = inline(m[2]); out.push('<h' + m[1].length + ' data-slug="' + esc(slug(unesc(h.replace(/<[^>]+>/g, '')))) + '">' + h + '</h' + m[1].length + '>'); i++; continue; }
      if (/^(---+|\*\*\*+)\s*$/.test(l)) { out.push('<hr>'); i++; continue; }
      if (/^>/.test(l)) { const buf = []; while (i < L.length && /^>/.test(L[i])) buf.push(L[i++].replace(/^>\s?/, '')); out.push('<blockquote>' + md(buf.join('\n')) + '</blockquote>'); continue; }
      if (/^\|.*\|\s*$/.test(l) && /^\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(L[i + 1] || '')) {
        const row = r => r.trim().replace(/^\||\|$/g, '').split('|').map(x => x.trim());
        let t = '<table><thead><tr>' + row(l).map(x => '<th>' + inline(x) + '</th>').join('') + '</tr></thead><tbody>'; i += 2;
        while (i < L.length && /^\|/.test(L[i])) t += '<tr>' + row(L[i++]).map(x => '<td>' + inline(x) + '</td>').join('') + '</tr>';
        out.push(t + '</tbody></table>'); continue;
      }
      if (m = l.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/)) {
        const ord = /\d/.test(m[2]), buf = [];
        while (i < L.length && (m = L[i].match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/))) {
          let t = m[3], box = '';
          const cb = t.match(/^\[([ xX])\]\s+(.*)/); if (cb) { box = '<input type="checkbox" disabled' + (cb[1] !== ' ' ? ' checked' : '') + '> '; t = cb[2]; }
          buf.push('<li style="margin-left:' + Math.floor(m[1].length / 2) * 18 + 'px' + (m[1].length ? ';list-style:circle' : '') + '">' + box + inline(t) + '</li>'); i++;
        }
        out.push((ord ? '<ol>' : '<ul>') + buf.join('') + (ord ? '</ol>' : '</ul>')); continue;
      }
      if (!l.trim()) { i++; continue; }
      const buf = [];
      while (i < L.length && L[i].trim() && !isBlock(L[i])) buf.push(L[i++]);
      if (!buf.length) buf.push(L[i++]);
      out.push('<p>' + buf.map(inline).join('<br>') + '</p>');
    }
    return out.join('\n');
  }
  K.app('markdown', function (root, api) {
    const c = K.setup(root, api, 'markdown', CSS), st = c.store;
    const WELCOME = '# 欢迎使用 Markdown 笔记\n\n左边写，右边**实时预览**。支持 *斜体*、~~删除线~~、`行内代码`、[链接](#列表)（点一下跳到下面的“列表”）。\n\n## 列表\n- [x] 写第一篇笔记\n- [ ] 试试表格\n\n1. 有序列表\n2. 第二项\n\n> 引用文字\n\n| 名称 | 数量 |\n|---|---|\n| 苹果 | 3 |\n\n```\nconsole.log("代码块");\n```\n';
    let notes = st.get('notes', null) || [{ id: 1, title: '欢迎', text: WELCOME, t: Date.now() }];
    /* 旧存档：欢迎文档里的外网示例链接换成预览内跳转 */
    notes.forEach(n => { if (/^# 欢迎使用 Markdown 笔记/.test(n.text || '') && n.text.indexOf('[链接](https://example.com)') >= 0) n.text = n.text.replace('[链接](https://example.com)', '[链接](#列表)（点一下跳到下面的“列表”）'); });
    let cur = st.get('cur', notes[0].id), view = 'split';
    if (!notes.find(n => n.id === cur)) cur = notes[0].id;
    const note = () => notes.find(n => n.id === cur);
    const save = () => { st.set('notes', notes); st.set('cur', cur); };
    const titleOf = t => ((t.match(/^\s*#*\s*(.+)/) || [])[1] || '无标题').slice(0, 30);
    root.innerHTML = `<div class="m-wrap"><div class="m-side"><div class="m-tb"><button class="sa-btn pri" data-a="new" style="flex:1">＋ 新笔记</button></div><div class="m-list sa-scroll"></div></div>
      <div class="m-main"><div class="m-tb">
        ${[['**', '粗体', 'B'], ['*', '斜体', 'I'], ['`', '代码', '</>'], ['# ', '标题', 'H'], ['- ', '列表', '•'], ['> ', '引用', '❝'], ['[]', '链接', '🔗']].map(b => `<button class="sa-btn" data-fmt="${esc(b[0])}" title="${b[1]}">${esc(b[2])}</button>`).join('')}
        <span style="flex:1"></span><button class="sa-btn" data-view="edit">编辑</button><button class="sa-btn on" data-view="split">分栏</button><button class="sa-btn" data-view="preview">预览</button>
        <button class="sa-btn" data-a="md">导出 .md</button><button class="sa-btn" data-a="html">导出 .html</button><button class="sa-btn danger" data-a="del">删除</button></div>
      <div class="m-pane"><textarea class="m-ed" spellcheck="false" placeholder="开始写点什么…"></textarea><div class="m-pv split sa-scroll"></div></div></div></div>`;
    const ed = c.$('.m-ed'), pv = c.$('.m-pv'), list = c.$('.m-list');
    const drawList = () => { list.innerHTML = notes.slice().sort((a, b) => b.t - a.t).map(n => `<div class="m-note ${n.id === cur ? 'on' : ''}" data-id="${n.id}">${esc(n.title || '无标题')}</div>`).join(''); };
    const drawPv = () => { ctx = { fs: api.fs || null }; pv.innerHTML = md(ed.value); };
    const setView = v => { view = v; ed.style.display = v === 'preview' ? 'none' : ''; pv.style.display = v === 'edit' ? 'none' : ''; pv.classList.toggle('split', v === 'split'); c.$$('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v)); };
    const load = () => { ed.value = note().text; drawPv(); drawList(); api.setTitle(note().title + ' - Markdown 笔记'); };
    c.on(root, 'input', '.m-ed', () => { const n = note(); n.text = ed.value; n.title = titleOf(n.text); n.t = Date.now(); drawPv(); drawList(); save(); api.setTitle(n.title + ' - Markdown 笔记'); });
    c.on(root, 'click', '.m-pv a', e => {
      e.preventDefault();
      const a = e.target.closest('a'); if (!a) return;
      if (a.dataset.href) { c.toast('OSSim 不连接外部网络，无法打开 ' + a.dataset.href.replace(/^[a-z]+:\/*/i, '').slice(0, 60), 2400); return; }
      const h = a.dataset.anchor != null && Array.from(pv.querySelectorAll('[data-slug]')).find(x => x.dataset.slug === a.dataset.anchor);
      if (h) pv.scrollTop += h.getBoundingClientRect().top - pv.getBoundingClientRect().top - 8;
      else c.toast('找不到这个标题', 1600);
    });
    c.on(root, 'click', '.m-note', e => { cur = +e.target.dataset.id; save(); load(); });
    c.on(root, 'click', '[data-view]', e => setView(e.target.dataset.view));
    c.on(root, 'click', '[data-a=new]', () => { const id = Math.max(...notes.map(n => n.id)) + 1; notes.push({ id, title: '无标题', text: '', t: Date.now() }); cur = id; save(); load(); ed.focus(); });
    c.on(root, 'click', '[data-a=del]', async () => {
      if (!await c.confirm('删除这篇笔记？', '删除', true)) return;
      notes = notes.filter(n => n.id !== cur); if (!notes.length) notes.push({ id: 1, title: '无标题', text: '', t: Date.now() });
      cur = notes[0].id; save(); load();
    });
    c.on(root, 'click', '[data-a=md]', () => c.save((note().title || '笔记') + '.md', note().text, 'text/markdown'));
    c.on(root, 'click', '[data-a=html]', () => c.save((note().title || '笔记') + '.html', '<!DOCTYPE html><meta charset="utf-8"><title>' + esc(note().title) + '</title><style>.m-noimg{display:block;max-width:420px;margin:6px 0;padding:10px 12px;border:1px dashed #999;border-radius:6px;background:#f4f4f4;color:#555;font-size:12px}.m-noimg svg{display:none}.m-noimg b,.m-noimg small{display:block;word-break:break-all}a.m-ext,a.m-anc{color:#06c;text-decoration:underline}</style><body style="font-family:sans-serif;max-width:760px;margin:2em auto;line-height:1.7">' + (ctx = { fs: api.fs || null }, md(note().text)), 'text/html'));
    c.on(root, 'click', '[data-fmt]', e => {
      const f = e.target.closest('[data-fmt]').dataset.fmt.replace(/&quot;/g, '"'), s = ed.selectionStart, en = ed.selectionEnd, sel = ed.value.slice(s, en);
      let ins;
      if (f === '[]') ins = '[' + (sel || '链接文字') + '](https://)';
      else if (f.trim() === f) ins = f + (sel || '文字') + f;
      else { const ls = ed.value.lastIndexOf('\n', s - 1) + 1; ed.setRangeText(f, ls, ls, 'preserve'); ed.dispatchEvent(new Event('input', { bubbles: true })); ed.focus(); return; }
      ed.setRangeText(ins, s, en, 'select'); ed.dispatchEvent(new Event('input', { bubbles: true })); ed.focus();
    });
    c.listen(ed, 'keydown', e => { if (e.key === 'Tab') { e.preventDefault(); ed.setRangeText('  ', ed.selectionStart, ed.selectionEnd, 'end'); ed.dispatchEvent(new Event('input', { bubbles: true })); } });
    c.onResize(w => { if (w < 560 && view === 'split') setView('edit'); });
    setView('split'); load();
    return { destroy() { c.destroy(); } };
  });
});
