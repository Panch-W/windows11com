/* OSSim 商店应用 · 打砖块 —— 8 个关卡、多血量/钢砖、8 种道具（加长/缩短/多球/慢速/激光/粘球/穿透/加命）、粒子、最佳成绩 */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
& .b-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:8px 10px 10px;gap:8px}
& .b-top{display:flex;align-items:center;gap:6px;flex:none}
& .b-top .sp{flex:1}
& .b-top .sa-select{max-width:110px}
& .b-area{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}
& .b-box{position:relative;touch-action:none;border-radius:calc(var(--r) - 2px);overflow:hidden;box-shadow:0 0 0 1px var(--line),0 4px 16px rgba(0,0,0,.2)}
& .b-box canvas{display:block;cursor:none}
& .b-box .sa-cover{background:rgba(10,12,24,.62);color:#fff}
& .b-box .sa-cover p{color:rgba(255,255,255,.75)}
& .b-legend{display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center;color:var(--fg)}
& .b-legend i{display:inline-flex;align-items:center;justify-content:center;width:34px;height:16px;border-radius:8px;color:#fff;font:700 11px/1 var(--mono);font-style:normal}
& .b-stats{display:grid;grid-template-columns:1fr auto;gap:6px 16px;color:var(--fg)}
& .b-stats span:nth-child(odd){color:var(--fg2)}
`;
  const W = 480, H = 600, COLS = 10, BW = (W - 24 - (COLS - 1) * 4) / COLS, BH = 18, TOP = 64, PY = 556;
  const LEVELS = [
    ['1111111111', '1111111111', '2222222222', '1111111111', '1111111111'],
    ['....22....', '...2112...', '..211112..', '.21111112.', '2111111112', '3333333333'],
    ['3.3.3.3.3.', '.2.2.2.2.2', '1111111111', 'S11S11S11S', '2222222222'],
    ['1212121212', '2121212121', '1212121212', '2121212121', '..S....S..', '3333333333'],
    ['.22....22.', '2332..2332', '2333223332', '.23333332.', '..233332..', '...2332...', '....22....'],
    ['S33333333S', 'S22222222S', 'S11111111S', 'S11111111S', 'S........S', 'SSSS..SSSS'],
    ['3333333333', '..........', '2222222222', '..........', '1111111111', 'S.S.S.S.S.', '1111111111'],
    ['....33....', '...3223...', '..322223..', '.32211223.', '3221SS1223', '.32211223.', '..322223..', '...3223...', '....33....']
  ];
  const PW = { W: ['加长', '#43a047'], N: ['缩短', '#e53935'], M: ['多球', '#1e88e5'], S: ['慢速', '#00acc1'], L: ['激光', '#8e24aa'], C: ['粘球', '#f9a825'], P: ['穿透', '#ff7043'], '+': ['加命', '#ec407a'] };
  const PW_BAG = 'WWWMMMSSLLCCPPNN+';
  const IC = {
    pause: '<svg viewBox="0 0 16 16"><path d="M4.5 3h2.2v10H4.5zM9.3 3h2.2v10H9.3z" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 16 16"><path d="M5 3.2v9.6L12.6 8z" fill="currentColor"/></svg>',
    more: '<svg viewBox="0 0 16 16"><circle cx="3.5" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="12.5" cy="8" r="1.4" fill="currentColor"/></svg>'
  };
  const hue = row => [350, 22, 45, 140, 190, 215, 265, 300, 330][row % 9];

  K.app('breakout', function (root, api) {
    const c = K.setup(root, api, 'breakout', CSS);
    const st = api.store;
    const rec = Object.assign({ best: 0, maxLevel: 1, games: 0, bricks: 0 }, st.get('rec', {}));
    root.innerHTML = `<div class="b-wrap">
      <div class="b-top"><button class="sa-btn sa-ib" data-a="pause" data-r="pbtn" title="暂停 (P)">${IC.pause}</button>
        <select class="sa-select" data-r="lv" title="从这一关开始"></select><button class="sa-btn" data-a="restart" title="重新开始 (R)">重新开始</button><span class="sp"></span>
        <button class="sa-btn sa-ib ghost" data-a="more" title="更多">${IC.more}</button></div>
      <div class="b-area" data-r="area"><div class="b-box" data-r="box"><canvas data-r="cv"></canvas>
        <div class="sa-cover" hidden data-r="cover"><div class="sa-cover-card"><h2 data-r="ct"></h2><p data-r="cp"></p><div class="sa-row" data-r="cb"></div></div></div></div></div>
    </div>`;
    const R = {};
    c.$$('[data-r]').forEach(e => { R[e.dataset.r] = e; });
    const ctx = R.cv.getContext('2d');
    let scale = 1;
    let state = 'ready', level = 1, score = 0, lives = 3, bricks = [], balls = [], drops = [], lasers = [], parts = [];
    let pad = { x: W / 2, w: 84, tw: 84 }, fx = { W: 0, N: 0, S: 0, L: 0, C: 0, P: 0 }, keys = { l: false, r: false }, laserCd = 0, flash = 0, msg = null;
    function fillLevels() {
      R.lv.innerHTML = LEVELS.map((l, i) => '<option value="' + (i + 1) + '"' + (i + 1 > rec.maxLevel ? ' disabled' : '') + '>第 ' + (i + 1) + ' 关' + (i + 1 > rec.maxLevel ? ' 🔒' : '') + '</option>').join('');
      R.lv.value = String(level);
    }
    function buildLevel(n) {
      bricks = [];
      LEVELS[n - 1].forEach((row, r) => [...row].forEach((ch, col) => {
        if (ch === '.' || ch === ' ') return;
        const steel = ch === 'S', hp = steel ? Infinity : +ch;
        bricks.push({ x: 12 + col * (BW + 4), y: TOP + r * (BH + 4), w: BW, h: BH, hp, max: hp, steel, row: r, hit: 0 });
      }));
    }
    const baseSpeed = () => 290 + level * 14;
    function serveBall() { balls = [{ x: pad.x, y: PY - 7, vx: 0, vy: 0, r: 6, stuck: true, off: 0 }]; state = 'serve'; }
    function startLevel(n, keepScore) {
      level = n; if (!keepScore) { score = 0; lives = 3; }
      buildLevel(n); drops = []; lasers = []; parts = [];
      Object.keys(fx).forEach(k => { fx[k] = 0; }); pad.tw = 84; pad.w = 84; pad.x = W / 2;
      serveBall(); R.lv.value = String(n);
      cover('ready');
    }
    function cover(kind) {
      const T = {
        ready: ['第 ' + level + ' 关', '移动鼠标或手指控制挡板，方向键也可以<br>点击 / 空格发球', [['go', '开始', 1]]],
        pause: ['已暂停', '第 ' + level + ' 关 · 分数 ' + score + ' · 生命 ' + lives, [['go', '继续', 1], ['restart', '重新开始']]],
        clear: ['过关！', '第 ' + level + ' 关完成 · 分数 ' + score, [['next', '下一关', 1]]],
        over: ['游戏结束', '止步第 ' + level + ' 关 · 分数 ' + score + (score > 0 && score >= rec.best ? '　<b style="color:#ffd54f">新纪录！</b>' : ''), [['restart', '再来一局', 1], ['retry', '从本关重来']]],
        win: ['全部通关！', '你击碎了所有关卡的砖块<br>总分 ' + score + (score >= rec.best ? '　<b style="color:#ffd54f">新纪录！</b>' : ''), [['restart', '再玩一次', 1]]]
      }[kind];
      if (kind === 'pause') state = 'pause';
      R.ct.textContent = T[0]; R.cp.innerHTML = T[1];
      R.cb.innerHTML = T[2].map(b => '<button class="sa-btn' + (b[2] ? ' pri' : '') + '" data-a="' + b[0] + '">' + b[1] + '</button>').join('');
      R.cover.hidden = false; R.pbtn.innerHTML = IC.play;
      loop.stop(); draw();
    }
    function go() {
      if (state === 'pause') state = balls.some(b => !b.stuck) ? 'play' : 'serve';
      R.cover.hidden = true; R.pbtn.innerHTML = IC.pause; c.focus(); loop.start();
    }
    function pause() { if ((state === 'play' || state === 'serve') && R.cover.hidden) cover('pause'); }
    function launch() {
      if (state === 'pause' || !R.cover.hidden) return;
      let any = false;
      balls.forEach(b => {
        if (!b.stuck) return;
        any = true; b.stuck = false;
        const a = (-Math.PI / 2) + (b.off / (pad.w / 2)) * 0.6 + (state === 'serve' ? (Math.random() - 0.5) * 0.3 : 0);
        const sp = baseSpeed() * (fx.S > 0 ? 0.7 : 1);
        b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
      });
      if (any) state = 'play';
      if (fx.L > 0 && laserCd <= 0) fire();
    }
    function fire() {
      lasers.push({ x: pad.x - pad.w / 2 + 6, y: PY - 6 }, { x: pad.x + pad.w / 2 - 6, y: PY - 6 });
      laserCd = 0.32;
    }
    function lose() {
      lives--; flash = 1;
      if (lives <= 0) { gameOver(); return; }
      Object.keys(fx).forEach(k => { fx[k] = 0; }); pad.tw = 84; lasers = []; drops = [];
      serveBall();
    }
    function saveRec() { st.set('rec', rec); }
    function gameOver() {
      state = 'over'; rec.games++;
      if (score > rec.best) rec.best = score;
      saveRec(); setTimeout(() => cover('over'), 300);
    }
    function levelDone() {
      score += 100 * level + lives * 50;
      if (level >= LEVELS.length) { state = 'win'; rec.games++; if (score > rec.best) rec.best = score; saveRec(); cover('win'); return; }
      rec.maxLevel = Math.max(rec.maxLevel, level + 1); if (score > rec.best) rec.best = score;
      saveRec(); fillLevels(); state = 'clear'; cover('clear');
    }
    function hitBrick(b, ball) {
      if (b.steel) { b.hit = 0.25; return; }
      b.hp--; b.hit = 0.2; score += 10;
      if (b.hp <= 0) {
        rec.bricks++; score += 10 * b.max;
        const col = 'hsl(' + hue(b.row) + ',75%,58%)';
        for (let i = 0; i < 10; i++) parts.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.7) * 220, life: 0.6, col });
        if (Math.random() < 0.17) drops.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, t: PW_BAG[Math.floor(Math.random() * PW_BAG.length)] });
        bricks.splice(bricks.indexOf(b), 1);
        if (!bricks.some(x => !x.steel)) levelDone();
      }
      if (score > rec.best) rec.best = score;
    }
    function power(t) {
      score += 25;
      msg = { t: PW[t][0], life: 1.2 };
      if (t === 'W') { fx.W = 15; fx.N = 0; }
      else if (t === 'N') { fx.N = 12; fx.W = 0; }
      else if (t === 'M') {
        const src = balls.find(b => !b.stuck) || balls[0];
        const sp = Math.hypot(src.vx, src.vy) || baseSpeed();
        for (const a of [-0.5, 0.5]) {
          const ang = Math.atan2(src.vy || -1, src.vx || 0.01) + a;
          balls.push({ x: src.x, y: src.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, r: 6, stuck: false, off: 0 });
        }
        if (state === 'serve') state = 'play';
        balls.forEach(b => { if (b.stuck) { b.stuck = false; b.vx = 0; b.vy = -sp; } });
      }
      else if (t === 'S') { fx.S = 12; balls.forEach(b => { b.vx *= 0.7; b.vy *= 0.7; }); }
      else if (t === 'L') fx.L = 10;
      else if (t === 'C') fx.C = 15;
      else if (t === 'P') fx.P = 8;
      else if (t === '+') lives = Math.min(6, lives + 1);
    }
    const clamp = c.u.clamp;
    function stepBall(b, h) {
      if (b.stuck) return;
      b.x += b.vx * h; b.y += b.vy * h;
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
      if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
      if (b.y < 40 + b.r) { b.y = 40 + b.r; b.vy = Math.abs(b.vy); }
      if (b.y > H + 20) { b.dead = true; return; }
      if (b.vy > 0 && b.y + b.r >= PY && b.y + b.r <= PY + 16 && b.x >= pad.x - pad.w / 2 - b.r && b.x <= pad.x + pad.w / 2 + b.r) {
        const off = clamp((b.x - pad.x) / (pad.w / 2), -1, 1);
        const sp = Math.min(580, Math.hypot(b.vx, b.vy) * 1.012), a = -Math.PI / 2 + off * 1.05;
        b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.y = PY - b.r;
        if (fx.C > 0) { b.stuck = true; b.off = b.x - pad.x; b.speed = sp; }
        return;
      }
      for (const br of bricks) {
        const nx = clamp(b.x, br.x, br.x + br.w), ny = clamp(b.y, br.y, br.y + br.h), dx = b.x - nx, dy = b.y - ny;
        if (dx * dx + dy * dy > b.r * b.r) continue;
        if (fx.P > 0 && !br.steel) { br.hp = 1; hitBrick(br, b); return; }
        if (!dx && !dy) {
          const cx = (b.x - (br.x + br.w / 2)) / br.w, cy = (b.y - (br.y + br.h / 2)) / br.h;
          if (Math.abs(cx) > Math.abs(cy)) b.vx = Math.sign(cx || 1) * Math.abs(b.vx); else b.vy = Math.sign(cy || 1) * Math.abs(b.vy);
        } else if (Math.abs(dx) > Math.abs(dy)) { b.vx = Math.sign(dx) * Math.abs(b.vx); b.x = nx + Math.sign(dx) * b.r; }
        else { b.vy = Math.sign(dy) * Math.abs(b.vy); b.y = ny + Math.sign(dy) * b.r; }
        const sp = Math.hypot(b.vx, b.vy);
        if (Math.abs(b.vy) < sp * 0.25) { b.vy = Math.sign(b.vy || 1) * sp * 0.25; b.vx = Math.sign(b.vx) * Math.sqrt(sp * sp - b.vy * b.vy); }
        hitBrick(br, b);
        return;
      }
    }
    function update(dt) {
      for (const k in fx) if (fx[k] > 0) {
        fx[k] -= dt;
        if (fx[k] <= 0) {
          fx[k] = 0;
          if (k === 'S') balls.forEach(b => { b.vx /= 0.7; b.vy /= 0.7; });
          if (k === 'C') launch();
        }
      }
      pad.tw = fx.W > 0 ? 128 : fx.N > 0 ? 56 : 84;
      pad.w += (pad.tw - pad.w) * Math.min(1, dt * 10);
      if (keys.l) pad.x -= 560 * dt;
      if (keys.r) pad.x += 560 * dt;
      pad.x = clamp(pad.x, pad.w / 2 + 4, W - pad.w / 2 - 4);
      laserCd -= dt;
      if (fx.L > 0 && laserCd <= 0 && state === 'play') { fire(); laserCd = 0.45; }
      balls.forEach(b => { if (b.stuck) { b.off = clamp(b.off, -pad.w / 2, pad.w / 2); b.x = pad.x + b.off; b.y = PY - b.r - 1; } });
      if (state === 'play') {
        const steps = Math.max(1, Math.ceil(dt * 240)), hh = dt / steps;
        for (let s = 0; s < steps && state === 'play'; s++) balls.forEach(b => stepBall(b, hh));
        balls = balls.filter(b => !b.dead);
        if (!balls.length && state === 'play') lose();
      }
      drops.forEach(d => { d.y += 150 * dt; if (d.y + 8 >= PY && d.y - 8 <= PY + 12 && Math.abs(d.x - pad.x) <= pad.w / 2 + 14) { d.got = true; power(d.t); } });
      drops = drops.filter(d => !d.got && d.y < H + 20);
      lasers.forEach(l => {
        l.y -= 620 * dt;
        const br = bricks.find(b => l.x >= b.x && l.x <= b.x + b.w && l.y >= b.y && l.y <= b.y + b.h);
        if (br) { l.dead = true; hitBrick(br); }
      });
      lasers = lasers.filter(l => !l.dead && l.y > 40);
      parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt; });
      parts = parts.filter(p => p.life > 0);
      bricks.forEach(b => { if (b.hit > 0) b.hit -= dt; });
      if (flash > 0) flash -= dt * 2;
      if (msg) { msg.life -= dt; if (msg.life <= 0) msg = null; }
    }
    function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    function draw() {
      const dark = c.dark(), acc = c.var('--accent') || '#0a84ff', font = c.var('--font') || 'sans-serif';
      const g = ctx.createLinearGradient(0, 0, 0, H);
      if (dark) { g.addColorStop(0, '#0e1226'); g.addColorStop(1, '#1d2244'); } else { g.addColorStop(0, '#f4f6fc'); g.addColorStop(1, '#dfe5f3'); }
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = dark ? 'rgba(255,255,255,.05)' : 'rgba(30,40,80,.06)'; ctx.fillRect(0, 0, W, 40);
      ctx.fillStyle = dark ? '#e8ecff' : '#1d2440'; ctx.font = '700 15px ' + font; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillText('分数 ' + score, 12, 20);
      ctx.textAlign = 'center'; ctx.fillText('第 ' + level + ' 关', W / 2, 20);
      for (let i = 0; i < lives; i++) { ctx.fillStyle = '#ff5370'; ctx.beginPath(); ctx.arc(W - 16 - i * 18, 20, 6, 0, 7); ctx.fill(); }
      let cx = 12;
      ctx.font = '700 10px ' + font; ctx.textAlign = 'left';
      for (const k of ['W', 'N', 'S', 'L', 'C', 'P']) if (fx[k] > 0) {
        const t = PW[k][0] + ' ' + Math.ceil(fx[k]);
        const w = ctx.measureText(t).width + 12;
        ctx.fillStyle = PW[k][1]; rr(cx, 44, w, 15, 7.5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(t, cx + 6, 52); cx += w + 4;
      }
      bricks.forEach(b => {
        if (b.steel) {
          const sg = ctx.createLinearGradient(0, b.y, 0, b.y + b.h); sg.addColorStop(0, '#cfd6e0'); sg.addColorStop(1, '#7d8796');
          ctx.fillStyle = sg; rr(b.x, b.y, b.w, b.h, 3); ctx.fill();
          ctx.fillStyle = 'rgba(0,0,0,.35)'; [[5, 5], [b.w - 5, 5], [5, b.h - 5], [b.w - 5, b.h - 5]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(b.x + x, b.y + y, 1.6, 0, 7); ctx.fill(); });
        } else {
          const hh = hue(b.row), L = b.hp >= 3 ? 40 : b.hp === 2 ? 50 : 62;
          const bg = ctx.createLinearGradient(0, b.y, 0, b.y + b.h); bg.addColorStop(0, 'hsl(' + hh + ',80%,' + (L + 10) + '%)'); bg.addColorStop(1, 'hsl(' + hh + ',75%,' + (L - 6) + '%)');
          ctx.fillStyle = bg; rr(b.x, b.y, b.w, b.h, 4); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,.28)'; rr(b.x + 3, b.y + 2, b.w - 6, 4, 2); ctx.fill();
          if (b.hp >= 2) { ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = 1.5; rr(b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3, 3); ctx.stroke(); }
          if (b.hp >= 3) { ctx.fillStyle = 'rgba(255,255,255,.2)'; for (let k = 6; k < b.w - 4; k += 9) ctx.fillRect(b.x + k, b.y + 7, 4, 4); }
        }
        if (b.hit > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.7, b.hit * 3) + ')'; rr(b.x, b.y, b.w, b.h, 4); ctx.fill(); }
      });
      drops.forEach(d => {
        ctx.fillStyle = PW[d.t][1]; rr(d.x - 18, d.y - 8, 36, 16, 8); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.3)'; rr(d.x - 15, d.y - 6, 30, 4, 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = '700 11px ' + font; ctx.textAlign = 'center'; ctx.fillText(PW[d.t][0], d.x, d.y + 1);
      });
      ctx.strokeStyle = '#ff1744'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      lasers.forEach(l => { ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(l.x, l.y + 12); ctx.stroke(); });
      const px = pad.x - pad.w / 2;
      if (fx.C > 0) { ctx.fillStyle = 'rgba(249,168,37,.35)'; rr(px - 3, PY - 3, pad.w + 6, 18, 9); ctx.fill(); }
      const pg = ctx.createLinearGradient(0, PY, 0, PY + 12); pg.addColorStop(0, acc); pg.addColorStop(1, dark ? '#000' : '#333');
      ctx.fillStyle = acc; rr(px, PY, pad.w, 12, 6); ctx.fill();
      ctx.globalAlpha = 0.35; ctx.fillStyle = pg; rr(px, PY, pad.w, 12, 6); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,255,255,.45)'; rr(px + 6, PY + 2, pad.w - 12, 3, 1.5); ctx.fill();
      if (fx.L > 0) { ctx.fillStyle = '#8e24aa'; ctx.fillRect(px + 3, PY - 6, 6, 8); ctx.fillRect(px + pad.w - 9, PY - 6, 6, 8); }
      balls.forEach(b => {
        if (fx.P > 0) { ctx.fillStyle = 'rgba(255,112,67,.4)'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 5, 0, 7); ctx.fill(); }
        ctx.fillStyle = fx.P > 0 ? '#ff7043' : (dark ? '#fff' : '#2a3350'); ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
      });
      parts.forEach(p => { ctx.globalAlpha = Math.max(0, p.life / 0.6); ctx.fillStyle = p.col; ctx.fillRect(p.x - 2, p.y - 2, 4, 4); });
      ctx.globalAlpha = 1;
      if (msg) { ctx.globalAlpha = Math.min(1, msg.life * 2); ctx.fillStyle = dark ? '#fff' : '#1d2440'; ctx.font = '800 26px ' + font; ctx.textAlign = 'center'; ctx.fillText(msg.t + '！', W / 2, H * 0.62); ctx.globalAlpha = 1; }
      if (state === 'serve' && R.cover.hidden) { ctx.fillStyle = dark ? 'rgba(255,255,255,.7)' : 'rgba(29,36,64,.7)'; ctx.font = '600 14px ' + font; ctx.textAlign = 'center'; ctx.fillText('点击或按空格发球', W / 2, PY - 46); }
      if (flash > 0) { ctx.fillStyle = 'rgba(255,40,60,' + flash * 0.35 + ')'; ctx.fillRect(0, 0, W, H); }
    }
    const loop = c.loop(dt => { update(dt); draw(); });
    function layout() {
      const aw = R.area.clientWidth, ah = R.area.clientHeight; if (!aw || !ah) return;
      scale = Math.min(aw / W, ah / H);
      const cw = Math.floor(W * scale), chh = Math.floor(H * scale), dpr = window.devicePixelRatio || 1;
      R.cv.style.width = cw + 'px'; R.cv.style.height = chh + 'px';
      R.cv.width = Math.round(cw * dpr); R.cv.height = Math.round(chh * dpr);
      ctx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
      draw();
    }
    const toX = e => { const r = R.cv.getBoundingClientRect(); return (e.clientX - r.left) / r.width * W; };
    c.listen(R.cv, 'pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) pad.x = clamp(toX(e), pad.w / 2 + 4, W - pad.w / 2 - 4); });
    c.listen(R.cv, 'pointerdown', e => { try { R.cv.setPointerCapture(e.pointerId); } catch (er) {} pad.x = clamp(toX(e), pad.w / 2 + 4, W - pad.w / 2 - 4); if (e.pointerType === 'mouse' || state === 'serve' || balls.some(b => b.stuck)) launch(); });
    async function restartAsk(lv) {
      if ((state === 'play' || state === 'serve' || state === 'pause') && score > 0 && !(await c.confirm('放弃当前进度并重新开始？', '重新开始'))) { R.lv.value = String(level); return; }
      if (score > 0 && state !== 'over' && state !== 'win') { rec.games++; saveRec(); }
      startLevel(lv || 1);
    }
    c.on(root, 'click', '[data-a]', (e, el) => {
      const a = el.dataset.a;
      if (a === 'go') go();
      else if (a === 'pause') { if (!R.cover.hidden && state === 'pause') go(); else pause(); }
      else if (a === 'restart') { if (state === 'over' || state === 'win') startLevel(1); else restartAsk(1); }
      else if (a === 'retry') startLevel(level);
      else if (a === 'next') { startLevel(level + 1, true); }
      else if (a === 'more') more(el);
    });
    c.listen(R.lv, 'change', () => restartAsk(+R.lv.value));
    async function more(el) {
      const v = await c.menu(el, [{ label: '道具说明', value: 'legend' }, { label: '统计', value: 'stats' }, '-', { label: '重置记录与关卡', value: 'reset', danger: true }]);
      if (v === 'legend') { pause(); c.dialog({ title: '道具说明', html: '<div class="b-legend">' + Object.keys(PW).map(k => '<i style="background:' + PW[k][1] + '">' + PW[k][0] + '</i><span>' + { W: '挡板变长 15 秒', N: '挡板变短 12 秒（坏道具，别接）', M: '分裂出两个新球', S: '球速降低 12 秒', L: '挡板两侧自动发射激光 10 秒', C: '接住球，点击/空格再发出，持续 15 秒', P: '火球穿透普通砖块 8 秒', '+': '增加一条命（最多 6 条）' }[k] + '</span>').join('') + '</div><p>砖块颜色越深越结实（1–3 下），带铆钉的钢砖打不碎。</p>' }); }
      else if (v === 'stats') c.dialog({ title: '统计', html: '<div class="b-stats"><span>最高分</span><b>' + rec.best + '</b><span>已解锁关卡</span><b>' + rec.maxLevel + ' / ' + LEVELS.length + '</b><span>总局数</span><b>' + rec.games + '</b><span>击碎砖块</span><b>' + rec.bricks + '</b></div>' });
      else if (v === 'reset' && await c.confirm('清除最高分并重新锁定关卡？', '重置', true)) { Object.assign(rec, { best: 0, maxLevel: 1, games: 0, bricks: 0 }); saveRec(); fillLevels(); startLevel(1); }
    }
    c.onKey(e => {
      if (c.typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.l = true; e.preventDefault(); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.r = true; e.preventDefault(); }
      else if (k === ' ' || k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); if (!R.cover.hidden) { const b = R.cb.querySelector('.pri'); b && b.click(); } else launch(); }
      else if (k === 'Enter' && !R.cover.hidden) { e.preventDefault(); const b = R.cb.querySelector('.pri'); b && b.click(); }
      else if (k === 'p' || k === 'P' || k === 'Escape') { e.preventDefault(); if (state === 'pause') go(); else pause(); }
      else if (k === 'r' || k === 'R') restartAsk(1);
    });
    c.listen(root, 'keyup', e => { if (/^(ArrowLeft|a|A)$/.test(e.key)) keys.l = false; if (/^(ArrowRight|d|D)$/.test(e.key)) keys.r = false; });
    c.listen(root, 'blur', () => { keys.l = keys.r = false; });
    c.listen(document, 'visibilitychange', () => { if (document.hidden) pause(); });
    c.onResize(layout);
    c.onTheme(draw);
    level = Math.min(rec.maxLevel, 1);
    fillLevels();
    startLevel(1);
    return c.done({ destroy() { saveRec(); } });
  });
});
