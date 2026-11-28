/* OSSim 商店应用 · 白噪音 —— WebAudio 实时合成雨声/海浪/风声/篝火/溪流/雷雨/白噪/粉噪/棕噪，多声道混音、定时关闭、预设保存 */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
& .n-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:14px;gap:10px;overflow:auto}
& .n-top{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
& .n-top .sa-btn.big{height:44px;padding:0 22px;font-size:15px}
& .n-ch{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:var(--r);background:var(--surface);border:1px solid var(--line)}
& .n-ch.on{border-color:var(--accent);background:var(--tint)}
& .n-ch .ic{font-size:22px;width:30px;text-align:center}& .n-ch .nm{width:56px;font-weight:600}& .n-ch input{flex:1;min-width:60px}
& .n-ch .sa-btn{width:56px}
& .n-tm{color:var(--fg2)}
`;
  const CH = [
    { id: 'rain', n: '雨声', i: '🌧' }, { id: 'sea', n: '海浪', i: '🌊' }, { id: 'wind', n: '风声', i: '🍃' }, { id: 'fire', n: '篝火', i: '🔥' },
    { id: 'stream', n: '溪流', i: '💧' }, { id: 'thunder', n: '雷声', i: '⛈' }, { id: 'white', n: '白噪音', i: '📻' }, { id: 'pink', n: '粉红噪音', i: '🌸' }, { id: 'brown', n: '棕色噪音', i: '🟤' }
  ];
  const PRESETS = { '雨夜': { rain: .7, thunder: .25, wind: .15 }, '海边': { sea: .8, wind: .25 }, '森林': { stream: .5, wind: .3, fire: 0 }, '营火': { fire: .8, wind: .15 }, '专注': { brown: .5, rain: .2 } };
  K.app('whitenoise', function (root, api) {
    const c = K.setup(root, api, 'whitenoise', CSS), st = c.store;
    let vols = st.get('vols', { rain: .6 }), master = st.get('master', .8), playing = false, endAt = 0;
    const nodes = {};   // id -> { gain, stop() }
    let ctx = null, mgain = null, nbuf = {};
    function noiseBuf(kind) {
      if (nbuf[kind]) return nbuf[kind];
      const len = ctx.sampleRate * 4, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        if (kind === 'pink') { b0 = .99765 * b0 + w * .099046; b1 = .963 * b1 + w * .2965164; b2 = .57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * .1848) * .25; }
        else if (kind === 'brown') { last = (last + .02 * w) / 1.02; d[i] = last * 3.5; }
        else d[i] = w;
      }
      return nbuf[kind] = b;
    }
    function src(kind) { const s = ctx.createBufferSource(); s.buffer = noiseBuf(kind); s.loop = true; s.start(0, Math.random() * 3); return s; }
    function lfo(freq, depth, target) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = freq; g.gain.value = depth; o.connect(g); g.connect(target); o.start(); return o; }
    function filt(type, f, q) { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q) x.Q.value = q; return x; }
    function make(id) {
      const out = ctx.createGain(); out.gain.value = 0; out.connect(mgain);
      const stops = [], keep = n => (stops.push(n), n), timers = [];
      if (id === 'white' || id === 'pink' || id === 'brown') { const s = keep(src(id)); s.connect(out); }
      else if (id === 'rain') {
        const s = keep(src('white')), hp = filt('highpass', 900), lp = filt('lowpass', 7500); s.connect(hp); hp.connect(lp); lp.connect(out);
        const s2 = keep(src('pink')), bp = filt('bandpass', 2500, .6), g2 = ctx.createGain(); g2.gain.value = .8; s2.connect(bp); bp.connect(g2); g2.connect(out);
      } else if (id === 'sea') {
        const s = keep(src('pink')), lp = filt('lowpass', 700), g = ctx.createGain(); g.gain.value = .5; s.connect(lp); lp.connect(g); g.connect(out);
        keep(lfo(.11, .45, g.gain)); keep(lfo(.07, 180, lp.frequency));
      } else if (id === 'wind') {
        const s = keep(src('pink')), bp = filt('bandpass', 500, 1.2), g = ctx.createGain(); g.gain.value = .6; s.connect(bp); bp.connect(g); g.connect(out);
        keep(lfo(.13, 300, bp.frequency)); keep(lfo(.21, .3, g.gain));
      } else if (id === 'stream') {
        const s = keep(src('white')), bp = filt('bandpass', 1800, 2), g = ctx.createGain(); g.gain.value = .7; s.connect(bp); bp.connect(g); g.connect(out);
        keep(lfo(7, 500, bp.frequency)); keep(lfo(3.3, .25, g.gain));
      } else if (id === 'fire') {
        const s = keep(src('brown')), lp = filt('lowpass', 500), g = ctx.createGain(); g.gain.value = .9; s.connect(lp); lp.connect(g); g.connect(out);
        const crack = () => {   // 噼啪声
          if (!ctx || !nodes[id]) return; const t = ctx.currentTime, n = ctx.createBufferSource(); n.buffer = noiseBuf('white');
          const f = filt('highpass', 2500 + Math.random() * 3000), e = ctx.createGain(); e.gain.setValueAtTime(.6 + Math.random() * .6, t); e.gain.exponentialRampToValueAtTime(.001, t + .02 + Math.random() * .05);
          n.connect(f); f.connect(e); e.connect(out); n.start(t, Math.random() * 3, .1); timers.push(setTimeout(crack, 40 + Math.random() * 450));
        };
        timers.push(setTimeout(crack, 100));
      } else if (id === 'thunder') {
        const boom = () => {
          if (!ctx || !nodes[id]) return; const t = ctx.currentTime, n = ctx.createBufferSource(); n.buffer = noiseBuf('brown');
          const f = filt('lowpass', 250 + Math.random() * 250), e = ctx.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1.6, t + .3); e.gain.exponentialRampToValueAtTime(.001, t + 3 + Math.random() * 3);
          n.connect(f); f.connect(e); e.connect(out); n.start(t, Math.random() * 3, 6); timers.push(setTimeout(boom, 6000 + Math.random() * 14000));
        };
        timers.push(setTimeout(boom, 800));
      }
      return { out, stop() { stops.forEach(s => { try { s.stop(); } catch (e) {} }); timers.forEach(clearTimeout); try { out.disconnect(); } catch (e) {} } };
    }
    function sync() {
      if (!ctx) return;
      mgain.gain.setTargetAtTime(master, ctx.currentTime, .05);
      CH.forEach(ch => {
        const v = vols[ch.id] || 0;
        if (playing && v > 0 && !nodes[ch.id]) { nodes[ch.id] = make(ch.id); }
        const nd = nodes[ch.id];
        if (nd) {
          nd.out.gain.setTargetAtTime(playing ? v * v * 1.2 : 0, ctx.currentTime, .15);
          if (!playing || v === 0) { const tmp = nd; delete nodes[ch.id]; setTimeout(() => tmp.stop(), 900); }
        }
      });
    }
    function start() {
      ctx = c.audio(); if (!ctx) return c.toast('此环境不支持音频');
      if (!mgain) { mgain = ctx.createGain(); mgain.gain.value = 0; mgain.connect(ctx.destination); }
      if (!Object.keys(vols).some(k => vols[k] > 0)) vols.rain = .6;
      playing = true; sync(); draw();
    }
    function stop() { playing = false; sync(); draw(); }
    /* 拖动跟手：拖动中（input）只改声音和这一行的显示；存储（localStorage 同步写）放到松手（change）或点按时 */
    const persist = () => { st.set('vols', vols); st.set('master', master); };
    function drawCh(id, skipInput) {
      const el = c.$('[data-ch=' + id + ']'), v = vols[id] || 0;
      el.classList.toggle('on', playing && v > 0);
      const inp = el.querySelector('input'); if (!skipInput && +inp.value !== v) inp.value = v;
      const b = el.querySelector('.sa-btn'), t = v > 0 ? '开' : '关'; if (b.textContent !== t) b.textContent = t;
    }
    function draw() {
      c.$('[data-a=toggle]').textContent = playing ? '⏸ 暂停' : '▶ 播放';
      CH.forEach(ch => drawCh(ch.id));
      c.syncRanges && c.syncRanges();
      persist();
    }
    root.innerHTML = `<div class="n-wrap"><div class="n-top"><button class="sa-btn pri big" data-a="toggle">▶ 播放</button>
      <label style="display:flex;align-items:center;gap:6px">总音量<input type="range" class="sa-range n-m" min="0" max="1" step=".05" value="${master}"></label>
      <select class="sa-select n-t"><option value="0">定时关闭：无</option><option value="15">15 分钟</option><option value="30">30 分钟</option><option value="60">60 分钟</option><option value="1">1 分钟（试用）</option></select><span class="n-tm"></span></div>
      <div class="n-top"><select class="sa-select n-p"><option value="">预设混音…</option>${Object.keys(PRESETS).map(k => `<option>${k}</option>`).join('')}</select></div>
      ${CH.map(ch => `<div class="n-ch" data-ch="${ch.id}"><span class="ic">${ch.i}</span><span class="nm">${ch.n}</span><input type="range" class="sa-range" min="0" max="1" step=".05"><button class="sa-btn">关</button></div>`).join('')}</div>`;
    c.on(root, 'click', '[data-a=toggle]', () => playing ? stop() : start());
    c.on(root, 'input', '.n-ch input', e => { const id = e.target.closest('.n-ch').dataset.ch; vols[id] = +e.target.value; if (playing) sync(); drawCh(id, true); });
    c.on(root, 'change', '.n-ch input', persist);
    c.on(root, 'click', '.n-ch .sa-btn', e => { const id = e.target.closest('.n-ch').dataset.ch; vols[id] = vols[id] > 0 ? 0 : .6; if (playing) sync(); draw(); });
    c.on(root, 'input', '.n-m', e => { master = +e.target.value; sync(); });
    c.on(root, 'change', '.n-m', persist);
    c.on(root, 'change', '.n-p', e => { const p = PRESETS[e.target.value]; e.target.value = ''; if (!p) return; vols = Object.assign({}, p); if (!playing) start(); else { sync(); draw(); } });
    c.on(root, 'change', '.n-t', e => { const m = +e.target.value; endAt = m ? Date.now() + m * 60000 : 0; if (m && !playing) start(); });
    c.interval(() => {
      const tm = c.$('.n-tm');
      if (endAt) { const r = endAt - Date.now(); if (r <= 0) { endAt = 0; c.$('.n-t').value = '0'; if (playing) stop(); tm.textContent = ''; c.toast('定时结束，已停止'); } else tm.textContent = '剩余 ' + K.fmtTime(r / 1000); } else tm.textContent = '';
    }, 500);
    c.cleanup(() => { Object.keys(nodes).forEach(k => nodes[k].stop()); });
    draw(); api.setTitle('白噪音');
    return { destroy() { c.destroy(); } };
  });
});
