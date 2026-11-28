/* OSSim 商店应用 · 小账本 —— 收支记录、分类、月度统计（环形图 + 每日柱状图）、导出 CSV */
(function (run) {
  const N = window.OSSim.ns && window.OSSim.ns.storeapps;
  if (N && N.kit) run(N.kit);
  else window.OSSim.u.loadScript(window.OSSim.url('shared/apps/kit.js')).then(() => run(window.OSSim.ns.storeapps.kit));
})(function (K) {
  'use strict';
  const CSS = `
& .l-wrap{position:absolute;inset:0;display:flex;flex-direction:column;padding:12px 16px;gap:10px;overflow:hidden}
& .l-top{display:flex;align-items:center;gap:8px;flex:none;flex-wrap:wrap}
& .l-top .mo{font-weight:700;font-size:16px;min-width:90px;text-align:center}
& .l-sum{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;flex:none}
& .l-sum div{padding:8px 12px;border-radius:var(--r);background:var(--surface);border:1px solid var(--line)}
& .l-sum small{color:var(--fg2);display:block}
& .l-sum b{font-size:20px;font-variant-numeric:tabular-nums}
& .l-in{color:var(--ok)}& .l-out{color:var(--danger)}
& .l-body{flex:1;min-height:0;display:flex;gap:12px}
& .l-col{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
& .l-list{flex:1;overflow:auto;display:flex;flex-direction:column;gap:3px}
& .l-row{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:var(--rb);background:var(--surface);border:1px solid var(--line)}
& .l-row .ic{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;flex:none}
& .l-row .nt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
& .l-row .nt small{display:block;color:var(--fg3)}
& .l-row .am{font-variant-numeric:tabular-nums;font-weight:600}
& .l-row .x{border:0;background:none;color:var(--fg3);cursor:pointer;opacity:0}
& .l-row:hover .x{opacity:1}
& .l-chart{display:flex;gap:12px;align-items:center;flex:none;padding:8px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r)}
& .l-chart svg{width:120px;height:120px;flex:none}
& .l-leg{flex:1;display:flex;flex-direction:column;gap:2px;font-size:12px;overflow:auto;max-height:120px}
& .l-leg i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:6px}
& .l-bars{display:flex;align-items:flex-end;gap:2px;height:70px;flex:none;padding:4px 8px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r)}
& .l-bars i{flex:1;background:var(--accent);min-height:1px;border-radius:2px 2px 0 0}
& .l-form{display:flex;gap:6px;flex-wrap:wrap;flex:none}
& .l-form .sa-input{min-width:70px;flex:1}
&.sa-sm .l-body{flex-direction:column;overflow:auto}&.sa-sm .l-list{min-height:150px}
&.sa-sm .l-wrap{overflow:auto}
`;
  const CATS = { out: [['餐饮', '#ef6c00'], ['交通', '#1e88e5'], ['购物', '#d81b60'], ['居家', '#6d4c41'], ['娱乐', '#8e24aa'], ['医疗', '#e53935'], ['其他', '#757575']],
    in: [['工资', '#2e7d32'], ['奖金', '#00897b'], ['理财', '#f9a825'], ['其他', '#757575']] };
  K.app('ledger', function (root, api) {
    const c = K.setup(root, api, 'ledger', CSS), st = c.store;
    let recs = st.get('recs', null) || [];
    let seq = Math.max(0, ...recs.map(r => r.id)) + 1, ym = new Date().getFullYear() * 12 + new Date().getMonth(), type = 'out', filter = '';
    const p2 = n => String(n).padStart(2, '0'), money = n => (n < 0 ? '-' : '') + '¥' + Math.abs(n).toFixed(2);
    const mkey = () => Math.floor(ym / 12) + '-' + p2(ym % 12 + 1);
    const catColor = (t, n) => (CATS[t].find(x => x[0] === n) || [0, '#757575'])[1];
    const save = () => st.set('recs', recs);
    function render() {
      const keep = {}; c.$$('.l-form [data-f]').forEach(i => keep[i.dataset.f] = i.value);
      const mk = mkey(), list = recs.filter(r => r.d.slice(0, 7) === mk && (!filter || r.cat === filter)).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : b.id - a.id);
      const all = recs.filter(r => r.d.slice(0, 7) === mk);
      const inc = all.filter(r => r.t === 'in').reduce((s, r) => s + r.a, 0), out = all.filter(r => r.t === 'out').reduce((s, r) => s + r.a, 0);
      const by = {}; all.filter(r => r.t === 'out').forEach(r => by[r.cat] = (by[r.cat] || 0) + r.a);
      const ents = Object.entries(by).sort((a, b) => b[1] - a[1]);
      let ang = 0, arcs = '';
      ents.forEach(([k, v]) => {
        const a2 = ang + v / out * Math.PI * 2, big = a2 - ang > Math.PI ? 1 : 0;
        const pt = a => (60 + 50 * Math.sin(a)).toFixed(2) + ' ' + (60 - 50 * Math.cos(a)).toFixed(2);
        arcs += ents.length === 1 ? `<circle cx="60" cy="60" r="50" fill="${catColor('out', k)}"/>` : `<path d="M60 60L${pt(ang)}A50 50 0 ${big} 1 ${pt(a2)}Z" fill="${catColor('out', k)}"/>`; ang = a2;
      });
      const dim = new Date(Math.floor(ym / 12), ym % 12 + 1, 0).getDate(), days = Array(dim).fill(0);
      all.filter(r => r.t === 'out').forEach(r => days[+r.d.slice(8, 10) - 1] += r.a);
      const mxd = Math.max(1, ...days);
      const today = new Date(); const td = today.getFullYear() + '-' + p2(today.getMonth() + 1) + '-' + p2(today.getDate());
      root.innerHTML = `<div class="l-wrap"><div class="l-top"><button class="sa-btn" data-act="prev">‹</button><span class="mo">${Math.floor(ym / 12)} 年 ${ym % 12 + 1} 月</span><button class="sa-btn" data-act="next">›</button>
        <select class="sa-select" data-act="flt" style="margin-left:auto"><option value="">全部分类</option>${CATS.out.concat(CATS.in).map(x => x[0]).filter((v, i, a) => a.indexOf(v) === i).map(n => `<option ${n === filter ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <button class="sa-btn" data-act="csv">导出 CSV</button></div>
        <div class="l-sum"><div><small>收入</small><b class="l-in">${money(inc)}</b></div><div><small>支出</small><b class="l-out">${money(out)}</b></div><div><small>结余</small><b>${money(inc - out)}</b></div></div>
        <div class="l-form"><div class="sa-seg"><button class="sa-btn ${type === 'out' ? 'on' : ''}" data-act="ty" data-t="out">支出</button><button class="sa-btn ${type === 'in' ? 'on' : ''}" data-act="ty" data-t="in">收入</button></div>
          <input class="sa-input" data-f="a" type="number" min="0" step="0.01" placeholder="金额" value="${c.esc(keep.a || '')}"><select class="sa-select" data-f="cat">${CATS[type].map(x => `<option>${x[0]}</option>`).join('')}</select>
          <input class="sa-input" data-f="n" placeholder="备注" value="${c.esc(keep.n || '')}"><input class="sa-input" data-f="d" type="date" value="${keep.d || td}"><button class="sa-btn pri" data-act="add">记一笔</button></div>
        <div class="l-body"><div class="l-col"><div class="l-list sa-scroll">${list.length ? list.map(r => `<div class="l-row" data-id="${r.id}"><span class="ic" style="background:${catColor(r.t, r.cat)}">${r.cat[0]}</span><span class="nt">${c.esc(r.n || r.cat)}<small>${r.d} · ${r.cat}</small></span><span class="am ${r.t === 'in' ? 'l-in' : 'l-out'}">${r.t === 'in' ? '+' : '-'}${r.a.toFixed(2)}</span><button class="x" data-act="del">✕</button></div>`).join('') : '<div style="color:var(--fg3);text-align:center;margin-top:30px">本月还没有记录</div>'}</div></div>
          <div class="l-col" style="flex:.9"><div class="l-chart">${out ? `<svg viewBox="0 0 120 120">${arcs}<circle cx="60" cy="60" r="28" fill="var(--surface)"/></svg><div class="l-leg">${ents.map(([k, v]) => `<div><i style="background:${catColor('out', k)}"></i>${k} ${v.toFixed(2)}（${(v / out * 100).toFixed(0)}%）</div>`).join('')}</div>` : '<div style="color:var(--fg3);padding:30px">暂无支出统计</div>'}</div>
          <div class="l-bars" title="每日支出">${days.map((v, i) => `<i style="height:${v / mxd * 100}%" title="${i + 1} 日 ${v.toFixed(2)}"></i>`).join('')}</div></div></div></div>`;
      const sel = c.$('[data-f=cat]'); if (keep.cat && CATS[type].some(x => x[0] === keep.cat)) sel.value = keep.cat;
      api.setTitle('小账本');
    }
    c.on(root, 'click', '[data-act]', async e => {
      const el = e.target.closest('[data-act]'), a = el.dataset.act;
      if (a === 'prev') { ym--; render(); } else if (a === 'next') { ym++; render(); }
      else if (a === 'ty') { type = el.dataset.t; render(); }
      else if (a === 'del') { const id = +el.closest('.l-row').dataset.id; recs = recs.filter(r => r.id !== id); save(); render(); }
      else if (a === 'add') {
        const am = parseFloat(c.$('[data-f=a]').value), d = c.$('[data-f=d]').value;
        if (!(am > 0)) { c.toast('请输入大于 0 的金额'); return; }
        if (!d) { c.toast('请选择日期'); return; }
        recs.push({ id: seq++, t: type, a: Math.round(am * 100) / 100, cat: c.$('[data-f=cat]').value, n: c.$('[data-f=n]').value.trim(), d });
        c.$('[data-f=a]').value = ''; c.$('[data-f=n]').value = ''; ym = +d.slice(0, 4) * 12 + +d.slice(5, 7) - 1; save(); render(); c.toast('已记录');
      } else if (a === 'csv') {
        const rows = ['日期,类型,分类,金额,备注'].concat(recs.slice().sort((x, y) => x.d < y.d ? -1 : 1).map(r => [r.d, r.t === 'in' ? '收入' : '支出', r.cat, r.a, '"' + (r.n || '').replace(/"/g, '""') + '"'].join(',')));
        c.save('账本.csv', '﻿' + rows.join('\r\n'), 'text/csv');
      }
    });
    c.on(root, 'change', '[data-act=flt]', e => { filter = e.target.value; render(); });
    c.on(root, 'keydown', '[data-f]', e => { if (e.key === 'Enter') c.$('[data-act=add]').click(); });
    render();
    return { destroy() { c.destroy(); } };
  });
});
