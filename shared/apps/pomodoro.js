/* OSSim 商店应用 · 番茄专注 —— 专注/短休/长休计时、提示音、每日统计 */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
& .p-wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:16px;gap:12px;overflow:auto}
& .p-seg{display:flex;width:100%;max-width:380px;flex:none}
& .p-seg .sa-btn{flex:1}
& .p-ring{position:relative;width:240px;height:240px;flex:none;margin-top:4px}
& .p-ring svg{width:100%;height:100%;transform:rotate(-90deg)}
& .p-ring .tm{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center}
& .p-ring .tm b{font-size:50px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:1px}
& .p-ring .tm span{color:var(--fg2)}
& .p-ctl{display:flex;gap:8px;flex:none}
& .p-card{width:100%;max-width:380px;padding:10px 14px;display:grid;grid-template-columns:1fr auto;gap:6px 10px;align-items:center;flex:none}
& .p-card h4{grid-column:1/3;margin:0;font-size:13px;color:var(--fg2)}
& .p-card .sa-input{width:64px;text-align:center}
& .p-bars{grid-column:1/3;display:flex;align-items:flex-end;gap:6px;height:56px;margin-bottom:14px}
& .p-bars i{flex:1;background:var(--accent);border-radius:3px 3px 0 0;min-height:2px;position:relative;opacity:.85}
& .p-bars i em{position:absolute;bottom:-16px;left:0;right:0;text-align:center;font-style:normal;font-size:10px;color:var(--fg3)}
`;
  const MODES = { focus: ['专注', 25], short: ['短休息', 5], long: ['长休息', 15] };
  K.app('pomodoro', function (root, api) {
    const c = K.setup(root, api, 'pomodoro', CSS), st = c.store;
    const cfg = Object.assign({ focus: 25, short: 5, long: 15, auto: false, sound: true, cycle: 0 }, st.get('cfg', {}) || {});
    const stats = st.get('stats', {}) || {};
    let mode = 'focus', total = cfg.focus * 60, left = total, endAt = 0, running = false;
    const dkey = d => { d = d || new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
    root.innerHTML = `<div class="p-wrap">
      <div class="sa-seg p-seg">${Object.keys(MODES).map(k => `<button class="sa-btn" data-m="${k}">${MODES[k][0]}</button>`).join('')}</div>
      <div class="p-ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="45" fill="none" stroke="var(--surface2)" stroke-width="5"/><circle class="arc" cx="50" cy="50" r="45" fill="none" stroke="var(--accent)" stroke-width="5" stroke-linecap="round" stroke-dasharray="282.74" stroke-dashoffset="0"/></svg>
        <div class="tm"><b>25:00</b><span class="lb">专注</span></div></div>
      <div class="p-ctl"><button class="sa-btn pri go">开始</button><button class="sa-btn rs">重置</button><button class="sa-btn sk">跳过</button></div>
      <div class="sa-card p-card"><h4>设置（分钟）</h4>
        <span>专注</span><input class="sa-input" type="number" min="1" max="180" data-k="focus">
        <span>短休息</span><input class="sa-input" type="number" min="1" max="60" data-k="short">
        <span>长休息（每 4 个专注后）</span><input class="sa-input" type="number" min="1" max="90" data-k="long">
        <span>自动开始下一阶段</span><input type="checkbox" data-k="auto">
        <span>提示音</span><input type="checkbox" data-k="sound"></div>
      <div class="sa-card p-card"><h4>统计 · 今日完成 <b class="td">0</b> 个，累计 <b class="tt">0</b> 个</h4><div class="p-bars"></div></div></div>`;
    const arc = c.$('.arc'), tm = c.$('.tm b'), lb = c.$('.lb'), go = c.$('.go');
    c.$$('input[data-k]').forEach(i => { const k = i.dataset.k; if (i.type === 'checkbox') i.checked = !!cfg[k]; else i.value = cfg[k]; });
    function beep() {
      if (!cfg.sound) return; const a = c.audio(); if (!a) return;
      [0, .25, .5].forEach((t, i) => {
        const o = a.createOscillator(), g = a.createGain(); o.frequency.value = i === 2 ? 988 : 784; o.connect(g); g.connect(a.destination);
        const s = a.currentTime + t; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.3, s + .02); g.gain.exponentialRampToValueAtTime(.001, s + .22); o.start(s); o.stop(s + .25);
      });
    }
    function draw() {
      const m = Math.floor(left / 60), s = left % 60, t = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
      tm.textContent = t; arc.style.strokeDashoffset = 282.74 * (1 - left / total);
      lb.textContent = MODES[mode][0] + (mode === 'focus' ? ' · 第 ' + (cfg.cycle % 4 + 1) + '/4 个' : '');
      go.textContent = running ? '暂停' : (left < total ? '继续' : '开始'); api.setTitle((running ? t + ' ' : '') + '番茄专注');
      c.$$('[data-m]').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
      let tot = 0; for (const x in stats) tot += stats[x];
      const ds = [];
      for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); ds.push([d.getDate(), stats[dkey(d)] || 0]); }
      const mx = Math.max(1, ...ds.map(x => x[1]));
      c.$('.p-bars').innerHTML = ds.map(x => `<i style="height:${x[1] / mx * 100}%" title="${x[1]}"><em>${x[0]}</em></i>`).join('');
      c.$('.td').textContent = stats[dkey()] || 0; c.$('.tt').textContent = tot;
    }
    function setMode(m) { mode = m; total = left = cfg[m] * 60; running = false; draw(); }
    function tick() { if (!running) return; left = Math.max(0, Math.round((endAt - Date.now()) / 1000)); if (left <= 0) finish(); else draw(); }
    function finish() {
      running = false; beep();
      if (mode === 'focus') { stats[dkey()] = (stats[dkey()] || 0) + 1; st.set('stats', stats); cfg.cycle++; st.set('cfg', cfg); }
      api.notify('番茄专注', mode === 'focus' ? '专注完成，休息一下吧' : '休息结束，继续专注');
      c.toast(mode === 'focus' ? '专注完成！' : '休息结束');
      next(cfg.auto);
    }
    function next(start) {
      setMode(mode === 'focus' ? (cfg.cycle % 4 === 0 && cfg.cycle ? 'long' : 'short') : 'focus');
      if (start) toggle();
    }
    function toggle() {
      if (running) { running = false; left = Math.max(0, Math.round((endAt - Date.now()) / 1000)); }
      else { c.audio(); endAt = Date.now() + left * 1000; running = true; }
      draw();
    }
    c.interval(tick, 250);
    c.on(root, 'click', '[data-m]', e => setMode(e.target.closest('[data-m]').dataset.m));
    c.on(root, 'click', '.go', toggle);
    c.on(root, 'click', '.rs', () => setMode(mode));
    c.on(root, 'click', '.sk', () => next(false));
    c.on(root, 'change', 'input[data-k]', e => {
      const i = e.target, k = i.dataset.k;
      if (i.type === 'checkbox') cfg[k] = i.checked; else { cfg[k] = Math.max(1, Math.min(+i.max, +i.value || 1)); i.value = cfg[k]; }
      st.set('cfg', cfg); if (!running && left === total && k === mode) setMode(mode);
    });
    c.listen(root, 'keydown', e => { if (!c.typing(e) && e.key === ' ') { e.preventDefault(); toggle(); } });
    draw();
    return { destroy() { c.destroy(); } };
  });
});
