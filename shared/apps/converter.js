/* OSSim 商店应用 · 单位换算 —— 长度/重量/温度/面积/体积/速度/时间/数据/压强/能量/角度，双向实时换算，常用记录 */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
& .v-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:14px;gap:12px;overflow:auto}
& .v-cats{display:flex;gap:6px;flex-wrap:wrap}
& .v-row{display:flex;gap:8px;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:var(--r);padding:12px}
& .v-row .sa-input{flex:1;min-width:0;font-size:22px;height:44px;border:0;background:transparent;outline:none;user-select:text}
& .v-row .sa-select{width:44%;height:36px}
& .v-sw{align-self:center}
& .v-all{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px}
& .v-all div{padding:8px 10px;border-radius:var(--rb);background:var(--surface);border:1px solid var(--line);cursor:pointer}
& .v-all div:hover{background:var(--hover)}& .v-all b{display:block;font-size:15px;user-select:text}& .v-all span{color:var(--fg2);font-size:12px}
`;
  // 每类：基准单位换算系数（线性）；温度特殊处理
  const U = {
    '长度': { m: ['米', 1], km: ['千米', 1000], cm: ['厘米', .01], mm: ['毫米', .001], um: ['微米', 1e-6], mi: ['英里', 1609.344], yd: ['码', .9144], ft: ['英尺', .3048], in: ['英寸', .0254], nmi: ['海里', 1852], li: ['里', 500], zhang: ['丈', 10 / 3], chi: ['尺', 1 / 3], cun: ['寸', 1 / 30] },
    '重量': { kg: ['千克', 1], g: ['克', .001], mg: ['毫克', 1e-6], t: ['吨', 1000], lb: ['磅', .45359237], oz: ['盎司', .028349523125], jin: ['斤', .5], liang: ['两', .05], ct: ['克拉', .0002] },
    '温度': { C: ['摄氏度 °C'], F: ['华氏度 °F'], K: ['开尔文 K'] },
    '面积': { m2: ['平方米', 1], km2: ['平方千米', 1e6], cm2: ['平方厘米', 1e-4], ha: ['公顷', 1e4], mu: ['亩', 10000 / 15], ac: ['英亩', 4046.8564224], ft2: ['平方英尺', .09290304], in2: ['平方英寸', 6.4516e-4], mi2: ['平方英里', 2589988.110336] },
    '体积': { L: ['升', 1], mL: ['毫升', .001], m3: ['立方米', 1000], gal: ['加仑(美)', 3.785411784], qt: ['夸脱(美)', .946352946], cup: ['杯(美)', .2365882365], floz: ['液量盎司(美)', .0295735295625], tbsp: ['汤匙', .01478676478125], tsp: ['茶匙', .00492892159375] },
    '速度': { ms: ['米/秒', 1], kmh: ['千米/时', 1 / 3.6], mph: ['英里/时', .44704], kn: ['节', .514444444], fts: ['英尺/秒', .3048], mach: ['马赫', 340.29] },
    '时间': { s: ['秒', 1], ms: ['毫秒', .001], min: ['分钟', 60], h: ['小时', 3600], d: ['天', 86400], w: ['周', 604800], mo: ['月(30天)', 2592000], y: ['年(365天)', 31536000] },
    '数据': { B: ['字节 B', 1], KB: ['KB', 1024], MB: ['MB', 1048576], GB: ['GB', 1073741824], TB: ['TB', 1099511627776], bit: ['比特 bit', .125], Kb: ['Kbit', 128], Mb: ['Mbit', 131072] },
    '压强': { Pa: ['帕', 1], kPa: ['千帕', 1000], bar: ['巴', 1e5], atm: ['标准大气压', 101325], psi: ['psi', 6894.757293], mmHg: ['毫米汞柱', 133.322387415] },
    '能量': { J: ['焦耳', 1], kJ: ['千焦', 1000], cal: ['卡', 4.184], kcal: ['千卡', 4184], Wh: ['瓦时', 3600], kWh: ['千瓦时', 3.6e6], eV: ['电子伏', 1.602176634e-19] },
    '角度': { deg: ['度', 1], rad: ['弧度', 180 / Math.PI], grad: ['百分度', .9], turn: ['圈', 360] }
  };
  const toTemp = (v, u) => u === 'C' ? v : u === 'F' ? (v - 32) * 5 / 9 : v - 273.15;
  const fromTemp = (c, u) => u === 'C' ? c : u === 'F' ? c * 9 / 5 + 32 : c + 273.15;
  function conv(cat, v, a, b) {
    if (cat === '温度') return fromTemp(toTemp(v, a), b);
    const t = U[cat]; return v * t[a][1] / t[b][1];
  }
  const fmt = n => { if (!isFinite(n)) return '—'; if (n === 0) return '0'; const a = Math.abs(n); return a >= 1e12 || a < 1e-6 ? n.toExponential(6).replace(/\.?0+e/, 'e') : String(+n.toPrecision(10)); };
  K.app('converter', function (root, api) {
    const c = K.setup(root, api, 'converter', CSS), st = c.store;
    let cat = st.get('cat', '长度'), from = st.get('from', {}), to = st.get('to', {}), val = st.get('val', '1');
    const keys = () => Object.keys(U[cat]);
    const pick = () => { const k = keys(); if (!from[cat] || !U[cat][from[cat]]) from[cat] = k[0]; if (!to[cat] || !U[cat][to[cat]]) to[cat] = k[1] || k[0]; };
    const opts = sel => keys().map(k => `<option value="${k}" ${k === sel ? 'selected' : ''}>${c.esc(U[cat][k][0])}</option>`).join('');
    function render() {
      pick();
      root.innerHTML = `<div class="v-wrap"><div class="v-cats">${Object.keys(U).map(k => `<button class="sa-btn ${k === cat ? 'on' : ''}" data-cat="${k}">${k}</button>`).join('')}</div>
        <div class="v-row"><input class="sa-input v-a" inputmode="decimal" value="${c.esc(val)}"><select class="sa-select v-fa">${opts(from[cat])}</select></div>
        <button class="sa-btn ghost v-sw" data-act="swap" title="交换">⇅ 交换</button>
        <div class="v-row"><input class="sa-input v-b" readonly><select class="sa-select v-fb">${opts(to[cat])}</select><button class="sa-btn" data-act="copy">复制</button></div>
        <div class="v-all"></div></div>`;
      calc(); api.setTitle('单位换算 - ' + cat);
    }
    function calc() {
      const v = parseFloat(val), out = c.$('.v-b'), all = c.$('.v-all');
      if (isNaN(v)) { out.value = ''; all.innerHTML = ''; return; }
      out.value = fmt(conv(cat, v, from[cat], to[cat]));
      all.innerHTML = keys().map(k => `<div data-k="${k}" title="点击设为目标单位"><b>${fmt(conv(cat, v, from[cat], k))}</b><span>${c.esc(U[cat][k][0])}</span></div>`).join('');
      st.set('cat', cat); st.set('from', from); st.set('to', to); st.set('val', val);
    }
    c.on(root, 'click', '[data-cat]', e => { cat = e.target.dataset.cat; render(); });
    c.on(root, 'input', '.v-a', e => { val = e.target.value; calc(); });
    c.on(root, 'change', '.v-fa', e => { from[cat] = e.target.value; calc(); });
    c.on(root, 'change', '.v-fb', e => { to[cat] = e.target.value; calc(); });
    c.on(root, 'click', '[data-act=swap]', () => { const t = from[cat]; from[cat] = to[cat]; to[cat] = t; const o = c.$('.v-b').value; if (o) val = o.replace(/e.*/, m => m); render(); });
    c.on(root, 'click', '[data-act=copy]', () => { const t = c.$('.v-b').value; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => c.toast('已复制'), () => { const i = c.$('.v-b'); i.select(); document.execCommand('copy'); c.toast('已复制'); }); });
    c.on(root, 'click', '.v-all [data-k]', e => { to[cat] = e.target.closest('[data-k]').dataset.k; c.$('.v-fb').value = to[cat]; calc(); });
    render();
    return { destroy() { c.destroy(); } };
  });
});
