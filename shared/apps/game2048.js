/* OSSim 商店应用 · 2048 —— 滑动合并数字（3×3 ~ 6×6，撤销、暂停、计时、最佳成绩、统计） */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
&{--tr:6px;--board:#d3c9bd;--cell:#e6dfd6}
&.sa-dark{--board:#36332f;--cell:#45413b}
&[data-platform=mac],&[data-platform=ios],&[data-platform=gnome]{--tr:8px}
&[data-platform=android],&[data-platform=chrome]{--tr:12px}
&[data-platform=win]{--tr:4px}
&[data-platform=xp],&[data-platform=win7]{--tr:3px}
& .g-wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:12px 14px;gap:9px;overflow:hidden}
& .g-head,& .g-tools,& .g-info{width:100%;max-width:var(--bw,400px);display:flex;align-items:center;gap:6px;flex:none}
& .g-logo{font-size:36px;font-weight:800;letter-spacing:-1px;line-height:1;color:var(--fg)}
& .g-scores{margin-left:auto;display:flex;gap:6px}
& .g-sc{position:relative;min-width:66px;padding:4px 10px 5px;border-radius:var(--tr);background:var(--board);text-align:center;line-height:1.15}
& .g-sc small{display:block;font-size:11px;color:var(--fg2);font-weight:600}
& .g-sc b{display:block;font-size:19px;font-weight:800}
& .g-plus{position:absolute;left:0;right:0;top:4px;font-style:normal;font-weight:800;color:var(--accent);pointer-events:none;opacity:0}
& .g-plus.go{animation:$K-plus .7s ease-out}
& .g-tools .sa-select{margin-left:auto}
& .g-info{justify-content:space-between;color:var(--fg2);font-size:12px}
& .g-board{position:relative;width:var(--bw,400px);height:var(--bw,400px);flex:none;border-radius:calc(var(--tr) + 2px);background:var(--board);touch-action:none;cursor:grab}
& .g-cell{position:absolute;border-radius:var(--tr);background:var(--cell)}
& .g-tile{position:absolute;left:0;top:0;transition:transform .1s ease-in-out;will-change:transform;z-index:2}
& .g-tile .in{width:100%;height:100%;display:flex;align-items:center;justify-content:center;border-radius:var(--tr);background:var(--tc);color:var(--tf);font-weight:800;font-variant-numeric:tabular-nums;letter-spacing:-.5px}
&[data-platform=xp] .g-tile .in,&[data-platform=win7] .g-tile .in{box-shadow:inset 0 -3px 0 rgba(0,0,0,.14),inset 0 2px 0 rgba(255,255,255,.35)}
& .g-tile.big .in{box-shadow:0 0 18px 2px color-mix(in srgb,var(--tc) 55%,transparent)}
& .g-tile.new .in{animation:$K-appear .16s ease .09s backwards}
& .g-tile.mg{z-index:3}
& .g-tile.mg .in{animation:$K-merge .18s ease .09s backwards}
& .g-board.nt .g-tile{transition:none}
& .g-board .sa-cover{border-radius:inherit}
& .g-cover-best{color:var(--accent);font-weight:700}
& .g-foot{flex:none;color:var(--fg3);font-size:12px;text-align:center}
&.sa-tiny .g-foot,&.sa-tiny .g-info{display:none}
&.sa-xs .g-logo{font-size:28px}
&.sa-xs .g-sc{min-width:56px;padding:3px 7px}
& .g-stat{display:grid;grid-template-columns:1fr auto;gap:6px 16px;color:var(--fg)}
& .g-stat span:nth-child(odd){color:var(--fg2)}
@keyframes $K-appear{from{transform:scale(0);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes $K-merge{0%{transform:scale(0)}55%{transform:scale(1.18)}100%{transform:scale(1)}}
@keyframes $K-plus{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-34px)}}
`;
  const PAL_L = { 2: ['#f2ede6', '#6b5f53'], 4: ['#ece0c8', '#6b5f53'], 8: ['#ffb870', '#fff'], 16: ['#ff9152', '#fff'], 32: ['#ff6f61', '#fff'], 64: ['#f2545b', '#fff'],
    128: ['#f7c948', '#fff'], 256: ['#f0b429', '#fff'], 512: ['#8bd17c', '#fff'], 1024: ['#4fc1a6', '#fff'], 2048: ['#3aa3e0', '#fff'], 4096: ['#7b6cf6', '#fff'], 8192: ['#c45bd8', '#fff'] };
  const PAL_D = { 2: ['#5a544c', '#f1ece4'], 4: ['#6b6153', '#f6efe2'] };
  const pal = (v, dark) => (dark && PAL_D[v]) || PAL_L[v] || ['#2f2f3a', '#fff'];
  const TARGET = { 3: 512, 4: 2048, 5: 4096, 6: 8192 };
  const IC = {
    pause: '<svg viewBox="0 0 16 16"><path d="M4.5 3h2.2v10H4.5zM9.3 3h2.2v10H9.3z" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 16 16"><path d="M5 3.2v9.6L12.6 8z" fill="currentColor"/></svg>',
    more: '<svg viewBox="0 0 16 16"><circle cx="3.5" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="12.5" cy="8" r="1.4" fill="currentColor"/></svg>'
  };

  K.app('game2048', function (root, api) {
    const c = K.setup(root, api, 'game2048', CSS);
    const st = api.store;
    root.innerHTML = `<div class="g-wrap" data-r="wrap">
      <div class="g-head" data-r="head"><div class="g-logo">2048</div>
        <div class="g-scores"><div class="g-sc"><small>分数</small><b data-r="score">0</b><i class="g-plus" data-r="plus"></i></div><div class="g-sc"><small>最佳</small><b data-r="best">0</b></div></div></div>
      <div class="g-tools" data-r="tools">
        <button class="sa-btn pri" data-a="new">新游戏</button>
        <button class="sa-btn" data-a="undo" title="撤销 (Ctrl+Z / U)">撤销</button>
        <button class="sa-btn sa-ib" data-a="pause" data-r="pbtn" title="暂停 (P / 空格)">${IC.pause}</button>
        <select class="sa-select" data-r="size" title="棋盘大小"><option value="3">3×3</option><option value="4">4×4</option><option value="5">5×5</option><option value="6">6×6</option></select>
        <button class="sa-btn sa-ib ghost" data-a="more" title="更多">${IC.more}</button>
      </div>
      <div class="g-info" data-r="info"><span data-r="target"></span><span data-r="meta"></span></div>
      <div class="g-board" data-r="board"><div data-r="cells"></div><div data-r="layer"></div>
        <div class="sa-cover" hidden data-r="cover"><div class="sa-cover-card"><h2 data-r="ct"></h2><p data-r="cp"></p><div class="sa-row" data-r="cb"></div></div></div></div>
      <div class="g-foot" data-r="foot">方向键 / WASD，或在棋盘上滑动 · 相同数字相撞合并</div></div>`;
    const R = {};
    c.$$('[data-r]').forEach(e => { R[e.dataset.r] = e; });

    let n = 4, grid = [], seq = 0, score = 0, moves = 0, time = 0, won = false, keep = false, over = false, paused = false, started = false;
    let hist = [], cover = null;
    const els = new Map();
    const geo = { gap: 8, cell: 80 };
    const best = st.get('best', {}) || {};
    const stats = Object.assign({ played: 0, wins: 0, max: 0 }, st.get('stats', {}));

    const blank = () => Array.from({ length: n }, () => Array(n).fill(null));
    const cellsOf = () => grid.map(row => row.map(t => (t ? t.v : 0)));
    function fromCells(cells) { grid = cells.map((row, r) => row.map((v, col) => (v ? { id: ++seq, v, r, c: col } : null))); }
    function empties() { const a = []; for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) if (!grid[r][col]) a.push([r, col]); return a; }
    function addRandom() {
      const e = empties(); if (!e.length) return;
      const [r, col] = e[Math.floor(Math.random() * e.length)];
      grid[r][col] = { id: ++seq, v: Math.random() < 0.9 ? 2 : 4, r, c: col, nw: true };
    }
    function maxTile() { let m = 0; grid.forEach(row => row.forEach(t => { if (t && t.v > m) m = t.v; })); return m; }
    function canMove() {
      for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) {
        const t = grid[r][col]; if (!t) return true;
        if (col + 1 < n && grid[r][col + 1] && grid[r][col + 1].v === t.v) return true;
        if (r + 1 < n && grid[r + 1][col] && grid[r + 1][col].v === t.v) return true;
      }
      return false;
    }
    function save() { st.set('game', { n, cells: cellsOf(), score, moves, time, won, keep, over }); }
    function hud() {
      R.score.textContent = score;
      R.best.textContent = Math.max(best[n] || 0, score);
      R.target.textContent = '目标 ' + TARGET[n] + (won ? ' ✓' : '');
      R.meta.textContent = '步数 ' + moves + ' · 用时 ' + c.fmtTime(time);
      R.size.value = String(n);
      R.pbtn.innerHTML = paused ? IC.play : IC.pause;
      R.pbtn.title = paused ? '继续 (P / 空格)' : '暂停 (P / 空格)';
    }
    const pos = (r, col) => 'translate(' + (geo.gap + col * (geo.cell + geo.gap)) + 'px,' + (geo.gap + r * (geo.cell + geo.gap)) + 'px)';
    function paint(el, v) {
      const p = pal(v, c.dark());
      el.style.setProperty('--tc', p[0]); el.style.setProperty('--tf', p[1]);
      const d = String(v).length, in_ = el.firstChild;
      in_.style.fontSize = Math.round(geo.cell * (d <= 2 ? 0.46 : d === 3 ? 0.38 : d === 4 ? 0.3 : 0.24)) + 'px';
      in_.textContent = v;
      el.classList.toggle('big', v >= 128);
      el.style.width = el.style.height = geo.cell + 'px';
    }
    function render(dying) {
      const live = new Set();
      for (let r = 0; r < n; r++) for (let col = 0; col < n; col++) {
        const t = grid[r][col]; if (!t) continue;
        live.add(t.id);
        let el = els.get(t.id);
        if (!el) {
          el = document.createElement('div');
          el.className = 'g-tile' + (t.mg ? ' mg' : t.nw ? ' new' : '');
          el.innerHTML = '<div class="in"></div>';
          paint(el, t.v);
          el.style.transform = pos(r, col);
          R.layer.appendChild(el); els.set(t.id, el);
        } else el.style.transform = pos(r, col);
        t.mg = t.nw = false;
      }
      (dying || []).forEach(d => {
        const el = els.get(d.id); if (!el) return;
        els.delete(d.id); el.style.zIndex = 1; el.style.transform = pos(d.r, d.c);
        setTimeout(() => el.remove(), 120);
      });
      els.forEach((el, id) => { if (!live.has(id)) { el.remove(); els.delete(id); } });
    }
    function layout() {
      const W = root.clientWidth, H = root.clientHeight; if (!W || !H) return;
      const used = R.head.offsetHeight + R.tools.offsetHeight + (R.info.offsetHeight || 0) + (R.foot.offsetHeight || 0);
      const vis = [R.info, R.foot].filter(e => e.offsetHeight).length;
      const bw = Math.max(150, Math.floor(Math.min(W - 28, H - used - 24 - 9 * (2 + vis), 600)));
      root.style.setProperty('--bw', bw + 'px');
      geo.gap = Math.max(4, Math.round(bw * (n <= 4 ? 0.03 : 0.022)));
      geo.cell = (bw - geo.gap * (n + 1)) / n;
      let h = '';
      for (let r = 0; r < n; r++) for (let col = 0; col < n; col++)
        h += '<div class="g-cell" style="width:' + geo.cell + 'px;height:' + geo.cell + 'px;transform:' + pos(r, col) + '"></div>';
      R.cells.innerHTML = h;
      R.board.classList.add('nt');
      els.forEach(el => el.remove()); els.clear();
      render();
      void R.board.offsetWidth; R.board.classList.remove('nt');
    }
    function showCover(kind) {
      cover = kind;
      const nb = score >= (best[n] || 0) && score > 0;
      const T = {
        win: ['你赢了！', '合成了 ' + TARGET[n] + '，得分 ' + score, [['keep', '继续挑战', 1], ['new', '新游戏']]],
        over: ['游戏结束', '得分 ' + score + (nb ? '　<span class="g-cover-best">新纪录！</span>' : '') + '<br>最大方块 ' + maxTile() + ' · ' + moves + ' 步', [['new', '再来一局', 1], ['undo', '撤销一步']]],
        pause: ['已暂停', '得分 ' + score + ' · 用时 ' + c.fmtTime(time), [['resume', '继续', 1], ['new', '新游戏']]]
      }[kind];
      R.ct.textContent = T[0]; R.cp.innerHTML = T[1];
      R.cb.innerHTML = T[2].map(b => '<button class="sa-btn' + (b[2] ? ' pri' : '') + '" data-a="' + b[0] + '">' + b[1] + '</button>').join('');
      R.cover.hidden = false;
    }
    function hideCover() { cover = null; R.cover.hidden = true; }
    function newGame(size) {
      if (moves > 0 && !over) stats.played++;
      if (size) n = size;
      grid = blank(); score = 0; moves = 0; time = 0; won = false; keep = false; over = false; paused = false; started = false; hist = [];
      addRandom(); addRandom();
      st.set('stats', stats); hideCover(); layout(); hud(); save();
    }
    async function askNew(size) {
      if (moves > 0 && !over && !(await c.confirm('开始新游戏？', '新游戏', false, '当前这局的进度将会丢失。'))) { hud(); return; }
      newGame(size);
    }
    const DIRS = [[-1, 0], [0, 1], [1, 0], [0, -1]];
    function move(dir) {
      if (over || paused || cover) return;
      const [vr, vc] = DIRS[dir];
      const rs = [...Array(n).keys()], cs = [...Array(n).keys()];
      if (vr === 1) rs.reverse();
      if (vc === 1) cs.reverse();
      const snap = { cells: cellsOf(), score, moves, won, keep };
      let moved = false, gained = 0;
      const merged = new Set(), dying = [];
      for (const r of rs) for (const col of cs) {
        const t = grid[r][col]; if (!t) continue;
        let nr = r, nc = col;
        for (;;) {
          const tr = nr + vr, tc = nc + vc;
          if (tr < 0 || tc < 0 || tr >= n || tc >= n || grid[tr][tc]) break;
          nr = tr; nc = tc;
        }
        const tr = nr + vr, tc = nc + vc;
        const o = tr >= 0 && tc >= 0 && tr < n && tc < n ? grid[tr][tc] : null;
        if (o && o.v === t.v && !merged.has(o.id)) {
          grid[r][col] = null;
          const nt = { id: ++seq, v: t.v * 2, r: tr, c: tc, mg: true };
          grid[tr][tc] = nt; merged.add(nt.id);
          dying.push({ id: t.id, r: tr, c: tc }, { id: o.id, r: tr, c: tc });
          gained += nt.v; moved = true;
        } else if (nr !== r || nc !== col) {
          grid[r][col] = null; grid[nr][nc] = t; t.r = nr; t.c = nc; moved = true;
        }
      }
      if (!moved) return;
      hist.push(snap); if (hist.length > 60) hist.shift();
      score += gained; moves++; started = true;
      addRandom(); render(dying);
      if (gained) { R.plus.textContent = '+' + gained; R.plus.classList.remove('go'); void R.plus.offsetWidth; R.plus.classList.add('go'); }
      if (score > (best[n] || 0)) { best[n] = score; st.set('best', best); }
      const mt = maxTile();
      if (mt > stats.max) { stats.max = mt; st.set('stats', stats); }
      if (!won && mt >= TARGET[n]) { won = true; stats.wins++; st.set('stats', stats); setTimeout(() => showCover('win'), 320); }
      else if (!canMove()) { over = true; stats.played++; st.set('stats', stats); setTimeout(() => { if (over) showCover('over'); }, 420); }
      hud(); save();
    }
    function undo() {
      if (paused) return;
      const s = hist.pop();
      if (!s) { c.toast('没有可以撤销的步骤'); return; }
      if (over) stats.played = Math.max(0, stats.played - 1);
      fromCells(s.cells); score = s.score; moves = s.moves; won = s.won; keep = s.keep; over = false;
      hideCover(); layout(); hud(); save();
    }
    function togglePause() {
      if (over || cover === 'win') return;
      paused = !paused;
      if (paused) showCover('pause'); else hideCover();
      hud();
    }

    c.on(root, 'click', '[data-a]', (e, el) => {
      const a = el.dataset.a;
      if (a === 'new') { if (cover === 'over' || cover === 'win') newGame(); else askNew(); }
      else if (a === 'undo') undo();
      else if (a === 'pause' || a === 'resume') togglePause();
      else if (a === 'keep') { keep = true; hideCover(); save(); }
      else if (a === 'more') more(el);
    });
    c.listen(R.size, 'change', () => askNew(+R.size.value));
    async function more(el) {
      const v = await c.menu(el, [{ label: '统计', value: 'stats' }, { label: '玩法说明', value: 'help' }, '-', { label: '重置最佳成绩', value: 'reset', danger: true }]);
      if (v === 'stats') {
        const rows = [['已完成局数', stats.played], ['达成目标次数', stats.wins], ['最大方块', stats.max || '—']]
          .concat([3, 4, 5, 6].map(k => [k + '×' + k + ' 最佳', best[k] || '—']));
        c.dialog({ title: '统计', html: '<div class="g-stat">' + rows.map(r => '<span>' + r[0] + '</span><b>' + r[1] + '</b>').join('') + '</div>' });
      } else if (v === 'help') {
        c.dialog({ title: '玩法说明', html: '用方向键、WASD 或在棋盘上滑动，让所有方块向一个方向移动。两个数字相同的方块相撞会合并成它们的和。<br><br>每走一步会随机出现一个 2 或 4。合成目标数字即为胜利，之后可以继续挑战更高分；棋盘填满且无法合并时游戏结束。<br><br>快捷键：<span class="sa-kbd">Ctrl+Z</span>/<span class="sa-kbd">U</span> 撤销　<span class="sa-kbd">P</span> 暂停　<span class="sa-kbd">N</span> 新游戏' });
      } else if (v === 'reset') {
        if (await c.confirm('重置所有棋盘的最佳成绩？', '重置', true)) { Object.keys(best).forEach(k => delete best[k]); st.set('best', best); hud(); c.toast('最佳成绩已重置'); }
      }
    }

    const KEYS = { ArrowUp: 0, w: 0, W: 0, ArrowRight: 1, d: 1, D: 1, ArrowDown: 2, s: 2, S: 2, ArrowLeft: 3, a: 3, A: 3 };
    c.onKey(e => {
      if (c.typing(e)) return;
      const k = e.key;
      if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) { e.preventDefault(); undo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (k in KEYS) { e.preventDefault(); move(KEYS[k]); }
      else if (k === 'p' || k === 'P' || k === ' ' || k === 'Escape') { e.preventDefault(); togglePause(); }
      else if (k === 'u' || k === 'U') undo();
      else if (k === 'n' || k === 'N' || k === 'r' || k === 'R') { if (cover && cover !== 'pause') newGame(); else askNew(); }
      else if (k === 'Enter' && cover) { e.preventDefault(); const b = R.cb.querySelector('.pri'); b && b.click(); }
    });
    let sw = null;
    c.listen(R.board, 'pointerdown', e => {
      if (e.target.closest('.sa-cover')) return;
      sw = { x: e.clientX, y: e.clientY, id: e.pointerId };
      try { R.board.setPointerCapture(e.pointerId); } catch (er) {}
    });
    c.listen(R.board, 'pointerup', e => {
      if (!sw || sw.id !== e.pointerId) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
      move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0));
    });
    c.listen(R.board, 'pointercancel', () => { sw = null; });
    c.interval(() => {
      if (started && !paused && !over && !cover) { time++; hud(); if (time % 5 === 0) save(); }
    }, 1000);
    c.onResize(layout);
    c.onTheme(() => els.forEach((el, id) => { for (const row of grid) for (const t of row) if (t && t.id === id) paint(el, t.v); }));

    const sv = st.get('game');
    if (sv && TARGET[sv.n] && Array.isArray(sv.cells) && sv.cells.length === sv.n) {
      n = sv.n; fromCells(sv.cells); score = sv.score || 0; moves = sv.moves || 0; time = sv.time || 0;
      won = !!sv.won; keep = !!sv.keep; over = !!sv.over; started = moves > 0;
      layout(); hud();
      if (over) showCover('over');
      else if (won && !keep) showCover('win');
      else if (moves > 0) { paused = true; showCover('pause'); hud(); }
    } else newGame(4);

    return c.done({ destroy() { if (!over) save(); } });
  });
});
