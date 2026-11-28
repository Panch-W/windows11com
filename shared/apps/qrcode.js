/* OSSim 商店应用 · 二维码生成器 —— 自实现 QR Code（字节模式、版本 1–40、纠错 L/M/Q/H、8 种掩码），导出 PNG / SVG */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  /* ---------------- QR 编码器 ---------------- */
  const ECC = [
    [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [0, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [0, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30]];
  const BLK = [
    [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
    [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
    [0, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
    [0, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81]];
  const FMT = [1, 0, 3, 2];   // L M Q H
  function rawModules(v) {
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
    return r;
  }
  const dataCW = (v, e) => Math.floor(rawModules(v) / 8) - ECC[e][v] * BLK[e][v];
  const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
  (function () { let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  const gmul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
  function rsGen(n) { let p = [1]; for (let i = 0; i < n; i++) { const q = new Array(p.length + 1).fill(0); for (let j = 0; j < p.length; j++) { q[j] ^= p[j]; q[j + 1] ^= gmul(p[j], EXP[i]); } p = q; } return p; }
  function rsRem(data, n) {
    const g = rsGen(n), r = new Array(n).fill(0);
    data.forEach(b => { const f = b ^ r.shift(); r.push(0); if (f) for (let i = 0; i < n; i++) r[i] ^= gmul(g[i + 1], f); });
    return r;
  }
  function utf8(s) { return Array.from(new TextEncoder().encode(s)); }
  function encode(text, ecl) {
    const bytes = utf8(text), eci = bytes.some(b => b > 127) ? 12 : 0; let ver = 0;
    for (let v = 1; v <= 40; v++) { const cb = v < 10 ? 8 : 16; if (eci + 4 + cb + bytes.length * 8 <= dataCW(v, ecl) * 8) { ver = v; break; } }
    if (!ver) return null;
    const bits = []; const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    if (eci) { put(7, 4); put(26, 8); }
    put(4, 4); put(bytes.length, ver < 10 ? 8 : 16); bytes.forEach(b => put(b, 8));
    const cap = dataCW(ver, ecl) * 8;
    put(0, Math.min(4, cap - bits.length)); while (bits.length % 8) bits.push(0);
    for (let p = 0xEC; bits.length < cap; p ^= 0xEC ^ 0x11) put(p, 8);
    const data = []; for (let i = 0; i < bits.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) b = b << 1 | bits[i + j]; data.push(b); }
    // 分块 + 纠错 + 交织
    const nb = BLK[ecl][ver], ec = ECC[ecl][ver], raw = Math.floor(rawModules(ver) / 8), short = nb - raw % nb, sl = Math.floor(raw / nb);
    const blocks = []; let k = 0;
    for (let i = 0; i < nb; i++) { const d = data.slice(k, k + sl - ec + (i < short ? 0 : 1)); k += d.length; blocks.push({ d, e: rsRem(d, ec) }); }
    const all = [];
    for (let i = 0; i < sl - ec + 1; i++) blocks.forEach((b, j) => { if (i < b.d.length) all.push(b.d[i]); });
    for (let i = 0; i < ec; i++) blocks.forEach(b => all.push(b.e[i]));
    return build(ver, ecl, all);
  }
  function build(ver, ecl, cw) {
    const size = ver * 4 + 17, M = [], F = [];
    for (let i = 0; i < size; i++) { M.push(new Array(size).fill(false)); F.push(new Array(size).fill(false)); }
    const set = (x, y, d) => { if (x >= 0 && y >= 0 && x < size && y < size) { M[y][x] = d; F[y][x] = true; } };
    for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [size - 4, 3], [3, size - 4]].forEach(([cx, cy]) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const d = Math.max(Math.abs(dx), Math.abs(dy)); set(cx + dx, cy + dy, d !== 2 && d !== 4); } });
    const na = ver === 1 ? 0 : Math.floor(ver / 7) + 2, step = ver === 32 ? 26 : na ? Math.ceil((ver * 4 + 4) / (na * 2 - 2)) * 2 : 0, pos = [6];
    for (let p = size - 7; pos.length < na; p -= step) pos.splice(1, 0, p);
    pos.forEach((px, i) => pos.forEach((py, j) => { if ((i === 0 && j === 0) || (i === 0 && j === na - 1) || (i === na - 1 && j === 0)) return; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(px + dx, py + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }));
    const fmtBits = mask => {
      const d = FMT[ecl] << 3 | mask; let r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >>> 9) * 0x537;
      const b = (d << 10 | r) ^ 0x5412, g = i => ((b >>> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i));
      for (let i = 0; i < 8; i++) set(size - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, size - 15 + i, g(i)); set(8, size - 8, true);
    };
    fmtBits(0);
    if (ver >= 7) {
      let r = ver; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >>> 11) * 0x1F25;
      const b = ver << 12 | r;
      for (let i = 0; i < 18; i++) { const bit = ((b >>> i) & 1) === 1, a = size - 11 + i % 3, bb = Math.floor(i / 3); set(a, bb, bit); set(bb, a, bit); }
    }
    // 放置数据
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let v = 0; v < size; v++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? size - 1 - v : v;
        if (!F[y][x] && i < cw.length * 8) { M[y][x] = ((cw[i >>> 3] >>> (7 - (i & 7))) & 1) === 1; i++; }
      }
    }
    const MF = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
      (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const apply = m => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!F[y][x] && MF[m](x, y)) M[y][x] = !M[y][x]; };
    let best = 0, bestP = 1e9;
    for (let m = 0; m < 8; m++) { apply(m); fmtBits(m); const p = penalty(M, size); if (p < bestP) { bestP = p; best = m; } apply(m); }
    apply(best); fmtBits(best);
    return { size, ver, modules: M };
  }
  function penalty(M, n) {
    let p = 0, dark = 0;
    const line = get => {
      let run = 1, s = 0;
      for (let i = 1; i < n; i++) { if (get(i) === get(i - 1)) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1; }
      let str = ''; for (let i = 0; i < n; i++) str += get(i) ? '1' : '0';
      for (let i = 0; i + 7 <= n; i++) if (str.substr(i, 7) === '1011101' && (str.substr(i - 4 < 0 ? 0 : i - 4, 4) === '0000' && i >= 4 || str.substr(i + 7, 4) === '0000' && i + 11 <= n)) s += 40;
      return s;
    };
    for (let y = 0; y < n; y++) { p += line(i => M[y][i]); p += line(i => M[i][y]); for (let x = 0; x < n; x++) { if (M[y][x]) dark++; if (x && y && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x] && M[y][x] === M[y - 1][x - 1]) p += 3; } }
    p += Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
    return p;
  }
  /* ---------------- 界面 ---------------- */
  const CSS = `
& .q-wrap{position:absolute;inset:0;display:flex;flex-direction:column;gap:10px;padding:14px;overflow:auto}
& .q-in{width:100%;height:84px;resize:none;padding:8px;border-radius:var(--rb);border:1px solid var(--line);background:var(--surface);color:var(--fg);font:inherit;user-select:text;outline:none}
& .q-opt{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
& .q-opt label{display:flex;align-items:center;gap:4px;color:var(--fg2)}
& .q-opt input[type=color]{width:30px;height:26px;padding:0;border:1px solid var(--line);border-radius:4px;background:none}
& .q-view{flex:1;min-height:200px;display:flex;align-items:center;justify-content:center;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:12px}
& .q-view canvas{max-width:100%;max-height:100%;image-rendering:pixelated}
& .q-info{color:var(--fg2);text-align:center;font-size:12px}
& .q-bt{display:flex;gap:8px;justify-content:center}
`;
  K.app('qrcode', function (root, api) {
    const c = K.setup(root, api, 'qrcode', CSS), st = c.store;
    let s = st.get('opt', { text: 'https://example.com', ecl: 1, fg: '#000000', bg: '#ffffff', px: 8 });
    root.innerHTML = `<div class="q-wrap"><textarea class="q-in" placeholder="输入文字或网址" maxlength="2000"></textarea>
      <div class="q-opt"><label>纠错<select class="sa-select q-ecl"><option value="0">L 7%</option><option value="1">M 15%</option><option value="2">Q 25%</option><option value="3">H 30%</option></select></label>
      <label>前景<input type="color" class="q-fg"></label><label>背景<input type="color" class="q-bg"></label><label>大小<input type="range" class="q-px" min="3" max="16"></label></div>
      <div class="q-view"><canvas></canvas></div><div class="q-info"></div>
      <div class="q-bt"><button class="sa-btn pri" data-a="png">导出 PNG</button><button class="sa-btn" data-a="svg">导出 SVG</button><button class="sa-btn" data-a="copy">复制文字</button></div></div>`;
    const $ = k => c.$(k), cv = $('canvas');
    $('.q-in').value = s.text; $('.q-ecl').value = s.ecl; $('.q-fg').value = s.fg; $('.q-bg').value = s.bg; $('.q-px').value = s.px;
    let qr = null;
    function draw() {
      st.set('opt', s);
      qr = s.text ? encode(s.text, s.ecl) : null;
      const g = cv.getContext('2d'), q = 4;
      if (!qr) { cv.width = cv.height = 10; g.clearRect(0, 0, 10, 10); $('.q-info').textContent = s.text ? '内容太长，无法生成' : '请输入内容'; return; }
      const n = qr.size + q * 2, px = s.px; cv.width = cv.height = n * px;
      g.fillStyle = s.bg; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = s.fg;
      for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++) if (qr.modules[y][x]) g.fillRect((x + q) * px, (y + q) * px, px, px);
      $('.q-info').textContent = '版本 ' + qr.ver + ' · ' + qr.size + '×' + qr.size + ' · ' + cv.width + '×' + cv.height + ' px';
    }
    c.on(root, 'input', '.q-in', e => { s.text = e.target.value; draw(); });
    c.on(root, 'change', '.q-ecl', e => { s.ecl = +e.target.value; draw(); });
    c.on(root, 'input', '.q-fg', e => { s.fg = e.target.value; draw(); });
    c.on(root, 'input', '.q-bg', e => { s.bg = e.target.value; draw(); });
    c.on(root, 'input', '.q-px', e => { s.px = +e.target.value; draw(); });
    c.on(root, 'click', '[data-a=png]', () => { if (!qr) return c.toast('没有可导出的二维码'); cv.toBlob(b => c.save('二维码.png', b, 'image/png')); });
    c.on(root, 'click', '[data-a=svg]', () => {
      if (!qr) return c.toast('没有可导出的二维码');
      const n = qr.size + 8; let d = '';
      for (let y = 0; y < qr.size; y++) for (let x = 0; x < qr.size; x++) if (qr.modules[y][x]) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z';
      c.save('二维码.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="' + s.bg + '"/><path fill="' + s.fg + '" d="' + d + '"/></svg>', 'image/svg+xml');
    });
    c.on(root, 'click', '[data-a=copy]', () => { const t = s.text; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => c.toast('已复制'), () => c.toast('复制失败')); });
    window.__qrEncode = window.__qrEncode || encode;
    draw(); api.setTitle('二维码生成器');
    return { destroy() { c.destroy(); } };
  });
});
