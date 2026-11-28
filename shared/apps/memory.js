/* OSSim 商店应用 · 记忆翻牌 —— 四档难度，翻牌动画，步数/用时/星级，最佳成绩，键盘/鼠标/触屏 */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
&{--cw:80px;--chh:100px;--cr:10px}
&[data-platform=win],&[data-platform=xp],&[data-platform=win7]{--cr:4px}
&[data-platform=android],&[data-platform=chrome]{--cr:14px}
& .m-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:10px 12px;gap:8px}
& .m-top{display:flex;align-items:center;gap:6px;flex:none;flex-wrap:wrap}
& .m-top .sa-select{max-width:120px}
& .m-top .sp{flex:1}
& .m-hud{display:flex;gap:14px;flex:none;color:var(--fg2);font-size:12px}
& .m-hud b{color:var(--fg);font-size:15px;font-variant-numeric:tabular-nums;margin-left:3px}
& .m-area{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;position:relative}
& .m-grid{display:grid;gap:var(--gap,8px);perspective:900px}
& .m-card{position:relative;width:var(--cw);height:var(--chh);padding:0;border:0;background:none;cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent}
& .m-in{position:absolute;inset:0;transition:transform .38s cubic-bezier(.3,.7,.3,1.15);transform-style:preserve-3d}
& .m-card.up .m-in,& .m-card.ok .m-in{transform:rotateY(180deg)}
& .m-f,& .m-b{position:absolute;inset:0;border-radius:var(--cr);backface-visibility:hidden;-webkit-backface-visibility:hidden;display:flex;align-items:center;justify-content:center}
& .m-b{background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 80%,#fff),var(--accent) 55%,color-mix(in srgb,var(--accent) 70%,#000));box-shadow:0 2px 6px rgba(0,0,0,.18)}
& .m-b::after{content:"";position:absolute;inset:5px;border-radius:calc(var(--cr) - 3px);border:1.5px solid rgba(255,255,255,.45);
 background:repeating-linear-gradient(45deg,rgba(255,255,255,.13) 0 6px,transparent 6px 12px),repeating-linear-gradient(-45deg,rgba(255,255,255,.13) 0 6px,transparent 6px 12px)}
& .m-f{transform:rotateY(180deg);background:var(--surface);box-shadow:0 2px 6px rgba(0,0,0,.16),inset 0 0 0 1px var(--line)}
& .m-f svg{width:62%;height:62%}
& .m-card.ok .m-f{box-shadow:0 0 0 2px var(--ok),0 2px 10px color-mix(in srgb,var(--ok) 40%,transparent)}
& .m-card.ok .m-in{animation:$K-ok .45s .25s}
& .m-card.no .m-f{box-shadow:0 0 0 2px var(--danger)}
& .m-card.kf{outline:3px solid var(--accent);outline-offset:3px;border-radius:var(--cr)}
& .m-card:hover .m-b{filter:brightness(1.08)}
&[data-platform=xp] .m-b,&[data-platform=win7] .m-b{box-shadow:inset 0 0 0 1px rgba(0,0,0,.35),inset 0 2px 0 rgba(255,255,255,.4)}
& .m-stars{font-size:28px;letter-spacing:4px;color:#f5b301;margin-bottom:4px}
& .m-stars i{font-style:normal;color:var(--fg3)}
& .m-stats{width:100%;border-collapse:collapse;color:var(--fg)}
& .m-stats td,& .m-stats th{padding:5px 4px;text-align:center;border-bottom:1px solid var(--line)}
& .m-stats th{color:var(--fg2);font-weight:500}
@keyframes $K-ok{0%,100%{transform:rotateY(180deg) scale(1)}50%{transform:rotateY(180deg) scale(1.08)}}
`;
  const SYM = [
    ['#e53935', '<path d="M12 21s-7.5-4.6-9.5-9.2C1 8.2 3.4 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.6 0 6 3.7 4.5 7.3C19.5 16.4 12 21 12 21z"/>'],
    ['#f9a825', '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/>'],
    ['#5c6bc0', '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z"/>'],
    ['#fb8c00', '<circle cx="12" cy="12" r="4.6"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" stroke="#fb8c00" stroke-width="2.2" stroke-linecap="round"/>'],
    ['#039be5', '<path d="M12 2.5S5 10.5 5 15a7 7 0 0 0 14 0c0-4.5-7-12.5-7-12.5z"/>'],
    ['#43a047', '<path d="M20 4C9 4 4 9 4 16c0 1.4.3 2.7.7 3.6C6 13 10 9 15 7c-4 3-7 7-8.7 12.6.9.3 1.9.4 3 .4C16 20 20 14 20 4z"/>'],
    ['#fbc02d', '<path d="M13.5 2 4.5 13.5H11L9.5 22l9-12h-6.5z"/>'],
    ['#8e24aa', '<path d="M9 18.5a3 3 0 1 1-2-2.8V5l11-2.5v12.7a3 3 0 1 1-2-2.8V6.8L9 8.4z"/>'],
    ['#78909c', '<path d="M7 19a5 5 0 0 1-.6-10A6.5 6.5 0 0 1 19 9.5a4.8 4.8 0 0 1-.5 9.5z"/>'],
    ['#ec407a', '<circle cx="12" cy="6.8" r="3.5"/><circle cx="16.95" cy="10.4" r="3.5"/><circle cx="15.06" cy="16.2" r="3.5"/><circle cx="8.94" cy="16.2" r="3.5"/><circle cx="7.05" cy="10.4" r="3.5"/><circle cx="12" cy="12" r="2.6" fill="#fff59d"/>'],
    ['#26a69a', '<path d="M2 7.5l3 4.5-3 4.5c1.8-.2 3.2-.9 4.4-1.9C8.6 16.7 11 18 14 18c3.8 0 6.5-3 8-6-1.5-3-4.2-6-8-6-3 0-5.4 1.3-7.6 3.4C5.2 8.4 3.8 7.7 2 7.5z"/><circle cx="17" cy="11" r="1.3" fill="#fff"/>'],
    ['#ffb300', '<path d="M12 2.5a1.5 1.5 0 0 0-1.5 1.5v.6A6 6 0 0 0 6 10.5v4.2L4 17.5v1h16v-1l-2-2.8v-4.2a6 6 0 0 0-4.5-5.9V4A1.5 1.5 0 0 0 12 2.5zM9.8 19.5a2.2 2.2 0 0 0 4.4 0z"/>'],
    ['#d81b60', '<path d="M8 14c1-4.5 3.2-7.5 6.5-10M16 14.5c-.4-4-.9-7-1.5-10.5" fill="none" stroke="#558b2f" stroke-width="1.6" stroke-linecap="round"/><path d="M14.5 4c2.5-1 4.5-.5 6 1-2.5 1-4.5.8-6-1z" fill="#7cb342"/><circle cx="8" cy="17" r="3.8"/><circle cx="16" cy="17.5" r="3.8"/>'],
    ['#8d6e63', '<circle cx="7.5" cy="12" r="4.3" fill="none" stroke="#8d6e63" stroke-width="3"/><path d="M11.5 10.5H22v3h-2v3.2h-3v-3.2h-5.5z"/>'],
    ['#1e88e5', '<g fill="none" stroke="#1e88e5" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="5" r="2.2"/><path d="M12 7.2V21M7.5 10.5h9M4 13.5c0 4 3.6 7.5 8 7.5s8-3.5 8-7.5"/></g>']
  ];
  const LV = [['easy', '简单', 3, 4], ['mid', '中等', 4, 4], ['hard', '困难', 4, 5], ['expert', '专家', 5, 6]];
  const svg = k => '<svg viewBox="0 0 24 24" fill="' + SYM[k][0] + '">' + SYM[k][1] + '</svg>';

  K.app('memory', function (root, api) {
    const c = K.setup(root, api, 'memory', CSS);
    const st = api.store;
    const best = st.get('best', {}) || {};
    const stats = Object.assign({ games: 0, wins: 0 }, st.get('stats', {}));
    root.innerHTML = `<div class="m-wrap">
      <div class="m-top"><select class="sa-select" data-r="lv" title="难度">${LV.map(l => '<option value="' + l[0] + '">' + l[1] + '（' + l[2] * l[3] / 2 + ' 对）</option>').join('')}</select>
        <button class="sa-btn pri" data-a="new">重新开始</button><button class="sa-btn" data-a="pause" data-r="pbtn">暂停</button><span class="sp"></span>
        <button class="sa-btn sa-ib ghost" data-a="more" title="更多"><svg viewBox="0 0 16 16"><circle cx="3.5" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="12.5" cy="8" r="1.4" fill="currentColor"/></svg></button></div>
      <div class="m-hud"><span>步数<b data-r="moves">0</b></span><span>用时<b data-r="time">00:00</b></span><span>配对<b data-r="pairs">0/0</b></span><span>最佳<b data-r="best">—</b></span></div>
      <div class="m-area" data-r="area"><div class="m-grid" data-r="grid"></div>
        <div class="sa-cover" hidden data-r="cover"><div class="sa-cover-card"><div class="m-stars" data-r="stars"></div><h2 data-r="ct"></h2><p data-r="cp"></p><div class="sa-row" data-r="cb"></div></div></div></div>
    </div>`;
    const R = {};
    c.$$('[data-r]').forEach(e => { R[e.dataset.r] = e; });
    let g = null, open = [], lock = false, paused = false, focusI = -1, flipT = 0;
    /* g = { lv, deck:[符号], ok:[bool], moves, time, done } */
    const lvOf = id => LV.find(l => l[0] === id) || LV[1];
    const save = () => st.set('game', g);
    function deal(lv) {
      const L = lvOf(lv), pairs = L[2] * L[3] / 2;
      const ks = [...Array(SYM.length).keys()].sort(() => Math.random() - 0.5).slice(0, pairs);
      const deck = ks.concat(ks);
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      if (g && g.moves && !g.done) stats.games++;
      g = { lv, deck, ok: deck.map(() => false), moves: 0, time: 0, done: false };
      open = []; lock = false; paused = false; clearTimeout(flipT);
      R.cover.hidden = true; R.lv.value = lv;
      st.set('stats', stats); st.set('lv', lv); save(); build();
    }
    function build() {
      R.grid.innerHTML = g.deck.map((k, i) => '<button class="m-card' + (g.ok[i] ? ' ok' : '') + '" data-i="' + i + '" aria-label="第 ' + (i + 1) + ' 张牌"><div class="m-in"><div class="m-b"></div><div class="m-f">' + svg(k) + '</div></div></button>').join('');
      layout(); hud();
    }
    function layout() {
      if (!g) return;
      const W = R.area.clientWidth, H = R.area.clientHeight; if (!W || !H) return;
      const L = lvOf(g.lv);
      let cols = L[3], rows = L[2];
      if (H > W * 1.15) { cols = L[2]; rows = L[3]; }
      const gap = Math.max(5, Math.min(12, Math.round(Math.min(W, H) / 50)));
      const cw = Math.floor(Math.min((W - gap * (cols - 1)) / cols, ((H - gap * (rows - 1)) / rows) / 1.25));
      R.grid.style.gridTemplateColumns = 'repeat(' + cols + ',var(--cw))';
      root.style.setProperty('--cw', cw + 'px'); root.style.setProperty('--chh', Math.floor(cw * 1.25) + 'px'); root.style.setProperty('--gap', gap + 'px');
    }
    function hud() {
      const pairs = g.deck.length / 2, got = g.ok.filter(Boolean).length / 2, b = best[g.lv];
      R.moves.textContent = g.moves; R.time.textContent = c.fmtTime(g.time); R.pairs.textContent = got + '/' + pairs;
      R.best.textContent = b ? b.moves + ' 步 · ' + c.fmtTime(b.time) : '—';
      R.pbtn.textContent = paused ? '继续' : '暂停';
    }
    const card = i => R.grid.children[i];
    function flip(i) {
      if (!g || g.done || paused || lock || g.ok[i] || open.indexOf(i) >= 0) return;
      card(i).classList.add('up'); open.push(i);
      if (open.length < 2) return;
      g.moves++;
      const [a, b] = open;
      if (g.deck[a] === g.deck[b]) {
        g.ok[a] = g.ok[b] = true; open = [];
        card(a).classList.add('ok'); card(b).classList.add('ok');
        if (g.ok.every(Boolean)) win();
      } else {
        lock = true;
        flipT = setTimeout(() => { [a, b].forEach(k => card(k).classList.add('no')); }, 380);
        flipT = setTimeout(() => { [a, b].forEach(k => card(k).classList.remove('up', 'no')); open = []; lock = false; }, 950);
      }
      save(); hud();
    }
    function win() {
      g.done = true; stats.games++; stats.wins++; st.set('stats', stats);
      const b = best[g.lv];
      const nb = !b || g.moves < b.moves || (g.moves === b.moves && g.time < b.time);
      if (nb) { best[g.lv] = { moves: g.moves, time: g.time }; st.set('best', best); }
      const pairs = g.deck.length / 2, stars = g.moves <= pairs * 1.5 ? 3 : g.moves <= pairs * 2.2 ? 2 : 1;
      save(); hud();
      setTimeout(() => {
        R.stars.innerHTML = '★'.repeat(stars) + '<i>' + '★'.repeat(3 - stars) + '</i>';
        cover('全部配对成功！', g.moves + ' 步 · 用时 ' + c.fmtTime(g.time) + (nb ? '　<b style="color:var(--accent)">新纪录！</b>' : ''), [['new', '再来一局', 1], ['next', '提高难度']]);
      }, 700);
    }
    function cover(t, p, b) {
      R.ct.textContent = t; R.cp.innerHTML = p;
      R.cb.innerHTML = b.filter(x => x[0] !== 'next' || g.lv !== 'expert').map(x => '<button class="sa-btn' + (x[2] ? ' pri' : '') + '" data-a="' + x[0] + '">' + x[1] + '</button>').join('');
      R.cover.hidden = false;
    }
    function togglePause() {
      if (!g || g.done) return;
      paused = !paused;
      if (paused) { R.stars.innerHTML = ''; cover('已暂停', '步数 ' + g.moves + ' · 用时 ' + c.fmtTime(g.time), [['resume', '继续', 1], ['new', '重新开始']]); R.grid.style.visibility = 'hidden'; }
      else { R.cover.hidden = true; R.grid.style.visibility = ''; }
      hud();
    }
    async function askNew(lv) {
      if (g && g.moves && !g.done && !paused && !(await c.confirm('重新开始？', '重新开始', false, '当前这局的进度将会丢失。'))) { R.lv.value = g.lv; return; }
      R.grid.style.visibility = ''; deal(lv || g.lv);
    }
    c.on(R.grid, 'click', '.m-card', (e, el) => { focusI = -1; c.$$('.m-card.kf').forEach(x => x.classList.remove('kf')); flip(+el.dataset.i); });
    c.on(root, 'click', '[data-a]', (e, el) => {
      const a = el.dataset.a;
      if (a === 'new') { if (g.done || paused) { R.grid.style.visibility = ''; deal(g.lv); } else askNew(); }
      else if (a === 'next') { const i = LV.findIndex(l => l[0] === g.lv); deal(LV[Math.min(LV.length - 1, i + 1)][0]); }
      else if (a === 'pause' || a === 'resume') togglePause();
      else if (a === 'more') more(el);
    });
    c.listen(R.lv, 'change', () => askNew(R.lv.value));
    async function more(el) {
      const v = await c.menu(el, [{ label: '最佳成绩', value: 'stats' }, { label: '玩法说明', value: 'help' }, '-', { label: '清除最佳成绩', value: 'reset', danger: true }]);
      if (v === 'stats') c.dialog({ title: '最佳成绩', html: '<table class="m-stats"><tr><th>难度</th><th>最少步数</th><th>用时</th></tr>' + LV.map(l => { const b = best[l[0]]; return '<tr><td>' + l[1] + '</td><td>' + (b ? b.moves : '—') + '</td><td>' + (b ? c.fmtTime(b.time) : '—') + '</td></tr>'; }).join('') + '</table><p>完成 ' + stats.wins + ' 局 / 共 ' + stats.games + ' 局</p>' });
      else if (v === 'help') c.dialog({ title: '玩法说明', html: '每次翻开两张牌，图案相同就会留在桌面上，不同则会翻回去。记住每张牌的位置，用最少的步数把所有牌配对。<br><br>键盘：<span class="sa-kbd">方向键</span> 选牌，<span class="sa-kbd">空格</span>/<span class="sa-kbd">回车</span> 翻牌，<span class="sa-kbd">P</span> 暂停，<span class="sa-kbd">R</span> 重新开始。' });
      else if (v === 'reset' && await c.confirm('清除所有难度的最佳成绩？', '清除', true)) { LV.forEach(l => delete best[l[0]]); st.set('best', best); hud(); }
    }
    c.onKey(e => {
      if (c.typing(e) || e.ctrlKey || e.metaKey || e.altKey || !g) return;
      const k = e.key, n = g.deck.length, cols = getComputedStyle(R.grid).gridTemplateColumns.split(' ').length;
      const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[k];
      if (mv != null) {
        e.preventDefault(); if (paused) return;
        focusI = focusI < 0 ? 0 : Math.max(0, Math.min(n - 1, focusI + mv));
        c.$$('.m-card').forEach((x, i) => x.classList.toggle('kf', i === focusI));
      } else if (k === ' ' || k === 'Enter') {
        e.preventDefault();
        if (!R.cover.hidden) { const b = R.cb.querySelector('.pri'); b && b.click(); }
        else if (focusI >= 0) flip(focusI);
      } else if (k === 'p' || k === 'P' || k === 'Escape') { e.preventDefault(); togglePause(); }
      else if (k === 'r' || k === 'R') askNew();
    });
    c.interval(() => { if (g && !g.done && !paused && g.moves > 0) { g.time++; R.time.textContent = c.fmtTime(g.time); if (g.time % 5 === 0) save(); } }, 1000);
    c.listen(document, 'visibilitychange', () => { if (document.hidden && g && !g.done && !paused && g.moves) togglePause(); });
    c.onResize(layout);
    c.cleanup(() => clearTimeout(flipT));
    const sv = st.get('game');
    if (sv && Array.isArray(sv.deck) && sv.deck.length && lvOf(sv.lv)[2] * lvOf(sv.lv)[3] === sv.deck.length) {
      g = sv; R.lv.value = g.lv; build();
      if (g.done) deal(g.lv);
      else if (g.moves) togglePause();
    } else deal(st.get('lv', 'mid'));
    return c.done({ destroy() { if (g && !g.done) save(); } });
  });
});
