/* OSSim 商店应用 · 钢琴 —— WebAudio 合成（多谐波 + 包络），鼠标/触摸/电脑键盘弹奏，音色、八度、延音、节拍器式录制与回放，内置小曲 */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
& .p-wrap{position:absolute;inset:0;display:flex;flex-direction:column;background:linear-gradient(#2b2b30,#16161a);color:#eee}
& .p-bar{display:flex;gap:8px;align-items:center;padding:8px 10px;flex-wrap:wrap;flex:none}
& .p-bar .sa-btn,& .p-bar .sa-select{background:rgba(255,255,255,.1);color:#eee;border-color:rgba(255,255,255,.15)}
& .p-bar .sa-btn.on{background:var(--accent);color:#fff}& .p-bar .sa-btn.rec{background:#e5484d;color:#fff}
& .p-bar label{display:flex;align-items:center;gap:4px;font-size:12px;color:#bbb}
& .p-hint{margin-left:auto;font-size:12px;color:#999}
& .p-note{height:22px;text-align:center;font-size:14px;color:var(--accent);flex:none}
& .p-keys{flex:1;min-height:120px;position:relative;margin:0 10px 12px;user-select:none;touch-action:none}
& .p-k{position:absolute;top:0;bottom:0;border:1px solid #444;border-radius:0 0 6px 6px;background:linear-gradient(#fafafa,#e4e4e4);cursor:pointer;display:flex;align-items:flex-end;justify-content:center;padding-bottom:6px;color:#999;font-size:11px}
& .p-k.b{background:linear-gradient(#444,#111);bottom:38%;z-index:2;border-radius:0 0 4px 4px;color:#888;align-items:flex-end}
& .p-k.dn{background:var(--accent);color:#fff}& .p-k.b.dn{background:var(--accent)}
`;
  const NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
  const BLACK = [1, 3, 6, 8, 10];
  // 电脑键盘映射：下排 Z.. 为低八度，上排 Q.. 为高八度
  const KEYS = { z: 0, s: 1, x: 2, d: 3, c: 4, v: 5, g: 6, b: 7, h: 8, n: 9, j: 10, m: 11, ',': 12, l: 13, '.': 14, ';': 15, '/': 16,
    q: 12, 2: 13, w: 14, 3: 15, e: 16, r: 17, 5: 18, t: 19, 6: 20, y: 21, 7: 22, u: 23, i: 24, 9: 25, o: 26, 0: 27, p: 28 };
  const SONGS = {
    '小星星': '0:1,0:1,7:1,7:1,9:1,9:1,7:2,5:1,5:1,4:1,4:1,2:1,2:1,0:2',
    '欢乐颂': '4:1,4:1,5:1,7:1,7:1,5:1,4:1,2:1,0:1,0:1,2:1,4:1,4:1.5,2:.5,2:2',
    '两只老虎': '0:1,2:1,4:1,0:1,0:1,2:1,4:1,0:1,4:1,5:1,7:2,4:1,5:1,7:2'
  };
  K.app('piano', function (root, api) {
    const c = K.setup(root, api, 'piano', CSS), st = c.store;
    let oct = st.get('oct', 4), wave = st.get('wave', 'piano'), sustain = false, vol = st.get('vol', 0.7);
    let rec = null, recStart = 0, take = st.get('take', []), playT = [];
    const live = {};    // midi -> {stop}
    root.innerHTML = `<div class="p-wrap"><div class="p-bar">
      <label>音色<select class="sa-select p-w"><option value="piano">钢琴</option><option value="organ">风琴</option><option value="sine">正弦</option><option value="square">方波</option><option value="pluck">拨弦</option></select></label>
      <label>八度<button class="sa-btn" data-o="-1">－</button><b class="p-ov">${oct}</b><button class="sa-btn" data-o="1">＋</button></label>
      <label>音量<input type="range" class="sa-range p-v" min="0" max="1" step=".05" value="${vol}"></label>
      <button class="sa-btn" data-a="sus">延音</button><button class="sa-btn" data-a="rec">● 录制</button><button class="sa-btn" data-a="play">▶ 回放</button>
      <select class="sa-select p-song"><option value="">内置曲目…</option>${Object.keys(SONGS).map(k => `<option>${k}</option>`).join('')}</select>
      <span class="p-hint">键盘：Z–M 低音，Q–U 高音，空格延音</span></div><div class="p-note"></div><div class="p-keys"></div></div>`;
    c.$('.p-w').value = wave;
    const keysEl = c.$('.p-keys'), noteEl = c.$('.p-note');
    const FIRST = () => 12 * (oct + 1) - 12 + 0, COUNT = 36;   // 显示三个八度，从 oct-1 起
    function layout() {
      const start = 12 * oct, whites = []; // 起点 C(oct)，共 3 个八度 → 21 个白键
      for (let i = 0; i < 36; i++) if (BLACK.indexOf(i % 12) < 0) whites.push(i);
      keysEl.innerHTML = ''; const ww = 100 / whites.length;
      whites.forEach((n, i) => { const k = document.createElement('div'); k.className = 'p-k'; k.dataset.m = start + n; k.style.left = i * ww + '%'; k.style.width = ww + '%'; if (n % 12 === 0) k.textContent = 'C' + (Math.floor((start + n) / 12) - 1); keysEl.appendChild(k); });
      for (let i = 0; i < 36; i++) if (BLACK.indexOf(i % 12) >= 0) { const k = document.createElement('div'); k.className = 'p-k b'; k.dataset.m = start + i; const wi = whites.indexOf(i - 1); k.style.left = (wi + 1) * ww - ww * .3 + '%'; k.style.width = ww * .6 + '%'; keysEl.appendChild(k); }
      c.$('.p-ov').textContent = oct;
    }
    const freq = m => 440 * Math.pow(2, (m - 69) / 12);
    function noteOn(m, v) {
      const a = c.audio(); if (!a || live[m]) return;
      const out = a.createGain(), master = a.createGain(), t = a.currentTime, f = freq(m);
      master.gain.value = vol * (v || 1) * .45; out.connect(master); master.connect(a.destination);
      const oscs = [];
      const add = (type, mul, g) => { const o = a.createOscillator(), gg = a.createGain(); o.type = type; o.frequency.value = f * mul; gg.gain.value = g; o.connect(gg); gg.connect(out); o.start(t); oscs.push(o); };
      let atk = .005, dec = 1.6, sus = .0, rel = .25;
      if (wave === 'piano') { add('triangle', 1, .7); add('sine', 2, .3); add('sine', 3, .12); add('sine', 4, .06); }
      else if (wave === 'organ') { add('sine', 1, .6); add('sine', 2, .4); add('sine', 4, .25); add('sine', .5, .3); atk = .02; dec = 0.05; sus = 1; rel = .08; }
      else if (wave === 'pluck') { add('sawtooth', 1, .4); add('square', 2, .1); dec = .5; }
      else add(wave, 1, .8), (sus = wave === 'sine' ? .6 : .4, dec = .3, atk = .01);
      out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(1, t + atk); out.gain.setTargetAtTime(sus, t + atk, dec / 3);
      if (wave === 'piano' || wave === 'pluck') { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, f * 8); out.disconnect(); out.connect(lp); lp.connect(master); }
      live[m] = {
        held: true,
        stop() {
          const L = live[m]; if (!L) return; L.held = false;
          if (sustain) return;
          const n = a.currentTime; out.gain.cancelScheduledValues(n); out.gain.setValueAtTime(out.gain.value, n); out.gain.setTargetAtTime(0, n, rel / 3);
          oscs.forEach(o => { try { o.stop(n + rel * 2 + .1); } catch (e) {} }); delete live[m];
        }
      };
      mark(m, true);
      noteEl.textContent = NAMES[m % 12] + (Math.floor(m / 12) - 1);
      if (rec) rec.push({ t: performance.now() - recStart, m, on: 1 });
    }
    function noteOff(m) {
      const L = live[m]; if (!L) return; mark(m, false); L.stop();
      if (rec) rec.push({ t: performance.now() - recStart, m, on: 0 });
    }
    const mark = (m, on) => { const k = keysEl.querySelector('[data-m="' + m + '"]'); if (k) k.classList.toggle('dn', on); };
    function setSustain(on) { sustain = on; c.$('[data-a=sus]').classList.toggle('on', on); if (!on) Object.keys(live).forEach(m => { if (!live[m].held) { const L = live[m]; L.held = true; L.stop(); } }); }
    // 鼠标/触摸（支持滑过）
    const downBy = {};
    c.listen(keysEl, 'pointerdown', e => { const k = e.target.closest('.p-k'); if (!k) return; keysEl.setPointerCapture(e.pointerId); downBy[e.pointerId] = +k.dataset.m; noteOn(+k.dataset.m); });
    c.listen(keysEl, 'pointermove', e => { if (downBy[e.pointerId] == null) return; const el = document.elementFromPoint(e.clientX, e.clientY), k = el && el.closest && el.closest('.p-k'); if (k && +k.dataset.m !== downBy[e.pointerId]) { noteOff(downBy[e.pointerId]); downBy[e.pointerId] = +k.dataset.m; noteOn(+k.dataset.m); } });
    const pu = e => { if (downBy[e.pointerId] != null) { noteOff(downBy[e.pointerId]); delete downBy[e.pointerId]; } };
    c.listen(keysEl, 'pointerup', pu); c.listen(keysEl, 'pointercancel', pu);
    // 电脑键盘
    const kdown = {};
    c.onKey(e => {
      if (c.typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === ' ') { e.preventDefault(); setSustain(true); return; }
      const k = KEYS[e.key.toLowerCase()]; if (k == null || e.repeat) return;
      const m = 12 * oct + k; kdown[e.key.toLowerCase()] = m; e.preventDefault(); noteOn(m);
    });
    c.listen(root, 'keyup', e => { if (e.key === ' ') { setSustain(false); return; } const kk = e.key.toLowerCase(); if (kdown[kk] != null) { noteOff(kdown[kk]); delete kdown[kk]; } });
    c.on(root, 'click', '[data-o]', e => { oct = Math.max(1, Math.min(6, oct + +e.target.dataset.o)); st.set('oct', oct); layout(); });
    c.on(root, 'change', '.p-w', e => { wave = e.target.value; st.set('wave', wave); });
    c.on(root, 'input', '.p-v', e => { vol = +e.target.value; });   // 拖动中只改音量；存储在松手时写（localStorage 是同步写，拖动时每步写会卡）
    c.on(root, 'change', '.p-v', () => st.set('vol', vol));
    c.on(root, 'click', '[data-a=sus]', () => setSustain(!sustain));
    function stopPlay() { playT.forEach(clearTimeout); playT = []; c.$('[data-a=play]').textContent = '▶ 回放'; }
    function playSeq(ev) {
      stopPlay(); if (!ev.length) return c.toast('还没有录音');
      c.$('[data-a=play]').textContent = '■ 停止';
      ev.forEach(x => playT.push(setTimeout(() => x.on ? noteOn(x.m) : noteOff(x.m), x.t)));
      playT.push(setTimeout(stopPlay, ev[ev.length - 1].t + 400));
    }
    c.on(root, 'click', '[data-a=rec]', e => {
      const b = e.target.closest('button');
      if (rec) { take = rec; rec = null; st.set('take', take); b.textContent = '● 录制'; b.classList.remove('rec'); c.toast('录制完成：' + take.filter(x => x.on).length + ' 个音'); }
      else { stopPlay(); rec = []; recStart = performance.now(); b.textContent = '■ 停止录制'; b.classList.add('rec'); }
    });
    c.on(root, 'click', '[data-a=play]', () => playT.length ? stopPlay() : playSeq(take));
    c.on(root, 'change', '.p-song', e => {
      const s = SONGS[e.target.value]; e.target.value = ''; if (!s) return;
      let t = 0; const ev = [], base = 12 * (oct + 1) - 12 + 12 * 0 + 0;
      s.split(',').forEach(p => { const [n, d] = p.split(':'), m = 12 * oct + +n, ms = +d * 420; ev.push({ t, m, on: 1 }, { t: t + ms - 60, m, on: 0 }); t += ms; });
      playSeq(ev);
    });
    c.cleanup(stopPlay);
    layout(); api.setTitle('钢琴');
    return { destroy() { c.destroy(); } };
  });
});
