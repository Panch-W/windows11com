/* OSSim 商店应用 · 数独 —— 生成器保证唯一解；四档难度 + 每日挑战；笔记、提示、撤销、错误高亮、计时、统计 */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
&{--cs:40px;--given:var(--fg);--user:var(--accent);--bad:#e5484d;--hl:color-mix(in srgb,var(--accent) 9%,var(--surface));--hl2:color-mix(in srgb,var(--accent) 24%,var(--surface));--selc:color-mix(in srgb,var(--accent) 34%,var(--surface))}
& .d-wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:10px 12px;gap:8px}
& .d-top,& .d-tools,& .d-pad{width:var(--gw,400px);max-width:100%;flex:none}
& .d-top{display:flex;align-items:center;gap:6px}
& .d-top .lvl{font-weight:700;white-space:nowrap}
& .d-top .meta{color:var(--fg2);font-size:12px;white-space:nowrap}
& .d-top .sp{flex:1}
& .d-top .tm{font-variant-numeric:tabular-nums;font-weight:600;min-width:44px;text-align:right}
& .d-gridbox{position:relative;flex:none}
& .d-grid{display:grid;grid-template-columns:repeat(9,var(--cs));grid-template-rows:repeat(9,var(--cs));background:var(--fg);gap:1px;border:2px solid var(--fg);border-radius:4px;overflow:hidden;touch-action:manipulation}
&[data-platform=mac] .d-grid,&[data-platform=ios] .d-grid,&[data-platform=android] .d-grid,&[data-platform=chrome] .d-grid,&[data-platform=gnome] .d-grid{border-radius:8px}
& .d-c{position:relative;background:var(--surface);display:flex;align-items:center;justify-content:center;font-size:calc(var(--cs) * .56);font-weight:500;color:var(--user);cursor:pointer;font-variant-numeric:tabular-nums}
& .d-c.g{color:var(--given);font-weight:700}
& .d-c.br{margin-right:1px}
& .d-c.bb{margin-bottom:1px}
& .d-c.h1{background:var(--hl)}
& .d-c.h2{background:var(--hl2)}
& .d-c.sel{background:var(--selc)}
& .d-c.cf{background:color-mix(in srgb,var(--bad) 18%,var(--surface))}
& .d-c.bad{color:var(--bad)}
& .d-c.hint{color:var(--ok)}
& .d-c.pop{animation:$K-pop2 .35s}
& .d-n{position:absolute;inset:1px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);font-size:calc(var(--cs) * .24);color:var(--fg2);font-weight:500;line-height:1}
& .d-n span{display:flex;align-items:center;justify-content:center}
& .d-n span.m{color:var(--accent);font-weight:800}
& .d-tools{display:flex;gap:6px}
& .d-tools .sa-btn{flex:1;flex-direction:column;height:auto;padding:5px 2px;gap:1px;font-size:12px}
& .d-tools .sa-btn svg{width:20px;height:20px}
& .d-tools .sa-btn .bd{position:absolute}
& .d-tools [data-a=notes].on b{color:var(--accent)}
& .d-pad{display:grid;grid-template-columns:repeat(9,1fr);gap:5px}
& .d-pad .sa-btn{height:auto;padding:4px 0 3px;flex-direction:column;gap:0;font-size:22px;font-weight:600;line-height:1.1}
& .d-pad .sa-btn small{font-size:10px;color:var(--fg3);font-weight:500}
& .d-pad .sa-btn.done{visibility:hidden}
& .d-gridbox .sa-cover{border-radius:8px}
& .d-stats{width:100%;border-collapse:collapse;color:var(--fg)}
& .d-stats td,& .d-stats th{padding:5px 4px;text-align:center;border-bottom:1px solid var(--line)}
& .d-stats th{color:var(--fg2);font-weight:500}
& .d-stats td:first-child{text-align:left}
& .d-gen{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:var(--fg2);background:var(--surface);z-index:5}
&.sa-short .d-tools .sa-btn{flex-direction:row;padding:4px 4px}
&.sa-short .d-tools .sa-btn svg{width:16px;height:16px}
&.sa-short .d-pad .sa-btn small{display:none}
@keyframes $K-pop2{0%{transform:scale(1)}40%{transform:scale(1.18)}100%{transform:scale(1)}}
`;
  const LV = [['easy', '简单', 38], ['mid', '中等', 32], ['hard', '困难', 27], ['expert', '专家', 23], ['daily', '每日挑战', 29]];
  const ROW = i => (i / 9) | 0, COL = i => i % 9, BOX = i => ((ROW(i) / 3) | 0) * 3 + ((COL(i) / 3) | 0);
  const PEERS = [];
  for (let i = 0; i < 81; i++) {
    const s = new Set();
    for (let j = 0; j < 81; j++) if (j !== i && (ROW(j) === ROW(i) || COL(j) === COL(i) || BOX(j) === BOX(i))) s.add(j);
    PEERS.push([...s]);
  }
  /* 位掩码回溯求解，返回解的个数（最多 limit 个）；out 收到第一个解 */
  function solve(g, limit, rnd, out) {
    const a = g.slice(), rows = new Uint16Array(9), cols = new Uint16Array(9), boxes = new Uint16Array(9);
    for (let i = 0; i < 81; i++) if (a[i]) { const b = 1 << a[i]; if ((rows[ROW(i)] | cols[COL(i)] | boxes[BOX(i)]) & b) return 0; rows[ROW(i)] |= b; cols[COL(i)] |= b; boxes[BOX(i)] |= b; }
    let count = 0;
    (function rec() {
      if (count >= limit) return;
      let best = -1, bm = 0, bc = 10;
      for (let i = 0; i < 81; i++) {
        if (a[i]) continue;
        const m = ~(rows[ROW(i)] | cols[COL(i)] | boxes[BOX(i)]) & 0x3fe;
        let n = 0; for (let x = m; x; x &= x - 1) n++;
        if (n < bc) { bc = n; best = i; bm = m; if (n <= 1) break; }
      }
      if (best < 0) { count++; if (out && count === 1) for (let i = 0; i < 81; i++) out[i] = a[i]; return; }
      if (!bc) return;
      const ds = []; for (let d = 1; d <= 9; d++) if (bm & (1 << d)) ds.push(d);
      if (rnd) for (let k = ds.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [ds[k], ds[j]] = [ds[j], ds[k]]; }
      const r = ROW(best), cc = COL(best), bx = BOX(best);
      for (const d of ds) {
        const b = 1 << d;
        a[best] = d; rows[r] |= b; cols[cc] |= b; boxes[bx] |= b;
        rec();
        a[best] = 0; rows[r] &= ~b; cols[cc] &= ~b; boxes[bx] &= ~b;
        if (count >= limit) return;
      }
    })();
    return count;
  }
  function generateOnce(target, rnd) {
    const sol = new Array(81).fill(0);
    solve(new Array(81).fill(0), 1, rnd, sol);
    const puz = sol.slice();
    const shuffle = arr => { for (let k = arr.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [arr[k], arr[j]] = [arr[j], arr[k]]; } return arr; };
    let clues = 81;
    /* 先按中心对称成对挖空，再逐格补挖，每一步都验证唯一解 */
    for (const i of shuffle([...Array(41).keys()])) {
      if (clues <= target) break;
      const j = 80 - i, a = puz[i], b = puz[j];
      puz[i] = 0; puz[j] = 0;
      if (solve(puz, 2) !== 1) { puz[i] = a; puz[j] = b; } else clues -= i === j ? 1 : 2;
    }
    for (const i of shuffle([...Array(81).keys()])) {
      if (clues <= target) break;
      if (!puz[i]) continue;
      const a = puz[i]; puz[i] = 0;
      if (solve(puz, 2) !== 1) puz[i] = a; else clues--;
    }
    return { puz, sol, clues };
  }
  function generate(target, rnd) {
    let best = null;
    const t0 = Date.now();
    for (let k = 0; k < 60; k++) {
      const r = generateOnce(target, rnd);
      if (!best || r.clues < best.clues) best = r;
      if (best.clues <= target || Date.now() - t0 > 700) break;
    }
    return best;
  }
  const IC = {
    undo: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 5 3.5 8.5 7 12"/><path d="M4 8.5h8a4.5 4.5 0 0 1 0 9H9"/></svg>',
    erase: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M8 4h9v12H8l-5-6z"/><path d="m10.5 7.5 4 5m0-5-4 5" stroke-linecap="round"/></svg>',
    notes: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="m12.5 3.5 4 4L8 16H4v-4z"/><path d="m11 5 4 4"/></svg>',
    hint: '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M10 2.5a5 5 0 0 0-3 9V14h6v-2.5a5 5 0 0 0-3-9z"/><path d="M7.5 17h5"/></svg>',
    pause: '<svg viewBox="0 0 16 16"><path d="M4.5 3h2.2v10H4.5zM9.3 3h2.2v10H9.3z" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 16 16"><path d="M5 3.2v9.6L12.6 8z" fill="currentColor"/></svg>',
    more: '<svg viewBox="0 0 16 16"><circle cx="3.5" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="12.5" cy="8" r="1.4" fill="currentColor"/></svg>'
  };
  const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

  K.app('sudoku', function (root, api) {
    const c = K.setup(root, api, 'sudoku', CSS);
    const st = api.store;
    const opt = Object.assign({ check: true, same: true, autoNotes: true }, st.get('opt', {}));
    const stats = st.get('stats', {}) || {};
    let cells = '';
    for (let i = 0; i < 81; i++) cells += '<div class="d-c' + (COL(i) === 2 || COL(i) === 5 ? ' br' : '') + (ROW(i) === 2 || ROW(i) === 5 ? ' bb' : '') + '" data-i="' + i + '"></div>';
    root.innerHTML = `<div class="d-wrap">
      <div class="d-top" data-r="top"><button class="sa-btn" data-a="newmenu" data-r="lvl" title="新游戏"><span class="lvl" data-r="lvlName">中等</span><svg viewBox="0 0 16 16" width="12" height="12"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>
        <span class="meta" data-r="meta"></span><span class="sp"></span><span class="tm" data-r="tm">00:00</span>
        <button class="sa-btn sa-ib ghost" data-a="pause" data-r="pbtn" title="暂停 (空格)">${IC.pause}</button><button class="sa-btn sa-ib ghost" data-a="more" title="更多">${IC.more}</button></div>
      <div class="d-gridbox"><div class="d-grid" data-r="grid">${cells}</div>
        <div class="sa-cover" hidden data-r="cover"><div class="sa-cover-card"><h2 data-r="ct"></h2><p data-r="cp"></p><div class="sa-row" data-r="cb"></div></div></div>
        <div class="d-gen" hidden data-r="gen">正在生成题目…</div></div>
      <div class="d-tools" data-r="tools"><button class="sa-btn ghost" data-a="undo" title="撤销 (Ctrl+Z)">${IC.undo}<span>撤销</span></button><button class="sa-btn ghost" data-a="erase" title="擦除 (Delete)">${IC.erase}<span>擦除</span></button>
        <button class="sa-btn ghost" data-a="notes" data-r="nbtn" title="笔记模式 (N)">${IC.notes}<span>笔记 <b data-r="nst">关</b></span></button><button class="sa-btn ghost" data-a="hint" title="提示 (H)">${IC.hint}<span data-r="hst">提示</span></button></div>
      <div class="d-pad" data-r="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => '<button class="sa-btn" data-d="' + d + '">' + d + '<small>9</small></button>').join('')}</div>
    </div>`;
    const R = {};
    c.$$('[data-r]').forEach(e => { R[e.dataset.r] = e; });
    const cellEls = c.$$('.d-c');

    let g = null, sel = 40, notesMode = false, paused = false, undoStack = [];
    /* g = { lv, date, puz:[81], sol:[81], val:[81], notes:[81 位掩码], time, mistakes, hints, done, hinted:[] } */
    const save = () => { if (g) st.set('game', g); };
    const lvName = lv => LV.find(l => l[0] === lv)[1];
    function startGame(lv) {
      R.gen.hidden = false; R.cover.hidden = true;
      setTimeout(() => {
        let rnd = Math.random, date = 0;
        if (lv === 'daily') { date = today(); rnd = c.u.rng(date * 7919 + 13); }
        const t = LV.find(l => l[0] === lv)[2];
        const { puz, sol } = generate(t, rnd);
        g = { lv, date, puz, sol, val: puz.slice(), notes: new Array(81).fill(0), time: 0, mistakes: 0, hints: 0, done: false, hinted: [] };
        const s = stats[lv] = stats[lv] || { played: 0, won: 0, best: 0, total: 0 };
        s.played++; st.set('stats', stats);
        undoStack = []; paused = false; notesMode = false;
        sel = g.puz.findIndex(v => !v);
        R.gen.hidden = true;
        save(); render();
      }, 30);
    }
    function conflicts() {
      const bad = new Set();
      for (let i = 0; i < 81; i++) { const v = g.val[i]; if (!v) continue; for (const j of PEERS[i]) if (g.val[j] === v) { bad.add(i); bad.add(j); } }
      return bad;
    }
    function render() {
      if (!g) return;
      const sv = g.val[sel], cf = opt.check ? conflicts() : new Set();
      const counts = new Array(10).fill(0);
      for (let i = 0; i < 81; i++) {
        const el = cellEls[i], v = g.val[i];
        if (v) counts[v]++;
        const peer = sel >= 0 && i !== sel && (ROW(i) === ROW(sel) || COL(i) === COL(sel) || BOX(i) === BOX(sel));
        el.className = 'd-c' + (COL(i) === 2 || COL(i) === 5 ? ' br' : '') + (ROW(i) === 2 || ROW(i) === 5 ? ' bb' : '') + (g.puz[i] ? ' g' : '') +
          (i === sel ? ' sel' : opt.same && sv && v === sv ? ' h2' : peer ? ' h1' : '') + (cf.has(i) && !g.puz[i] ? ' cf' : '') +
          (!g.puz[i] && v && opt.check && v !== g.sol[i] ? ' bad' : '') + (g.hinted.indexOf(i) >= 0 ? ' hint' : '');
        if (paused) { el.innerHTML = ''; continue; }
        if (v) el.textContent = v;
        else if (g.notes[i]) {
          let h = '<div class="d-n">';
          for (let d = 1; d <= 9; d++) h += '<span' + (opt.same && sv === d ? ' class="m"' : '') + '>' + (g.notes[i] & (1 << d) ? d : '') + '</span>';
          el.innerHTML = h + '</div>';
        } else el.textContent = '';
      }
      c.$$('.d-pad [data-d]').forEach(b => { const d = +b.dataset.d, left = 9 - counts[d]; b.lastChild.textContent = left; b.classList.toggle('done', left <= 0); });
      R.lvlName.textContent = lvName(g.lv) + (g.lv === 'daily' ? ' ' + String(g.date).slice(4, 6) + '/' + String(g.date).slice(6) : '');
      R.meta.textContent = '错误 ' + g.mistakes + (g.hints ? ' · 提示 ' + g.hints : '');
      R.tm.textContent = c.fmtTime(g.time);
      R.nst.textContent = notesMode ? '开' : '关';
      R.nbtn.classList.toggle('on', notesMode);
      R.pbtn.innerHTML = paused ? IC.play : IC.pause;
    }
    function layout() {
      const W = root.clientWidth, H = root.clientHeight; if (!W || !H) return;
      const used = R.top.offsetHeight + R.tools.offsetHeight + R.pad.offsetHeight + 20 + 24 + 4;
      const gw = Math.max(180, Math.min(W - 24, H - used, 560));
      const cs = Math.floor((gw - 4 - 8 - 2) / 9);
      root.style.setProperty('--cs', cs + 'px');
      root.style.setProperty('--gw', (cs * 9 + 4 + 8 + 2) + 'px');
    }
    function push(i) { undoStack.push({ i, val: g.val.slice(), notes: g.notes.slice() }); if (undoStack.length > 200) undoStack.shift(); }
    function input(d) {
      if (!g || g.done || paused || sel < 0 || g.puz[sel] || g.hinted.indexOf(sel) >= 0) return;
      if (notesMode) {
        if (g.val[sel]) return;
        push(sel); g.notes[sel] ^= 1 << d;
      } else {
        push(sel);
        if (g.val[sel] === d) g.val[sel] = 0;
        else {
          g.val[sel] = d; g.notes[sel] = 0;
          if (d !== g.sol[sel]) { g.mistakes++; if (!opt.check) {} }
          else if (opt.autoNotes) PEERS[sel].forEach(j => { g.notes[j] &= ~(1 << d); });
          const el = cellEls[sel]; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
        }
      }
      save(); render(); checkWin();
    }
    function erase() {
      if (!g || g.done || paused || sel < 0 || g.puz[sel] || g.hinted.indexOf(sel) >= 0) return;
      if (!g.val[sel] && !g.notes[sel]) return;
      push(sel); g.val[sel] = 0; g.notes[sel] = 0; save(); render();
    }
    function undo() {
      if (!g || g.done || paused) return;
      const u = undoStack.pop(); if (!u) { c.toast('没有可以撤销的操作'); return; }
      g.val = u.val; g.notes = u.notes; sel = u.i; save(); render();
    }
    function hint() {
      if (!g || g.done || paused) return;
      let i = sel >= 0 && !g.puz[sel] && g.val[sel] !== g.sol[sel] ? sel : -1;
      if (i < 0) { const c2 = []; for (let k = 0; k < 81; k++) if (g.val[k] !== g.sol[k]) c2.push(k); if (!c2.length) return; i = c2[Math.floor(Math.random() * c2.length)]; }
      push(i);
      g.val[i] = g.sol[i]; g.notes[i] = 0; g.hints++; g.hinted.push(i); sel = i;
      PEERS[i].forEach(j => { g.notes[j] &= ~(1 << g.sol[i]); });
      save(); render(); checkWin();
    }
    function checkWin() {
      if (g.val.some((v, i) => v !== g.sol[i])) return;
      g.done = true;
      const s = stats[g.lv] = stats[g.lv] || { played: 1, won: 0, best: 0, total: 0 };
      s.won++; s.total += g.time;
      const nb = !s.best || g.time < s.best;
      if (nb) s.best = g.time;
      if (g.lv === 'daily') { const dd = st.get('daily', []) || []; if (dd.indexOf(g.date) < 0) dd.push(g.date); st.set('daily', dd.slice(-400)); }
      st.set('stats', stats); save();
      setTimeout(() => cover('win', nb), 380);
      render();
    }
    function cover(kind, nb) {
      let t, p, b;
      if (kind === 'pause') { t = '已暂停'; p = lvName(g.lv) + ' · 用时 ' + c.fmtTime(g.time); b = [['resume', '继续', 1]]; }
      else { t = '完成！'; p = lvName(g.lv) + ' · 用时 ' + c.fmtTime(g.time) + (nb ? '　<b style="color:var(--accent)">最佳纪录！</b>' : '') + '<br>错误 ' + g.mistakes + ' 次 · 提示 ' + g.hints + ' 次'; b = [['newmenu', '新游戏', 1]]; }
      R.ct.textContent = t; R.cp.innerHTML = p;
      R.cb.innerHTML = b.map(x => '<button class="sa-btn' + (x[2] ? ' pri' : '') + '" data-a="' + x[0] + '">' + x[1] + '</button>').join('');
      R.cover.hidden = false;
    }
    function togglePause() {
      if (!g || g.done) return;
      paused = !paused;
      if (paused) cover('pause'); else R.cover.hidden = true;
      render();
    }
    async function newMenu(el) {
      const dd = st.get('daily', []) || [];
      const items = LV.map(l => ({ label: l[1] + (l[0] === 'daily' && dd.indexOf(today()) >= 0 ? '（今日已完成）' : ''), value: l[0] }));
      const v = await c.menu(el, items);
      if (!v) return;
      if (g && !g.done && g.val.some((x, i) => x && !g.puz[i]) && !(await c.confirm('开始新游戏？', '开始', false, '当前题目的进度将会丢失。'))) return;
      startGame(v);
    }
    async function more(el) {
      const ck = b => (b ? '✓ ' : '　');
      const v = await c.menu(el, [{ label: ck(opt.check) + '自动检查错误', value: 'check' }, { label: ck(opt.same) + '高亮相同数字', value: 'same' }, { label: ck(opt.autoNotes) + '填数后自动清除笔记', value: 'autoNotes' }, '-',
        { label: '重新开始本题', value: 'restart' }, { label: '统计', value: 'stats' }, { label: '玩法说明', value: 'help' }]);
      if (!v) return;
      if (v in opt) { opt[v] = !opt[v]; st.set('opt', opt); render(); }
      else if (v === 'restart') { if (await c.confirm('清空本题所有填写？', '重新开始', true)) { g.val = g.puz.slice(); g.notes.fill(0); g.time = 0; g.mistakes = 0; g.hints = 0; g.hinted = []; g.done = false; undoStack = []; paused = false; R.cover.hidden = true; save(); render(); } }
      else if (v === 'stats') {
        const dd = st.get('daily', []) || [];
        const rows = LV.map(l => { const s = stats[l[0]] || { played: 0, won: 0, best: 0, total: 0 }; return '<tr><td>' + l[1] + '</td><td>' + s.played + '</td><td>' + s.won + '</td><td>' + (s.best ? c.fmtTime(s.best) : '—') + '</td><td>' + (s.won ? c.fmtTime(s.total / s.won) : '—') + '</td></tr>'; }).join('');
        c.dialog({ title: '统计', html: '<table class="d-stats"><tr><th>难度</th><th>开局</th><th>完成</th><th>最佳</th><th>平均</th></tr>' + rows + '</table><p>已完成每日挑战 ' + dd.length + ' 天</p>' });
      } else if (v === 'help') c.dialog({ title: '玩法说明', html: '在空格中填入 1–9，使每一行、每一列和每个 3×3 宫内的数字都不重复。每道题都只有唯一解。<br><br>点击格子后用下方数字键或键盘输入；<b>笔记模式</b>下输入的是候选数。提示会直接填出所选格（或随机一格）的正确答案。<br><br>键盘：<span class="sa-kbd">方向键</span> 移动　<span class="sa-kbd">1–9</span> 填数　<span class="sa-kbd">Shift+数字</span> 笔记　<span class="sa-kbd">Delete</span> 擦除　<span class="sa-kbd">N</span> 笔记模式　<span class="sa-kbd">H</span> 提示　<span class="sa-kbd">Ctrl+Z</span> 撤销　<span class="sa-kbd">空格</span> 暂停' });
    }

    c.on(R.grid, 'pointerdown', '.d-c', (e, el) => { if (paused) return; sel = +el.dataset.i; render(); });
    c.on(R.pad, 'click', '[data-d]', (e, el) => input(+el.dataset.d));
    c.on(root, 'click', '[data-a]', (e, el) => {
      const a = el.dataset.a;
      if (a === 'undo') undo(); else if (a === 'erase') erase(); else if (a === 'hint') hint();
      else if (a === 'notes') { notesMode = !notesMode; render(); }
      else if (a === 'pause' || a === 'resume') togglePause();
      else if (a === 'newmenu') newMenu(el.closest('.sa-cover') ? R.lvl : el);
      else if (a === 'more') more(el);
    });
    c.onKey(e => {
      if (c.typing(e) || !g) return;
      const k = e.key;
      if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) { e.preventDefault(); undo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const mv = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[k];
      const dg = /^Digit([1-9])$/.exec(e.code) || /^Numpad([1-9])$/.exec(e.code);
      if (mv != null) {
        e.preventDefault(); if (paused) return;
        if (sel < 0) sel = 40;
        else if (k === 'ArrowLeft') sel = ROW(sel) * 9 + (COL(sel) + 8) % 9;
        else if (k === 'ArrowRight') sel = ROW(sel) * 9 + (COL(sel) + 1) % 9;
        else sel = (sel + mv + 81) % 81;
        render();
      } else if (dg || /^[1-9]$/.test(k)) {
        e.preventDefault();
        const d = dg ? +dg[1] : +k;
        if (e.shiftKey && !notesMode) { notesMode = true; input(d); notesMode = false; render(); } else input(d);
      } else if (k === 'Backspace' || k === 'Delete' || k === '0') { e.preventDefault(); erase(); }
      else if (k === 'n' || k === 'N') { notesMode = !notesMode; render(); }
      else if (k === 'h' || k === 'H') hint();
      else if (k === ' ' || k === 'p' || k === 'P' || (k === 'Escape' && paused)) { e.preventDefault(); togglePause(); }
    });
    c.interval(() => { if (g && !g.done && !paused && R.gen.hidden) { g.time++; R.tm.textContent = c.fmtTime(g.time); if (g.time % 5 === 0) save(); } }, 1000);
    c.listen(document, 'visibilitychange', () => { if (document.hidden && g && !g.done && !paused) togglePause(); });
    c.onResize(layout);

    const sv = st.get('game');
    if (sv && Array.isArray(sv.puz) && sv.puz.length === 81 && Array.isArray(sv.sol)) {
      g = Object.assign({ hinted: [], hints: 0, mistakes: 0, time: 0 }, sv);
      sel = g.puz.findIndex(v => !v);
      layout();
      if (g.done) { render(); cover('win', false); }
      else if (g.val.some((x, i) => x && !g.puz[i])) { paused = true; cover('pause'); render(); }
      else render();
    } else { layout(); startGame('mid'); }
    return c.done({ destroy() { save(); } });
  });
});
