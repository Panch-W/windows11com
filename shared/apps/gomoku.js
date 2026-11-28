/* OSSim 商店应用 · 五子棋 —— 15 路棋盘，人机（简单/中等/困难）或双人对弈，悔棋、计时、手数、战绩统计（无禁手） */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
& .k-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:10px 12px;gap:8px}
& .k-top{display:flex;align-items:center;gap:8px;flex:none;min-height:var(--bh)}
& .k-status{flex:1;min-width:0;display:flex;align-items:center;gap:8px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
& .k-stone{width:16px;height:16px;border-radius:50%;flex:none;box-shadow:0 1px 2px rgba(0,0,0,.4)}
& .k-stone.b{background:radial-gradient(circle at 35% 30%,#666,#111 60%)}
& .k-stone.w{background:radial-gradient(circle at 35% 30%,#fff,#d6d6d6 70%)}
& .k-think{width:14px;height:14px;border-radius:50%;border:2px solid var(--fg3);border-top-color:var(--accent);animation:$K-spin .8s linear infinite;flex:none}
& .k-time{color:var(--fg2);font-variant-numeric:tabular-nums;font-size:12px}
& .k-tools{display:flex;gap:6px;flex:none;flex-wrap:wrap;align-items:center}
& .k-tools .sa-select{flex:1 1 84px;max-width:150px}
& .k-tools .sp{flex:1}
& .k-area{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
& .k-box{position:relative;touch-action:none;border-radius:6px;box-shadow:0 4px 18px rgba(0,0,0,.22)}
& .k-box canvas{display:block;border-radius:6px;cursor:pointer}
& .k-box .sa-cover{border-radius:6px}
& .k-stats{width:100%;border-collapse:collapse;color:var(--fg)}
& .k-stats td,& .k-stats th{padding:5px 6px;text-align:center;border-bottom:1px solid var(--line)}
& .k-stats th{color:var(--fg2);font-weight:500}
& .k-stats td:first-child{text-align:left}
&.sa-xs .k-tools .sa-btn{padding:0 9px}
@keyframes $K-spin{to{transform:rotate(360deg)}}
`;
  const NN = 15, SZ = NN * NN;
  const SC = [0, 4, 20, 120, 200, 1200, 1500, 10000, 100000];
  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const DIFF = [['easy', '简单'], ['mid', '中等'], ['hard', '困难']];
  const COLS = 'ABCDEFGHJKLMNOP';
  let TABLE = null;
  /* 9 格窗口（中心为己方）形状表：3^8 种组合 → 0 无 1 单子 2 眠二 3 活二 4 眠三 5 活三 6 冲四 7 活四 8 成五 */
  function buildTable() {
    TABLE = new Uint8Array(6561);
    const cnt = (w, ch) => w.split(ch).length - 1;
    for (let idx = 0; idx < 6561; idx++) {
      let s = '', x = idx;
      for (let i = 0; i < 8; i++) { s += x % 3; x = Math.floor(x / 3); }
      s = s.slice(0, 4) + '1' + s.slice(4);
      const has = (len, f) => { for (let a = 5 - len; a <= 4; a++) { if (a < 0 || a + len > 9) continue; if (f(s.substr(a, len))) return true; } return false; };
      const live = k => w => w[0] === '0' && w[5] === '0' && cnt(w.slice(1, 5), '1') === k && cnt(w.slice(1, 5), '2') === 0;
      let r = 0;
      if (has(5, w => w === '11111')) r = 8;
      else if (has(6, w => w === '011110')) r = 7;
      else if (has(5, w => cnt(w, '1') === 4 && cnt(w, '2') === 0)) r = 6;
      else if (has(6, live(3))) r = 5;
      else if (has(5, w => cnt(w, '1') === 3 && cnt(w, '2') === 0)) r = 4;
      else if (has(6, live(2))) r = 3;
      else if (has(5, w => cnt(w, '1') === 2 && cnt(w, '2') === 0)) r = 2;
      else if (has(5, w => cnt(w, '2') === 0)) r = 1;
      TABLE[idx] = r;
    }
  }
  function shape(b, x, y, dx, dy, c) {
    let idx = 0, m = 1;
    for (let k = -4; k <= 4; k++) {
      if (!k) continue;
      const xx = x + k * dx, yy = y + k * dy;
      let v;
      if (xx < 0 || yy < 0 || xx >= NN || yy >= NN) v = 2;
      else { const s = b[yy * NN + xx]; v = s === 0 ? 0 : s === c ? 1 : 2; }
      idx += v * m; m *= 3;
    }
    return TABLE[idx];
  }
  function pointScore(b, i, c) {
    const x = i % NN, y = (i / NN) | 0;
    let sum = 0, n4 = 0, n3 = 0;
    for (const [dx, dy] of DIRS) {
      const s = shape(b, x, y, dx, dy, c);
      if (s === 8) return 1e6;
      if (s === 7) n4 += 2; else if (s === 6) n4++; else if (s === 5) n3++;
      sum += SC[s];
    }
    if (n4 >= 2 || (n4 && n3)) return 2e5 + sum;
    if (n3 >= 2) return 5e4 + sum;
    return sum;
  }
  function evalBoard(b, me) {
    const t = [0, 0, 0];
    for (let i = 0; i < SZ; i++) {
      const c = b[i]; if (!c) continue;
      const x = i % NN, y = (i / NN) | 0;
      for (const [dx, dy] of DIRS) t[c] += SC[shape(b, x, y, dx, dy, c)];
    }
    return t[me] * 1.15 - t[3 - me];
  }
  function genMoves(b, c, width, defW) {
    const near = new Uint8Array(SZ);
    let any = false;
    for (let i = 0; i < SZ; i++) {
      if (!b[i]) continue; any = true;
      const x = i % NN, y = (i / NN) | 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < NN && yy < NN && !b[yy * NN + xx]) near[yy * NN + xx] = 1;
      }
    }
    if (!any) return [{ i: 7 * NN + 7, att: 0, def: 0, s: 0 }];
    const out = [];
    for (let i = 0; i < SZ; i++) {
      if (!near[i]) continue;
      const att = pointScore(b, i, c), def = pointScore(b, i, 3 - c);
      out.push({ i, att, def, s: att * 1.05 + def * (defW == null ? 1 : defW) });
    }
    out.sort((a, z) => z.s - a.s);
    const win = out.filter(m => m.att >= 1e6);
    if (win.length) return win.slice(0, 1);
    const must = out.filter(m => m.def >= 1e6);
    if (must.length) return must.slice(0, width);
    return out.slice(0, width);
  }
  function search(b, c, depth, alpha, beta) {
    const ms = genMoves(b, c, 8);
    if (!ms.length) return 0;
    if (ms[0].att >= 1e6) return 1e7 + depth;
    if (depth === 0) return evalBoard(b, c);
    for (const m of ms) {
      b[m.i] = c;
      const v = -search(b, 3 - c, depth - 1, -beta, -alpha);
      b[m.i] = 0;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return alpha;
  }
  function aiMove(board, c, diff) {
    if (!TABLE) buildTable();
    const b = Int8Array.from(board);
    if (diff === 'easy') {
      const ms = genMoves(b, c, 6, 0.55);
      if (ms[0].att >= 1e6) return ms[0].i;
      if (ms[0].def >= 1e6 && Math.random() < 0.85) return ms[0].i;
      return (Math.random() < 0.4 ? ms[Math.floor(Math.random() * ms.length)] : ms[0]).i;
    }
    const ms = genMoves(b, c, diff === 'hard' ? 12 : 10);
    if (ms.length === 1 || diff === 'mid' || ms[0].att >= 2e5) {
      const top = ms.filter(m => m.s >= ms[0].s * 0.97);
      return top[Math.floor(Math.random() * top.length)].i;
    }
    let best = ms[0].i, bv = -Infinity;
    const t0 = performance.now();
    for (const m of ms) {
      b[m.i] = c;
      const v = -search(b, 3 - c, 3, -Infinity, -bv);
      b[m.i] = 0;
      if (v > bv) { bv = v; best = m.i; }
      if (performance.now() - t0 > 2500) break;
    }
    return best;
  }
  function fiveLine(b, i) {
    const c = b[i], x = i % NN, y = (i / NN) | 0;
    for (const [dx, dy] of DIRS) {
      const cells = [i];
      for (const s of [1, -1]) for (let k = 1; k < 5; k++) {
        const xx = x + dx * k * s, yy = y + dy * k * s;
        if (xx < 0 || yy < 0 || xx >= NN || yy >= NN || b[yy * NN + xx] !== c) break;
        cells.push(yy * NN + xx);
      }
      if (cells.length >= 5) return cells;
    }
    return null;
  }

  K.app('gomoku', function (root, api) {
    const c = K.setup(root, api, 'gomoku', CSS);
    const st = api.store;
    const cfg = Object.assign({ mode: 'ai', diff: 'mid', first: 'human', nums: false }, st.get('cfg', {}));
    const stats = st.get('stats', {}) || {};
    root.innerHTML = `<div class="k-wrap">
      <div class="k-top"><div class="k-status" data-r="status"></div><span class="k-time" data-r="time">00:00</span>
        <button class="sa-btn sa-ib ghost" data-a="more" title="更多"><svg viewBox="0 0 16 16"><circle cx="3.5" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="12.5" cy="8" r="1.4" fill="currentColor"/></svg></button></div>
      <div class="k-tools">
        <select class="sa-select" data-r="mode" title="对手"><option value="ai">人机对弈</option><option value="pvp">双人对弈</option></select>
        <select class="sa-select" data-r="diff" title="难度">${DIFF.map(d => '<option value="' + d[0] + '">' + d[1] + '</option>').join('')}</select>
        <select class="sa-select" data-r="first" title="先手"><option value="human">我执黑先行</option><option value="ai">电脑执黑先行</option></select>
      </div>
      <div class="k-tools"><button class="sa-btn pri" data-a="new">新对局</button><button class="sa-btn" data-a="undo" title="悔棋 (Ctrl+Z / U)">悔棋</button>
        <button class="sa-btn" data-a="pause" data-r="pbtn" title="暂停 (P)">暂停</button><span class="sp"></span></div>
      <div class="k-area" data-r="area"><div class="k-box" data-r="box"><canvas data-r="cv"></canvas>
        <div class="sa-cover" hidden data-r="cover"><div class="sa-cover-card"><h2 data-r="ct"></h2><p data-r="cp"></p><div class="sa-row" data-r="cb"></div></div></div></div></div>
    </div>`;
    const R = {};
    c.$$('[data-r]').forEach(e => { R[e.dataset.r] = e; });
    R.mode.value = cfg.mode; R.diff.value = cfg.diff; R.first.value = cfg.first;
    const ctx = R.cv.getContext('2d');

    let board = new Int8Array(SZ), moves = [], over = null, thinking = false, paused = false, time = 0, hover = -1, cursor = 112, kbd = false;
    let geo = { bs: 400, pad: 24, cell: 25 };
    let aiTimer = 0;
    const humanColor = () => (cfg.first === 'human' ? 1 : 2);
    const turn = () => (moves.length % 2 === 0 ? 1 : 2);
    const isAiTurn = () => cfg.mode === 'ai' && !over && turn() !== humanColor();
    const cname = col => (col === 1 ? '黑' : '白');

    function save() { st.set('game', { moves, time, over: over ? over.kind : null }); st.set('cfg', cfg); }
    function status() {
      R.diff.disabled = R.first.disabled = cfg.mode !== 'ai';
      let h;
      if (over) {
        const w = over.kind === 'draw' ? '和棋' : cfg.mode === 'ai' ? (over.color === humanColor() ? '你赢了！' : '电脑获胜') : cname(over.color) + '方获胜';
        h = (over.color ? '<span class="k-stone ' + (over.color === 1 ? 'b' : 'w') + '"></span>' : '') + w;
      } else if (thinking) h = '<span class="k-think"></span>电脑思考中…';
      else {
        const t = turn();
        h = '<span class="k-stone ' + (t === 1 ? 'b' : 'w') + '"></span>' + (cfg.mode === 'ai' ? '轮到你（' + cname(t) + '）' : '轮到' + cname(t) + '方') + ' · 第 ' + (moves.length + 1) + ' 手';
      }
      R.status.innerHTML = h;
      R.time.textContent = c.fmtTime(time);
      R.pbtn.textContent = paused ? '继续' : '暂停';
    }
    function layout() {
      const W = R.area.clientWidth, H = R.area.clientHeight; if (!W || !H) return;
      const bs = Math.max(200, Math.floor(Math.min(W, H)));
      const pad = Math.round(bs * 0.065);
      geo = { bs, pad, cell: (bs - pad * 2) / (NN - 1) };
      const dpr = window.devicePixelRatio || 1;
      R.cv.width = R.cv.height = bs * dpr; R.cv.style.width = R.cv.style.height = bs + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    }
    const P = i => [geo.pad + (i % NN) * geo.cell, geo.pad + ((i / NN) | 0) * geo.cell];
    function stone(x, y, col, alpha) {
      const r = geo.cell * 0.46;
      ctx.globalAlpha = alpha || 1;
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.arc(x + r * 0.1, y + r * 0.14, r, 0, 7); ctx.fill();
      const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
      if (col === 1) { g.addColorStop(0, '#6a6a6a'); g.addColorStop(0.55, '#1c1c1c'); g.addColorStop(1, '#050505'); }
      else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#e4e4e0'); g.addColorStop(1, '#bdbdb6'); }
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      ctx.globalAlpha = 1;
    }
    function draw() {
      const { bs, pad, cell } = geo;
      const g = ctx.createLinearGradient(0, 0, bs, bs);
      g.addColorStop(0, '#e9be7a'); g.addColorStop(0.5, '#ddb06a'); g.addColorStop(1, '#cf9f58');
      ctx.fillStyle = g; ctx.fillRect(0, 0, bs, bs);
      ctx.strokeStyle = 'rgba(120,72,20,.10)'; ctx.lineWidth = 1;
      for (let k = 0; k < 26; k++) { const y = (k * 37.3) % bs; ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(bs * 0.3, y + 6, bs * 0.7, y - 6, bs, y + 3); ctx.stroke(); }
      ctx.strokeStyle = '#5b3a17'; ctx.lineWidth = 1;
      for (let k = 0; k < NN; k++) {
        const p = Math.round(pad + k * cell) + 0.5;
        ctx.beginPath(); ctx.moveTo(pad, p); ctx.lineTo(bs - pad, p); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p, pad); ctx.lineTo(p, bs - pad); ctx.stroke();
      }
      ctx.lineWidth = 2; ctx.strokeRect(pad - 0.5, pad - 0.5, bs - pad * 2 + 1, bs - pad * 2 + 1);
      ctx.fillStyle = '#5b3a17';
      [48, 56, 112, 168, 176].forEach(i => { const [x, y] = P(i); ctx.beginPath(); ctx.arc(x + 0.5, y + 0.5, Math.max(2.5, cell * 0.11), 0, 7); ctx.fill(); });
      ctx.font = Math.max(8, Math.round(pad * 0.42)) + 'px ' + (c.var('--font') || 'sans-serif');
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(70,42,12,.75)';
      for (let k = 0; k < NN; k++) {
        ctx.fillText(COLS[k], pad + k * cell, pad * 0.45);
        ctx.fillText(String(NN - k), pad * 0.45, pad + k * cell);
      }
      const win = over && over.line ? new Set(over.line) : null;
      moves.forEach((i, n) => {
        const [x, y] = P(i), col = n % 2 === 0 ? 1 : 2;
        stone(x, y, col);
        if (cfg.nums) {
          ctx.fillStyle = col === 1 ? '#fff' : '#222'; ctx.font = '600 ' + Math.round(cell * (n >= 99 ? 0.32 : 0.4)) + 'px ' + (c.var('--font') || 'sans-serif');
          ctx.fillText(String(n + 1), x, y + 0.5);
        }
      });
      if (moves.length && !cfg.nums) { const [x, y] = P(moves[moves.length - 1]); ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(x, y, cell * 0.12, 0, 7); ctx.fill(); }
      if (win) win.forEach(i => { const [x, y] = P(i); ctx.strokeStyle = '#e53935'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, cell * 0.5, 0, 7); ctx.stroke(); });
      if (!over && !thinking && !paused && !isAiTurn()) {
        if (hover >= 0 && !board[hover] && !kbd) { const [x, y] = P(hover); stone(x, y, turn(), 0.45); }
        if (kbd) {
          const [x, y] = P(cursor), r = cell * 0.5;
          if (!board[cursor]) stone(x, y, turn(), 0.45);
          ctx.strokeStyle = '#1565c0'; ctx.lineWidth = 2;
          ctx.beginPath();
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => { ctx.moveTo(x + sx * r, y + sy * r * 0.45); ctx.lineTo(x + sx * r, y + sy * r); ctx.lineTo(x + sx * r * 0.45, y + sy * r); });
          ctx.stroke();
        }
      }
    }
    function showCover(kind) {
      let t, p, b;
      if (kind === 'pause') { t = '已暂停'; p = '第 ' + (moves.length + 1) + ' 手 · 用时 ' + c.fmtTime(time); b = [['resume', '继续', 1], ['new', '新对局']]; }
      else {
        const hw = over.kind !== 'draw' && cfg.mode === 'ai' && over.color === humanColor();
        t = over.kind === 'draw' ? '和棋' : cfg.mode === 'ai' ? (hw ? '你赢了！' : '电脑获胜') : cname(over.color) + '方获胜';
        p = '共 ' + moves.length + ' 手 · 用时 ' + c.fmtTime(time) + (cfg.mode === 'ai' ? '<br>难度：' + DIFF.find(d => d[0] === cfg.diff)[1] : '');
        b = [['new', '再来一局', 1], ['view', '查看棋盘']];
        if (cfg.mode === 'ai' && !hw) b.push(['undo', '悔棋']);
      }
      R.ct.textContent = t; R.cp.innerHTML = p;
      R.cb.innerHTML = b.map(x => '<button class="sa-btn' + (x[2] ? ' pri' : '') + '" data-a="' + x[0] + '">' + x[1] + '</button>').join('');
      R.cover.hidden = false;
    }
    function record(kind) {
      if (cfg.mode !== 'ai') return;
      const s = stats[cfg.diff] = stats[cfg.diff] || { w: 0, l: 0, d: 0 };
      s[kind]++; st.set('stats', stats);
    }
    function place(i) {
      if (over || paused || board[i]) return false;
      const col = turn();
      board[i] = col; moves.push(i);
      const line = fiveLine(board, i);
      if (line) { over = { kind: 'win', color: col, line }; record(cfg.mode === 'ai' ? (col === humanColor() ? 'w' : 'l') : 'w'); }
      else if (moves.length >= SZ) { over = { kind: 'draw' }; record('d'); }
      save(); draw(); status();
      if (over) setTimeout(() => { if (over) showCover('over'); }, 500);
      else if (isAiTurn()) think();
      return true;
    }
    function think() {
      thinking = true; status(); draw();
      clearTimeout(aiTimer);
      aiTimer = setTimeout(() => {
        if (!thinking || paused) return;
        const i = aiMove(board, turn(), cfg.diff);
        thinking = false;
        place(i);
      }, cfg.diff === 'hard' ? 120 : 380);
    }
    c.cleanup(() => clearTimeout(aiTimer));
    function newGame() {
      if (moves.length && !over && cfg.mode === 'ai') record('l');
      clearTimeout(aiTimer); thinking = false;
      board = new Int8Array(SZ); moves = []; over = null; paused = false; time = 0; cursor = 112;
      R.cover.hidden = true;
      save(); status(); draw();
      if (isAiTurn()) think();
    }
    async function askNew() {
      if (moves.length && !over && !(await c.confirm('开始新对局？', '新对局', false, cfg.mode === 'ai' ? '当前对局将记为认输。' : '当前棋局将被清空。'))) return false;
      newGame(); return true;
    }
    function undo() {
      if (paused || !moves.length) { if (!moves.length) c.toast('还没有落子'); return; }
      clearTimeout(aiTimer); thinking = false;
      if (over) {
        if (cfg.mode === 'ai') { const s = stats[cfg.diff]; const k = over.kind === 'draw' ? 'd' : over.color === humanColor() ? 'w' : 'l'; if (s && s[k] > 0) { s[k]--; st.set('stats', stats); } }
        over = null; R.cover.hidden = true;
      }
      const pop = () => { board[moves.pop()] = 0; };
      pop();
      if (cfg.mode === 'ai') { while (moves.length && turn() !== humanColor()) pop(); if (!moves.length && turn() !== humanColor()) { save(); status(); draw(); think(); return; } }
      save(); status(); draw();
    }
    function togglePause() {
      if (over) return;
      paused = !paused;
      if (paused) { clearTimeout(aiTimer); showCover('pause'); }
      else { R.cover.hidden = true; if (isAiTurn()) think(); }
      status(); draw();
    }
    function at(e) {
      const r = R.cv.getBoundingClientRect(), sc = r.width / geo.bs;
      const x = (e.clientX - r.left) / sc, y = (e.clientY - r.top) / sc;
      const cx = Math.round((x - geo.pad) / geo.cell), cy = Math.round((y - geo.pad) / geo.cell);
      if (cx < 0 || cy < 0 || cx >= NN || cy >= NN) return -1;
      const [px, py] = P(cy * NN + cx);
      return Math.hypot(px - x, py - y) < geo.cell * 0.55 ? cy * NN + cx : -1;
    }
    let down = null;
    c.listen(R.cv, 'pointermove', e => { if (e.pointerType !== 'mouse') return; const i = at(e); if (i !== hover || kbd) { hover = i; kbd = false; draw(); } });
    c.listen(R.cv, 'pointerleave', () => { hover = -1; draw(); });
    c.listen(R.cv, 'pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
    c.listen(R.cv, 'pointerup', e => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 12) { down = null; return; }
      down = null;
      if (thinking || isAiTurn()) { if (!over && !paused) c.toast('请等待电脑落子'); return; }
      const i = at(e);
      if (i >= 0) { kbd = false; if (!place(i) && board[i] && !over) c.toast('这里已经有棋子了'); }
    });
    c.on(root, 'click', '[data-a]', (e, el) => {
      const a = el.dataset.a;
      if (a === 'new') { if (over) newGame(); else askNew(); }
      else if (a === 'undo') undo();
      else if (a === 'pause' || a === 'resume') togglePause();
      else if (a === 'view') R.cover.hidden = true;
      else if (a === 'more') more(el);
    });
    async function changeCfg(k, el) {
      const old = cfg[k], nv = el.value;
      if (moves.length && !over && !(await c.confirm('更改设置需要开始新对局', '开始新对局', false, cfg.mode === 'ai' ? '当前对局将记为认输。' : ''))) { el.value = old; return; }
      if (moves.length && !over && cfg.mode === 'ai') { const d = k === 'diff' ? old : cfg.diff; const s = stats[d] = stats[d] || { w: 0, l: 0, d: 0 }; s.l++; st.set('stats', stats); moves = []; }
      cfg[k] = nv;
      newGame();
    }
    c.listen(R.mode, 'change', () => changeCfg('mode', R.mode));
    c.listen(R.diff, 'change', () => changeCfg('diff', R.diff));
    c.listen(R.first, 'change', () => changeCfg('first', R.first));
    async function more(el) {
      const v = await c.menu(el, [{ label: (cfg.nums ? '✓ ' : '') + '显示手数', value: 'nums' }, { label: '战绩统计', value: 'stats' }, { label: '规则与操作', value: 'help' }, '-', { label: '清空战绩', value: 'reset', danger: true }]);
      if (v === 'nums') { cfg.nums = !cfg.nums; save(); draw(); }
      else if (v === 'stats') {
        const rows = DIFF.map(d => { const s = stats[d[0]] || { w: 0, l: 0, d: 0 }, n = s.w + s.l + s.d; return '<tr><td>' + d[1] + '</td><td>' + s.w + '</td><td>' + s.l + '</td><td>' + s.d + '</td><td>' + (n ? Math.round(s.w / n * 100) + '%' : '—') + '</td></tr>'; }).join('');
        c.dialog({ title: '人机战绩', html: '<table class="k-stats"><tr><th>难度</th><th>胜</th><th>负</th><th>和</th><th>胜率</th></tr>' + rows + '</table>' });
      } else if (v === 'help') c.dialog({ title: '规则与操作', html: '黑方先行，双方轮流在交叉点落子，先在横、竖或斜方向连成五子（或更多）者获胜。本游戏为<b>无禁手</b>规则。<br><br>鼠标或手指点击交叉点落子；也可用 <span class="sa-kbd">方向键</span> 移动光标、<span class="sa-kbd">回车</span>/<span class="sa-kbd">空格</span> 落子。<span class="sa-kbd">Ctrl+Z</span>/<span class="sa-kbd">U</span> 悔棋（人机模式会退回到你的回合），<span class="sa-kbd">P</span> 暂停，<span class="sa-kbd">N</span> 新对局。' });
      else if (v === 'reset' && await c.confirm('清空所有难度的战绩？', '清空', true)) { DIFF.forEach(d => delete stats[d[0]]); st.set('stats', stats); c.toast('战绩已清空'); }
    }
    c.onKey(e => {
      if (c.typing(e)) return;
      const k = e.key;
      if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'Z')) { e.preventDefault(); undo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const mv = { ArrowUp: -NN, ArrowDown: NN, ArrowLeft: -1, ArrowRight: 1 }[k];
      if (mv != null) {
        e.preventDefault(); kbd = true;
        const x = cursor % NN, y = (cursor / NN) | 0;
        if (k === 'ArrowLeft' && x > 0 || k === 'ArrowRight' && x < NN - 1 || k === 'ArrowUp' && y > 0 || k === 'ArrowDown' && y < NN - 1) cursor += mv;
        draw();
      } else if (k === 'Enter' || k === ' ') {
        e.preventDefault();
        if (!R.cover.hidden) { const b = R.cb.querySelector('.pri'); b && b.click(); return; }
        if (!thinking && !isAiTurn()) { kbd = true; place(cursor); }
      } else if (k === 'u' || k === 'U') undo();
      else if (k === 'p' || k === 'P' || k === 'Escape') { e.preventDefault(); togglePause(); }
      else if (k === 'n' || k === 'N') { if (over) newGame(); else askNew(); }
    });
    c.interval(() => { if (!over && !paused && moves.length) { time++; R.time.textContent = c.fmtTime(time); if (time % 10 === 0) save(); } }, 1000);
    c.onResize(layout);
    c.onTheme(draw);

    const sv = st.get('game');
    if (sv && Array.isArray(sv.moves)) {
      sv.moves.forEach(i => { if (i >= 0 && i < SZ && !board[i]) { board[i] = moves.length % 2 === 0 ? 1 : 2; moves.push(i); } });
      time = sv.time || 0;
      if (moves.length) {
        const line = fiveLine(board, moves[moves.length - 1]);
        if (line) over = { kind: 'win', color: board[moves[moves.length - 1]], line };
        else if (moves.length >= SZ) over = { kind: 'draw' };
      }
    }
    status(); layout();
    if (!over && moves.length) { paused = true; showCover('pause'); status(); }
    else if (isAiTurn()) think();
    return c.done({ destroy() { clearTimeout(aiTimer); save(); } });
  });
});
