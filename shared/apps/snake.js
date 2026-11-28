/* OSSim 商店应用 · 贪吃蛇 —— 三种模式 × 四档速度，奖励果实、加速、方向缓冲、滑动/方向键盘/键盘操作 */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
& .s-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:10px 12px;gap:8px}
& .s-head{display:flex;align-items:center;gap:8px;flex:none}
& .s-stat{display:flex;flex-direction:column;line-height:1.1;min-width:52px}
& .s-stat small{font-size:11px;color:var(--fg2)}
& .s-stat b{font-size:19px;font-variant-numeric:tabular-nums}
& .s-head .sp{flex:1}
& .s-tools{display:flex;gap:6px;align-items:center;flex:none;flex-wrap:wrap}
& .s-tools .sa-select{flex:1 1 90px;max-width:130px}
& .s-area{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;position:relative}
& .s-box{position:relative;border-radius:calc(var(--r) - 2px);overflow:hidden;box-shadow:0 0 0 1px var(--line);touch-action:none}
& .s-box canvas{display:block}
& .s-pad{flex:none;display:none;grid-template-columns:repeat(3,52px);grid-template-rows:repeat(2,44px);gap:6px;justify-content:center;padding-bottom:2px}
&.s-dpad .s-pad{display:grid}
& .s-pad button{height:100%;padding:0;font-size:18px;width:100%}
& .s-pad [data-d="0"]{grid-column:2;grid-row:1}
& .s-pad [data-d="3"]{grid-column:1;grid-row:2}
& .s-pad [data-d="2"]{grid-column:2;grid-row:2}
& .s-pad [data-d="1"]{grid-column:3;grid-row:2}
& .s-new{color:var(--accent);font-weight:700}
& .s-stats{display:grid;grid-template-columns:1fr auto;gap:6px 16px;color:var(--fg)}
& .s-stats span:nth-child(odd){color:var(--fg2)}
&.sa-xs .s-stat{min-width:44px}
`;
  const MODES = [['classic', '经典'], ['wrap', '穿墙'], ['maze', '障碍']];
  const SPEEDS = [['slow', '慢速', 165], ['mid', '中速', 125], ['fast', '快速', 90], ['ultra', '极速', 62]];
  const G = 20;
  const DV = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const IC = {
    pause: '<svg viewBox="0 0 16 16"><path d="M4.5 3h2.2v10H4.5zM9.3 3h2.2v10H9.3z" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 16 16"><path d="M5 3.2v9.6L12.6 8z" fill="currentColor"/></svg>',
    more: '<svg viewBox="0 0 16 16"><circle cx="3.5" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="12.5" cy="8" r="1.4" fill="currentColor"/></svg>'
  };
  function mazeWalls() {
    const w = [];
    for (let i = 3; i <= 7; i++) { w.push([i, 3], [3, i], [G - 1 - i, 3], [G - 4, i], [i, G - 4], [3, G - 1 - i], [G - 1 - i, G - 4], [G - 4, G - 1 - i]); }
    for (let i = 8; i <= 11; i++) w.push([i, 9], [i, 10]);
    const s = new Set(); return w.filter(p => { const k = p[0] + ',' + p[1]; if (s.has(k)) return false; s.add(k); return true; });
  }

  K.app('snake', function (root, api) {
    const c = K.setup(root, api, 'snake', CSS);
    const st = api.store;
    const cfg = Object.assign({ mode: 'classic', speed: 'mid', pad: 'auto' }, st.get('cfg', {}));
    const best = st.get('best', {}) || {};
    const stats = Object.assign({ games: 0, food: 0, longest: 0 }, st.get('stats', {}));
    root.innerHTML = `<div class="s-wrap">
      <div class="s-head"><div class="s-stat"><small>分数</small><b data-r="score">0</b></div><div class="s-stat"><small>最佳</small><b data-r="best">0</b></div><div class="s-stat"><small>长度</small><b data-r="len">3</b></div><div class="sp"></div>
        <button class="sa-btn sa-ib" data-a="pause" data-r="pbtn" title="开始/暂停 (空格)">${IC.play}</button>
        <button class="sa-btn sa-ib ghost" data-a="more" title="更多">${IC.more}</button></div>
      <div class="s-tools"><select class="sa-select" data-r="mode" title="模式">${MODES.map(m => '<option value="' + m[0] + '">' + m[1] + '</option>').join('')}</select>
        <select class="sa-select" data-r="speed" title="速度">${SPEEDS.map(m => '<option value="' + m[0] + '">' + m[1] + '</option>').join('')}</select>
        <button class="sa-btn" data-a="restart" title="重新开始 (R)">重新开始</button></div>
      <div class="s-area" data-r="area"><div class="s-box" data-r="box"><canvas data-r="cv"></canvas>
        <div class="sa-cover" data-r="cover"><div class="sa-cover-card"><h2 data-r="ct"></h2><p data-r="cp"></p><div class="sa-row" data-r="cb"></div></div></div></div></div>
      <div class="s-pad" data-r="pad"><button class="sa-btn" data-d="0" aria-label="上">▲</button><button class="sa-btn" data-d="3" aria-label="左">◀</button><button class="sa-btn" data-d="2" aria-label="下">▼</button><button class="sa-btn" data-d="1" aria-label="右">▶</button></div>
    </div>`;
    const R = {};
    c.$$('[data-r]').forEach(e => { R[e.dataset.r] = e; });
    R.mode.value = cfg.mode; R.speed.value = cfg.speed;
    const ctx = R.cv.getContext('2d');

    let snake, prev, dir, queue, food, bonus, walls, wallSet, score, eaten, state = 'ready', acc = 0, stepMs = 125, flash = 0, foodsSinceBonus = 0, t0 = 0;
    let cell = 16;
    const key = () => cfg.mode + '-' + cfg.speed;
    const touchy = () => /ios|android/.test(c.platform()) || (window.matchMedia && matchMedia('(pointer:coarse)').matches);
    function applyPad() { root.classList.toggle('s-dpad', cfg.pad === 'on' || (cfg.pad === 'auto' && touchy())); layout(); }
    function free() {
      const occ = new Set(snake.map(p => p.x + ',' + p.y));
      wallSet.forEach(k => occ.add(k));
      if (food) occ.add(food.x + ',' + food.y);
      if (bonus) occ.add(bonus.x + ',' + bonus.y);
      const out = [];
      for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) if (!occ.has(x + ',' + y)) out.push({ x, y });
      return out;
    }
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    function reset() {
      walls = cfg.mode === 'maze' ? mazeWalls() : [];
      wallSet = new Set(walls.map(p => p[0] + ',' + p[1]));
      const y = cfg.mode === 'maze' ? 14 : 10;
      snake = [{ x: 6, y }, { x: 5, y }, { x: 4, y }];
      prev = snake.map(p => Object.assign({}, p));
      dir = 1; queue = []; food = null; bonus = null; score = 0; eaten = 0; acc = 0; flash = 0; foodsSinceBonus = 0;
      stepMs = SPEEDS.find(s => s[0] === cfg.speed)[2];
      food = pick(free());
      state = 'ready';
      showCover('ready'); hud();
    }
    function hud() {
      R.score.textContent = score;
      R.best.textContent = Math.max(best[key()] || 0, score);
      R.len.textContent = snake.length;
      R.pbtn.innerHTML = state === 'play' ? IC.pause : IC.play;
    }
    function showCover(kind) {
      const nb = kind === 'over' && score > 0 && score >= (best[key()] || 0);
      const T = {
        ready: ['贪吃蛇', MODES.find(m => m[0] === cfg.mode)[1] + '模式 · ' + SPEEDS.find(s => s[0] === cfg.speed)[1] + '<br>按方向键、空格或点击开始', [['start', '开始游戏', 1]]],
        pause: ['已暂停', '分数 ' + score + ' · 长度 ' + snake.length, [['resume', '继续', 1], ['restart', '重新开始']]],
        over: ['游戏结束', '分数 ' + score + (nb ? '　<span class="s-new">新纪录！</span>' : '') + '<br>长度 ' + snake.length + ' · 吃到 ' + eaten + ' 个果实', [['restart', '再来一局', 1]]],
        win: ['完美通关！', '蛇已经填满了整个场地，分数 ' + score, [['restart', '再来一局', 1]]]
      }[kind];
      R.ct.textContent = T[0]; R.cp.innerHTML = T[1];
      R.cb.innerHTML = T[2].map(b => '<button class="sa-btn' + (b[2] ? ' pri' : '') + '" data-a="' + b[0] + '">' + b[1] + '</button>').join('');
      R.cover.hidden = false;
    }
    function start() { if (state === 'ready' || state === 'pause') { state = 'play'; R.cover.hidden = true; t0 = performance.now(); loop.start(); hud(); } }
    function pause() { if (state === 'play') { state = 'pause'; showCover('pause'); hud(); draw(1); } }
    function turn(d) {
      if (state === 'over' || state === 'win') return;
      const last = queue.length ? queue[queue.length - 1] : dir;
      if (d !== last && (d + 2) % 4 !== last && queue.length < 3) queue.push(d);
      if (state === 'ready') start();
      else if (state === 'pause') start();
    }
    function die() {
      state = 'over'; flash = 1;
      stats.games++; stats.longest = Math.max(stats.longest, snake.length); st.set('stats', stats);
      if (score > (best[key()] || 0)) { best[key()] = score; st.set('best', best); }
      setTimeout(() => { if (state === 'over') showCover('over'); }, 650);
      hud();
    }
    function tick() {
      prev = snake.map(p => Object.assign({}, p));
      if (queue.length) dir = queue.shift();
      const h = snake[0];
      let nx = h.x + DV[dir][0], ny = h.y + DV[dir][1];
      if (cfg.mode === 'wrap') { nx = (nx + G) % G; ny = (ny + G) % G; }
      else if (nx < 0 || ny < 0 || nx >= G || ny >= G) return die();
      const grow = food && food.x === nx && food.y === ny;
      const body = grow ? snake : snake.slice(0, -1);
      if (body.some(p => p.x === nx && p.y === ny) || wallSet.has(nx + ',' + ny)) return die();
      snake.unshift({ x: nx, y: ny });
      if (!grow) snake.pop(); else prev.push(Object.assign({}, prev[prev.length - 1]));
      if (grow) {
        score += 10; eaten++; stats.food++; foodsSinceBonus++;
        stepMs = Math.max(SPEEDS.find(s => s[0] === cfg.speed)[2] * 0.55, stepMs - 2);
        const f = free();
        if (!f.length) { state = 'win'; stats.games++; st.set('stats', stats); if (score > (best[key()] || 0)) { best[key()] = score; st.set('best', best); } showCover('win'); hud(); return; }
        food = pick(f);
        if (!bonus && foodsSinceBonus >= 5) { const fb = free(); if (fb.length) { bonus = Object.assign(pick(fb), { life: 7, max: 7 }); foodsSinceBonus = 0; } }
      }
      if (bonus && bonus.x === nx && bonus.y === ny) {
        const pts = 30 + Math.round(bonus.life / bonus.max * 50);
        score += pts; c.toast('奖励果实 +' + pts, 1000);
        snake.push(Object.assign({}, snake[snake.length - 1])); prev.push(Object.assign({}, prev[prev.length - 1]));
        bonus = null;
      }
      hud();
    }
    const loop = c.loop(dt => {
      if (state === 'play') {
        acc += dt * 1000;
        if (bonus) { bonus.life -= dt; if (bonus.life <= 0) bonus = null; }
        while (acc >= stepMs && state === 'play') { acc -= stepMs; tick(); }
      }
      if (flash > 0) flash = Math.max(0, flash - dt * 1.6);
      draw(state === 'play' ? acc / stepMs : 1);
      if (state !== 'play' && flash <= 0) loop.stop();
    });

    function layout() {
      const W = R.area.clientWidth, H = R.area.clientHeight;
      if (!W || !H) return;
      cell = Math.max(8, Math.floor(Math.min(W, H) / G));
      const px = cell * G, dpr = window.devicePixelRatio || 1;
      R.cv.width = px * dpr; R.cv.height = px * dpr;
      R.cv.style.width = R.cv.style.height = px + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(1);
    }
    function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    function draw(t) {
      if (!snake) return;
      const dark = c.dark(), s = cell, px = s * G;
      ctx.fillStyle = dark ? '#1c241d' : '#edf3e6'; ctx.fillRect(0, 0, px, px);
      ctx.fillStyle = dark ? '#212a22' : '#e4ecdb';
      for (let y = 0; y < G; y++) for (let x = (y % 2); x < G; x += 2) ctx.fillRect(x * s, y * s, s, s);
      if (cfg.mode === 'wrap') { ctx.strokeStyle = dark ? 'rgba(120,200,255,.35)' : 'rgba(30,136,229,.35)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 2; ctx.strokeRect(1, 1, px - 2, px - 2); ctx.setLineDash([]); }
      walls.forEach(([x, y]) => { ctx.fillStyle = dark ? '#6d5a50' : '#8d6e63'; rr(x * s + 1, y * s + 1, s - 2, s - 2, s * 0.18); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(x * s + 3, y * s + 3, s - 6, s * 0.2); });
      // 果实
      if (food) {
        const cx = food.x * s + s / 2, cy = food.y * s + s / 2;
        ctx.fillStyle = '#e53935'; ctx.beginPath(); ctx.arc(cx, cy + s * 0.04, s * 0.36, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.arc(cx - s * 0.12, cy - s * 0.06, s * 0.09, 0, 7); ctx.fill();
        ctx.fillStyle = '#43a047'; ctx.beginPath(); ctx.ellipse(cx + s * 0.1, cy - s * 0.32, s * 0.14, s * 0.07, -0.6, 0, 7); ctx.fill();
      }
      if (bonus) {
        const cx = bonus.x * s + s / 2, cy = bonus.y * s + s / 2, k = 1 + Math.sin(performance.now() / 120) * 0.08;
        ctx.strokeStyle = 'rgba(245,166,35,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, s * 0.48, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * bonus.life / bonus.max); ctx.stroke();
        ctx.fillStyle = '#f5a623'; ctx.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 0.17 : 0.38) * s * k; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
        ctx.closePath(); ctx.fill();
      }
      // 蛇身：相邻格之间插值，穿墙时不插值
      const pts = snake.map((p, i) => {
        const q = prev[i] || p;
        if (Math.abs(q.x - p.x) > 1 || Math.abs(q.y - p.y) > 1) return [p.x, p.y];
        return [q.x + (p.x - q.x) * t, q.y + (p.y - q.y) * t];
      });
      const dead = state === 'over' && flash > 0 && Math.floor(flash * 8) % 2 === 0;
      ctx.lineCap = ctx.lineJoin = 'round';
      const segs = [[]];
      pts.forEach((p, i) => { if (i && (Math.abs(p[0] - pts[i - 1][0]) > 1.01 || Math.abs(p[1] - pts[i - 1][1]) > 1.01)) segs.push([]); segs[segs.length - 1].push(p); });
      ctx.lineWidth = s * 0.74;
      ctx.strokeStyle = dead ? '#c62828' : (dark ? '#4caf50' : '#43a047');
      segs.forEach(sg => { ctx.beginPath(); sg.forEach((p, i) => { const x = p[0] * s + s / 2, y = p[1] * s + s / 2; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); if (sg.length === 1) ctx.lineTo(sg[0][0] * s + s / 2 + 0.01, sg[0][1] * s + s / 2); ctx.stroke(); });
      ctx.lineWidth = s * 0.26; ctx.strokeStyle = dead ? '#ef9a9a' : 'rgba(255,255,255,.18)';
      segs.forEach(sg => { ctx.beginPath(); sg.forEach((p, i) => { const x = p[0] * s + s / 2, y = p[1] * s + s / 2 - s * 0.1; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke(); });
      const hx = pts[0][0] * s + s / 2, hy = pts[0][1] * s + s / 2;
      ctx.fillStyle = dead ? '#b71c1c' : '#2e7d32'; ctx.beginPath(); ctx.arc(hx, hy, s * 0.43, 0, 7); ctx.fill();
      const d = DV[queue.length && state === 'play' ? dir : dir], ox = -d[1], oy = d[0];
      [-1, 1].forEach(k => {
        const ex = hx + d[0] * s * 0.14 + ox * k * s * 0.18, ey = hy + d[1] * s * 0.14 + oy * k * s * 0.18;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, s * 0.12, 0, 7); ctx.fill();
        ctx.fillStyle = '#1b1b1b'; ctx.beginPath(); ctx.arc(ex + d[0] * s * 0.04, ey + d[1] * s * 0.04, s * 0.06, 0, 7); ctx.fill();
      });
    }

    c.on(root, 'click', '[data-a]', (e, el) => {
      const a = el.dataset.a;
      if (a === 'start' || a === 'resume') start();
      else if (a === 'pause') state === 'play' ? pause() : start();
      else if (a === 'restart') { if (state === 'play' && score > 0) { stats.games++; st.set('stats', stats); } reset(); }
      else if (a === 'more') more(el);
    });
    c.on(R.pad, 'pointerdown', '[data-d]', (e, el) => { e.preventDefault(); turn(+el.dataset.d); });
    const setCfg = (k, v) => { if (state === 'play' && score > 0) { stats.games++; st.set('stats', stats); } cfg[k] = v; st.set('cfg', cfg); reset(); draw(1); };
    c.listen(R.mode, 'change', () => setCfg('mode', R.mode.value));
    c.listen(R.speed, 'change', () => setCfg('speed', R.speed.value));
    async function more(el) {
      const padLbl = { auto: '自动', on: '始终显示', off: '隐藏' };
      const v = await c.menu(el, [{ label: '统计', value: 'stats' }, { label: '方向键盘：' + padLbl[cfg.pad] + '（点击切换）', value: 'pad' }, { label: '玩法说明', value: 'help' }, '-', { label: '重置最佳成绩', value: 'reset', danger: true }]);
      if (v === 'stats') {
        const rows = [['总局数', stats.games], ['累计吃到果实', stats.food], ['最长的蛇', stats.longest || '—']].concat(
          MODES.map(m => [m[1] + '最佳', Math.max(0, ...SPEEDS.map(s => best[m[0] + '-' + s[0]] || 0)) || '—']));
        c.dialog({ title: '统计', html: '<div class="s-stats">' + rows.map(r => '<span>' + r[0] + '</span><b>' + r[1] + '</b>').join('') + '</div>' });
      } else if (v === 'pad') { cfg.pad = { auto: 'on', on: 'off', off: 'auto' }[cfg.pad]; st.set('cfg', cfg); applyPad(); c.toast('方向键盘：' + padLbl[cfg.pad]); }
      else if (v === 'help') c.dialog({ title: '玩法说明', html: '控制小蛇吃掉红色果实，每吃一个变长一节、速度略微加快。每吃 5 个会出现限时的金色奖励果实，越早吃到分数越高。<br><br><b>经典</b>：撞墙或撞到自己就结束。<b>穿墙</b>：从一边出去会从另一边回来。<b>障碍</b>：场地里有石墙。<br><br>操作：方向键 / WASD、在场地上滑动，或用下方的方向键盘。<span class="sa-kbd">空格</span> 暂停，<span class="sa-kbd">R</span> 重新开始。' });
      else if (v === 'reset' && await c.confirm('重置所有模式的最佳成绩？', '重置', true)) { Object.keys(best).forEach(k => delete best[k]); st.set('best', best); hud(); c.toast('最佳成绩已重置'); }
    }
    const KEYS = { ArrowUp: 0, w: 0, W: 0, ArrowRight: 1, d: 1, D: 1, ArrowDown: 2, s: 2, S: 2, ArrowLeft: 3, a: 3, A: 3 };
    c.onKey(e => {
      if (c.typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (k in KEYS) { e.preventDefault(); if (state !== 'pause') turn(KEYS[k]); else start(); }
      else if (k === ' ' || k === 'p' || k === 'P' || k === 'Escape') { e.preventDefault(); if (state === 'play') pause(); else if (state === 'over' || state === 'win') reset(); else if (k !== 'Escape') start(); }
      else if (k === 'Enter') { e.preventDefault(); if (state === 'over' || state === 'win') reset(); else start(); }
      else if (k === 'r' || k === 'R') { if (state === 'play' && score > 0) { stats.games++; st.set('stats', stats); } reset(); }
    });
    let sw = null;
    c.listen(R.box, 'pointerdown', e => { if (e.target.closest('.sa-cover')) return; sw = { x: e.clientX, y: e.clientY, id: e.pointerId, done: false }; try { R.box.setPointerCapture(e.pointerId); } catch (er) {} });
    c.listen(R.box, 'pointermove', e => {
      if (!sw || sw.id !== e.pointerId) return;
      const dx = e.clientX - sw.x, dy = e.clientY - sw.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 18) { turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0)); sw.x = e.clientX; sw.y = e.clientY; sw.done = true; }
    });
    c.listen(R.box, 'pointerup', () => { if (sw && !sw.done && (state === 'ready' || state === 'pause')) start(); sw = null; });
    c.listen(R.box, 'pointercancel', () => { sw = null; });
    c.listen(document, 'visibilitychange', () => { if (document.hidden) pause(); });
    c.onResize(layout);
    c.onTheme(() => draw(1));
    reset();
    applyPad();
    return c.done();
  });
});
