/* OSSim 商店应用 · 白板 —— 画笔/橡皮/直线/矩形/圆/文字、颜色与粗细、撤销重做、清空、导出 PNG、自动保存 */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
& .w-wrap{position:absolute;inset:0;display:flex;flex-direction:column}
& .w-bar{flex:none;display:flex;align-items:center;gap:6px;padding:6px 8px;flex-wrap:wrap;background:var(--surface2);border-bottom:1px solid var(--line)}
& .w-bar .sep{width:1px;height:20px;background:var(--line);margin:0 2px}
& .w-sw{width:22px;height:22px;border-radius:50%;border:2px solid var(--line);cursor:pointer;padding:0;flex:none}
& .w-sw.on{border-color:var(--accent);box-shadow:0 0 0 2px var(--tint)}
& .w-cv{flex:1;min-height:0;position:relative;background:#fff;overflow:hidden}
& .w-cv canvas{position:absolute;left:0;top:0;touch-action:none;cursor:crosshair}
& .w-bar input[type=range]{width:80px}
& .w-ti{position:absolute;z-index:3;border:1px dashed var(--accent);background:transparent;font:20px var(--font);outline:none;min-width:80px;padding:0 2px}
`;
  const COLORS = ['#1d1d1f', '#e5484d', '#f5a623', '#f7d51d', '#2f9e5f', '#0a84ff', '#8e44ad', '#ffffff'];
  const TOOLS = [['pen', '✎ 画笔'], ['eraser', '⌫ 橡皮'], ['line', '╱ 直线'], ['rect', '▭ 矩形'], ['ellipse', '◯ 圆'], ['text', 'T 文字']];
  K.app('whiteboard', function (root, api) {
    const c = K.setup(root, api, 'whiteboard', CSS), st = c.store;
    let tool = 'pen', color = COLORS[0], width = 4, hist = [], redo = [];
    root.innerHTML = `<div class="w-wrap"><div class="w-bar">
      ${TOOLS.map(t => `<button class="sa-btn ${t[0] === tool ? 'on' : ''}" data-tool="${t[0]}">${t[1]}</button>`).join('')}<span class="sep"></span>
      ${COLORS.map(x => `<button class="w-sw ${x === color ? 'on' : ''}" data-col="${x}" style="background:${x}" title="${x}"></button>`).join('')}
      <input type="color" class="w-pick" value="#1d1d1f" title="自定义颜色"><span class="sep"></span>
      <input type="range" class="w-w" min="1" max="40" value="4" title="粗细"><span class="w-wv">4</span><span class="sep"></span>
      <button class="sa-btn" data-act="undo">撤销</button><button class="sa-btn" data-act="redo">重做</button><button class="sa-btn danger" data-act="clear">清空</button><button class="sa-btn pri" data-act="png">导出 PNG</button>
      </div><div class="w-cv"><canvas></canvas></div></div>`;
    const box = c.$('.w-cv'), cv = c.$('canvas'), g = cv.getContext('2d');
    const base = document.createElement('canvas'), bg = base.getContext('2d');   // 已提交内容
    function fit() {
      const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
      if (cv.width === w && cv.height === h) return;
      const old = document.createElement('canvas'); old.width = base.width; old.height = base.height; old.getContext('2d').drawImage(base, 0, 0);
      cv.width = w; cv.height = h; base.width = Math.max(w, old.width); base.height = Math.max(h, old.height);
      bg.fillStyle = '#fff'; bg.fillRect(0, 0, base.width, base.height); bg.drawImage(old, 0, 0); paint();
    }
    const paint = () => { g.drawImage(base, 0, 0, cv.width, cv.height, 0, 0, cv.width, cv.height); };
    /* 撤销快照用画布拷贝（drawImage 在 GPU 上复制），原来 getImageData 每次落笔都要整块读回内存，落笔瞬间会顿一下 */
    const copyBase = () => { const s = document.createElement('canvas'); s.width = base.width; s.height = base.height; s.getContext('2d').drawImage(base, 0, 0); return s; };
    const putBase = s => { bg.fillStyle = '#fff'; bg.fillRect(0, 0, base.width, base.height); bg.drawImage(s, 0, 0); };
    function snap() { hist.push(copyBase()); if (hist.length > 40) hist.shift(); redo = []; }
    /* 保存（PNG 编码 + localStorage 同步写，大画布要几十毫秒）：停笔 800ms 后再做，关闭时补一次 */
    let saveT = 0, dirty = false;
    const saveNow = () => { clearTimeout(saveT); saveT = 0; if (!dirty) return; dirty = false; try { st.set('img', base.toDataURL('image/png')); } catch (e) {} };
    const saveData = () => { dirty = true; clearTimeout(saveT); saveT = setTimeout(saveNow, 800); };
    function restoreSaved() {
      const d = st.get('img', null); if (!d) return;
      const im = new Image(); im.onload = () => { bg.drawImage(im, 0, 0); paint(); }; im.src = d;
    }
    function shape(ctx, t, a, b) {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      if (t === 'line') { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
      else if (t === 'rect') ctx.rect(a.x, a.y, b.x - a.x, b.y - a.y);
      else ctx.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, 7);
      ctx.stroke();
    }
    let drawing = false, start = null, last = null, rect = null, pend = null, raf = 0;
    const pt = e => { const r = rect || cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
    function seg(ctx, a, b) {
      ctx.save(); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = tool === 'eraser' ? width * 3 : width;
      ctx.strokeStyle = tool === 'eraser' ? '#fff' : color; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x + .01, b.y); ctx.stroke(); ctx.restore();
    }
    c.listen(cv, 'pointerdown', e => {
      if (tool === 'text') { e.preventDefault(); textAt(pt(e)); return; }
      try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      rect = cv.getBoundingClientRect();   // 一笔之内画布不动，量一次就够
      drawing = true; start = last = pt(e); snap();
      if (tool === 'pen' || tool === 'eraser') { seg(bg, start, start); seg(g, start, start); }
    });
    /* 跟手：画笔/橡皮每段直接画到底图和屏幕上（原来每移动一次都把整张底图重新拷到屏幕）；
       用 getCoalescedEvents 补上一帧内的所有采样点，线条不折；形状预览按帧合并 */
    c.listen(cv, 'pointermove', e => {
      if (!drawing) return;
      if (tool === 'pen' || tool === 'eraser') {
        const evs = e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e];
        evs.forEach(ev => { const p = pt(ev); seg(bg, last, p); seg(g, last, p); last = p; });
      } else {
        pend = pt(e);
        if (!raf) raf = requestAnimationFrame(() => { raf = 0; if (!drawing || !pend) return; paint(); shape(g, tool, start, pend); });
      }
    });
    const up = e => {
      if (!drawing) return; drawing = false; if (raf) { cancelAnimationFrame(raf); raf = 0; } const p = pt(e); rect = null;
      if (tool !== 'pen' && tool !== 'eraser') { shape(bg, tool, start, p); paint(); }
      saveData();
    };
    c.listen(cv, 'pointerup', up); c.listen(cv, 'pointercancel', up);
    function textAt(p) {
      const old = c.$('.w-ti'); if (old) old.blur();
      const inp = document.createElement('input'); inp.className = 'w-ti'; inp.style.left = p.x + 'px'; inp.style.top = (p.y - 12) + 'px'; inp.style.color = color;
      box.appendChild(inp); setTimeout(() => inp.focus(), 0);
      let done = false;
      const fin = ok => {
        if (done) return; done = true;
        if (ok && inp.value) { snap(); bg.fillStyle = color; bg.font = '20px ' + (getComputedStyle(root).fontFamily || 'sans-serif'); bg.textBaseline = 'middle'; bg.fillText(inp.value, p.x + 2, p.y); paint(); saveData(); }
        inp.remove();
      };
      inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') fin(true); if (ev.key === 'Escape') fin(false); });
      inp.addEventListener('blur', () => fin(true));
    }
    const undo = () => { if (!hist.length) return; redo.push(copyBase()); putBase(hist.pop()); paint(); saveData(); };
    const redoF = () => { if (!redo.length) return; hist.push(copyBase()); putBase(redo.pop()); paint(); saveData(); };
    c.on(root, 'click', '[data-tool]', e => { tool = e.target.closest('[data-tool]').dataset.tool; c.$$('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === tool)); cv.style.cursor = tool === 'text' ? 'text' : 'crosshair'; });
    const setCol = x => { color = x; c.$$('[data-col]').forEach(b => b.classList.toggle('on', b.dataset.col === x)); if (tool === 'eraser') c.$('[data-tool=pen]').click(); };
    c.on(root, 'click', '[data-col]', e => setCol(e.target.dataset.col));
    c.on(root, 'input', '.w-pick', e => setCol(e.target.value));
    c.on(root, 'input', '.w-w', e => { width = +e.target.value; c.$('.w-wv').textContent = width; });
    c.on(root, 'click', '[data-act=undo]', undo); c.on(root, 'click', '[data-act=redo]', redoF);
    c.on(root, 'click', '[data-act=clear]', async () => { if (await c.confirm('清空整个白板？', '清空', true)) { snap(); bg.fillStyle = '#fff'; bg.fillRect(0, 0, base.width, base.height); paint(); saveData(); } });
    c.on(root, 'click', '[data-act=png]', () => { const o = document.createElement('canvas'); o.width = cv.width; o.height = cv.height; o.getContext('2d').drawImage(base, 0, 0); o.toBlob(b => c.save('白板.png', b, 'image/png')); });
    c.onKey(e => { if (c.typing(e)) return; if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redoF() : undo(); } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); redoF(); } });
    c.onResize(fit); fit(); restoreSaved(); api.setTitle('白板');
    return { destroy() { saveNow(); c.destroy(); } };
  });
});
