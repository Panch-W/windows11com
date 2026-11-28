/* ===========================================================
   OSSim 共享商店应用 · 公共组件库 —— OSSim.ns.storeapps.kit
   每个应用文件开头自己按需加载本文件（loadScript 去重），不依赖 catalog.js 的内部实现。
   K.setup(root, api, id, css) → c：
     样式：css 中 & = .ossim-sa-<id>，$K = ossim-sa-<id>（@keyframes 名用 $K-xxx）；每个 id 只注入一次
     基础变量：--bg --surface --surface2 --fg --fg2 --fg3 --line --hover --active --accent --on-accent --tint --r --rb --bh --font
     组件类：.sa-btn(.pri .ghost .on .danger .sa-ib) .sa-input .sa-select .sa-seg .sa-card .sa-chip .sa-sw .sa-range
             .sa-cover(.sa-cover-card) .sa-toast .sa-menu .sa-scroll .sa-kbd .sa-badge
     c.on / listen / timeout / interval / loop / onResize / onKey / onTheme / cleanup / destroy
     c.toast / dialog / confirm / prompt / menu / save(name, data, mime) / audio() / fmtTime / var(name)
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim, u = OSSim.u;
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.storeapps = OSSim.ns.storeapps || {};
  if (NS.kit) return;

  const BASE = `
&{--accent:var(--sa-accent,#0a84ff);--on-accent:#fff;--pf:"OSSim Inter",-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif;
 --font:var(--sa-font,var(--pf));--mono:"OSSim Mono",ui-monospace,Consolas,"Cascadia Mono",Menlo,monospace;
 --bg:#f5f5f7;--surface:#fff;--surface2:#ebebef;--fg:#1d1d1f;--fg2:#6b6b70;--fg3:#a3a3a8;--line:rgba(0,0,0,.11);--hover:rgba(0,0,0,.05);--active:rgba(0,0,0,.09);
 --shadow:0 1px 2px rgba(0,0,0,.08),0 3px 12px rgba(0,0,0,.06);--tint:rgba(10,132,255,.14);--tint:color-mix(in srgb,var(--accent) 14%,transparent);
 --danger:#e5484d;--ok:#2f9e5f;--warn:#e8a317;--r:10px;--rb:7px;--bh:30px;
 font-family:var(--font);font-size:13px;line-height:1.45;color:var(--fg);background:var(--bg);color-scheme:light;
 user-select:none;-webkit-user-select:none;outline:none;-webkit-tap-highlight-color:transparent}
&.sa-dark{--bg:#1d1d1f;--surface:#2a2a2d;--surface2:#37373b;--fg:#f2f2f4;--fg2:#a8a8ad;--fg3:#6d6d72;--line:rgba(255,255,255,.12);--hover:rgba(255,255,255,.06);--active:rgba(255,255,255,.11);
 --shadow:0 1px 2px rgba(0,0,0,.4),0 3px 12px rgba(0,0,0,.3);--tint:color-mix(in srgb,var(--accent) 24%,transparent);color-scheme:dark}
&[data-platform=mac]{--r:10px;--rb:6px;--bh:28px;--pf:-apple-system,"SF Pro Text","PingFang SC","OSSim Inter","Helvetica Neue",sans-serif}
&[data-platform=ios]{--r:14px;--rb:11px;--bh:38px;font-size:15px;--bg:#f2f2f7;--pf:-apple-system,"SF Pro Text","PingFang SC","OSSim Inter",sans-serif}
&[data-platform=ios].sa-dark{--bg:#000;--surface:#1c1c1e;--surface2:#2c2c2e}
&[data-platform=win]{--r:8px;--rb:4px;--bh:32px;font-size:14px;--bg:#f3f3f3;--surface:#fbfbfb;--surface2:#ebebeb;--pf:"Segoe UI Variable Text","Segoe UI","Microsoft YaHei UI","Microsoft YaHei","OSSim Inter",sans-serif}
&[data-platform=win].sa-dark{--bg:#202020;--surface:#2b2b2b;--surface2:#373737}
&[data-platform=android],&[data-platform=chrome]{--r:16px;--rb:20px;--bh:40px;font-size:14px;--pf:"OSSim Roboto",Roboto,"Noto Sans CJK SC","Microsoft YaHei",sans-serif;
 --bg:#fdfbff;--bg:color-mix(in srgb,var(--accent) 5%,#fdfcff);--surface:color-mix(in srgb,var(--accent) 9%,#fff);--surface2:color-mix(in srgb,var(--accent) 17%,#fff)}
&[data-platform=android].sa-dark,&[data-platform=chrome].sa-dark{--bg:#141218;--bg:color-mix(in srgb,var(--accent) 6%,#131216);--surface:color-mix(in srgb,var(--accent) 11%,#1d1b20);--surface2:color-mix(in srgb,var(--accent) 20%,#232127)}
&[data-platform=chrome]{--rb:18px;--bh:36px}
&[data-platform=gnome]{--r:12px;--rb:6px;--bh:34px;--bg:#fafafb;--surface:#fff;--surface2:#ebebed;--pf:"OSSim Ubuntu Sans",Ubuntu,Cantarell,"Noto Sans CJK SC",sans-serif}
&[data-platform=gnome].sa-dark{--bg:#242424;--surface:#303030;--surface2:#3a3a3a}
&[data-platform=xp]{--r:3px;--rb:3px;--bh:24px;font-size:12px;--bg:#ece9d8;--surface:#fff;--surface2:#f4f3ee;--line:#aca899;--pf:Tahoma,"SimSun","Microsoft YaHei",sans-serif}
&[data-platform=win7]{--r:4px;--rb:3px;--bh:25px;font-size:12px;--bg:#f0f0f0;--surface:#fff;--surface2:#e9ecf1;--line:#c8ccd4;--pf:"Segoe UI","Microsoft YaHei",sans-serif}
&[data-platform=xp].sa-dark,&[data-platform=win7].sa-dark{--bg:#2b2b2b;--surface:#3a3a3a;--surface2:#444;--line:#555}
& *{box-sizing:border-box}
& [hidden]{display:none !important}
& .sa-scroll{overflow:auto;scrollbar-width:thin;scrollbar-color:var(--fg3) transparent}
& .sa-scroll::-webkit-scrollbar{width:10px;height:10px}
& .sa-scroll::-webkit-scrollbar-thumb{background:var(--fg3);border-radius:10px;border:3px solid transparent;background-clip:content-box}
& .sa-scroll::-webkit-scrollbar-track{background:transparent}
& .sa-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:var(--bh);min-width:0;padding:0 12px;border-radius:var(--rb);
 border:1px solid var(--line);background:var(--surface);color:var(--fg);font:inherit;font-size:inherit;cursor:pointer;white-space:nowrap;flex:none;
 transition:background .15s,border-color .15s,box-shadow .15s,transform .08s,filter .15s;-webkit-tap-highlight-color:transparent}
& .sa-btn:hover{background:var(--surface2)}
& .sa-btn:active{transform:scale(.97)}
& .sa-btn svg{width:16px;height:16px;flex:none}
& .sa-btn.pri{background:var(--accent);border-color:transparent;color:var(--on-accent)}
& .sa-btn.pri:hover{filter:brightness(1.08)}
& .sa-btn.ghost{background:transparent;border-color:transparent}
& .sa-btn.ghost:hover{background:var(--hover)}
& .sa-btn.on{background:var(--tint);color:var(--accent);border-color:transparent}
& .sa-btn.danger{color:var(--danger)}
& .sa-btn.pri.danger{background:var(--danger);color:#fff}
& .sa-btn[disabled]{opacity:.42;pointer-events:none}
& .sa-ib{width:var(--bh);padding:0}
&[data-platform=mac] .sa-btn{border-color:rgba(0,0,0,.1);box-shadow:0 .5px 1px rgba(0,0,0,.12)}
&[data-platform=mac].sa-dark .sa-btn{border-color:rgba(255,255,255,.08);background:#4a4a4d}
&[data-platform=mac] .sa-btn.pri{background:linear-gradient(rgba(255,255,255,.18),rgba(255,255,255,0)) var(--accent)}
&[data-platform=mac] .sa-btn.ghost{box-shadow:none;background:transparent}
&[data-platform=ios] .sa-btn{border:0;background:rgba(120,120,128,.14);color:var(--accent);font-weight:500}
&[data-platform=ios] .sa-btn.pri{background:var(--accent);color:#fff}
&[data-platform=ios] .sa-btn.ghost{background:transparent}
&[data-platform=win] .sa-btn{border-color:rgba(0,0,0,.07);border-bottom-color:rgba(0,0,0,.18);background:rgba(255,255,255,.75)}
&[data-platform=win].sa-dark .sa-btn{border-color:rgba(255,255,255,.07);border-top-color:rgba(255,255,255,.1);background:rgba(255,255,255,.06)}
&[data-platform=win] .sa-btn.pri{background:var(--accent);border-color:rgba(255,255,255,.08);border-bottom-color:rgba(0,0,0,.3)}
&[data-platform=win] .sa-btn.ghost{background:transparent;border-color:transparent}
&[data-platform=win] .sa-btn:active{transform:none;opacity:.8}
&[data-platform=android] .sa-btn,&[data-platform=chrome] .sa-btn{border:0;background:var(--surface2);font-weight:500;letter-spacing:.01em;padding:0 16px}
&[data-platform=chrome] .sa-btn{border:1px solid var(--line);background:transparent;color:var(--accent)}
&[data-platform=android] .sa-btn.pri,&[data-platform=chrome] .sa-btn.pri{background:var(--accent);color:var(--on-accent);border-color:transparent}
&[data-platform=android] .sa-btn.ghost,&[data-platform=chrome] .sa-btn.ghost{background:transparent;border-color:transparent;color:var(--accent)}
&[data-platform=android] .sa-ib,&[data-platform=chrome] .sa-ib{padding:0;border-radius:50%;color:var(--fg)}
&[data-platform=gnome] .sa-btn{border:0;background:rgba(0,0,0,.075);font-weight:600}
&[data-platform=gnome].sa-dark .sa-btn{background:rgba(255,255,255,.1)}
&[data-platform=gnome] .sa-btn.pri{background:var(--accent);color:#fff}
&[data-platform=gnome] .sa-btn.ghost{background:transparent}
&[data-platform=xp] .sa-btn{border:1px solid #003c74;border-radius:3px;background:linear-gradient(180deg,#fff 0%,#f3f2ec 70%,#d7d2c5 100%);color:#000;padding:0 10px;box-shadow:inset -1px -1px 0 rgba(0,0,0,.06)}
&[data-platform=xp] .sa-btn:hover{box-shadow:inset 0 -2px 0 #e5a01a,inset 0 2px 0 #fbe2a3,inset 2px 0 0 #fad38b,inset -2px 0 0 #fad38b}
&[data-platform=xp] .sa-btn:active{transform:none;background:linear-gradient(#e3e1d8,#efeee8)}
&[data-platform=xp] .sa-btn.pri{box-shadow:inset 0 0 0 1px #c3d5fd,inset 0 -2px 0 #8cb4f2;font-weight:700}
&[data-platform=xp] .sa-btn.on{background:linear-gradient(#e3e1d8,#f4f3ee);box-shadow:inset 1px 1px 2px rgba(0,0,0,.25)}
&[data-platform=xp] .sa-btn.ghost{border-color:transparent;background:transparent;box-shadow:none}
&[data-platform=xp] .sa-btn.ghost:hover{border-color:#aca899;background:#fff}
&[data-platform=win7] .sa-btn{border:1px solid #707070;border-radius:3px;color:#000;padding:0 11px;background:linear-gradient(#f2f2f2 0%,#ebebeb 45%,#dddddd 50%,#cfcfcf 100%);box-shadow:inset 0 0 0 1px rgba(255,255,255,.75)}
&[data-platform=win7] .sa-btn:hover{border-color:#3c7fb1;background:linear-gradient(#eaf6fd 0%,#d9f0fc 45%,#bee6fd 50%,#a7d9f5 100%)}
&[data-platform=win7] .sa-btn:active{transform:none;border-color:#2c628b;background:linear-gradient(#e5f4fc,#c4e5f6 45%,#98d1ef 50%,#68b3db)}
&[data-platform=win7] .sa-btn.pri{border-color:#3c7fb1;box-shadow:inset 0 0 0 1px #c5eafb}
&[data-platform=win7] .sa-btn.on{border-color:#2c628b;background:linear-gradient(#e5f4fc,#c4e5f6 45%,#98d1ef 50%,#68b3db)}
&[data-platform=win7] .sa-btn.ghost{border-color:transparent;background:transparent;box-shadow:none}
&[data-platform=win7] .sa-btn.ghost:hover{border-color:#a8d8eb;background:linear-gradient(#f5fbfd,#e3f3fb)}
&[data-platform=xp].sa-dark .sa-btn,&[data-platform=win7].sa-dark .sa-btn{color:#eee;border-color:#111;background:linear-gradient(#555,#3a3a3a 50%,#2e2e2e)}
& .sa-input,& .sa-select{height:var(--bh);padding:0 10px;border-radius:var(--rb);border:1px solid var(--line);background:var(--surface);color:var(--fg);font:inherit;font-size:inherit;outline:none;min-width:0;
 user-select:text;-webkit-user-select:text;transition:border-color .15s,box-shadow .15s}
& textarea.sa-input{height:auto;padding:8px 10px;resize:none;line-height:1.5}
& .sa-select{padding-right:6px;cursor:pointer;user-select:none}
& .sa-input:focus,& .sa-select:focus{border-color:var(--accent);box-shadow:0 0 0 3px var(--tint)}
& .sa-input::placeholder{color:var(--fg3)}
&[data-platform=ios] .sa-input,&[data-platform=ios] .sa-select{border:0;background:rgba(118,118,128,.12)}
&[data-platform=android] .sa-input,&[data-platform=android] .sa-select,&[data-platform=chrome] .sa-input,&[data-platform=chrome] .sa-select{border-radius:8px;border-color:var(--fg3);background:transparent}
&[data-platform=win] .sa-input,&[data-platform=win] .sa-select{border-bottom-color:rgba(0,0,0,.4)}
&[data-platform=win] .sa-input:focus{box-shadow:inset 0 -2px 0 var(--accent);border-color:var(--line)}
&[data-platform=xp] .sa-input,&[data-platform=xp] .sa-select{border:1px solid #7f9db9;border-radius:0;box-shadow:none}
&[data-platform=win7] .sa-input,&[data-platform=win7] .sa-select{border:1px solid #abadb3;border-top-color:#a0a0a0;border-radius:2px;box-shadow:none}
&[data-platform=win7] .sa-input:hover,&[data-platform=win7] .sa-input:focus{border-color:#3d7bad}
& .sa-seg{display:inline-flex;gap:2px;padding:2px;border-radius:calc(var(--rb) + 2px);background:var(--surface2);min-width:0}
& .sa-seg>button{appearance:none;flex:1;border:0;background:transparent;color:var(--fg2);font:inherit;padding:0 10px;height:calc(var(--bh) - 4px);border-radius:var(--rb);cursor:pointer;white-space:nowrap;min-width:0;overflow:hidden;text-overflow:ellipsis}
& .sa-seg>button:hover{color:var(--fg)}
& .sa-seg>button.on{background:var(--surface);color:var(--fg);box-shadow:0 1px 3px rgba(0,0,0,.14);font-weight:600}
&.sa-dark .sa-seg>button.on{background:#5b5b60}
&[data-platform=android] .sa-seg,&[data-platform=chrome] .sa-seg{background:transparent;padding:0;gap:0;border:1px solid var(--fg3);border-radius:20px;overflow:hidden}
&[data-platform=android] .sa-seg>button,&[data-platform=chrome] .sa-seg>button{border-radius:0;height:calc(var(--bh) - 4px);border-left:1px solid var(--fg3)}
&[data-platform=android] .sa-seg>button:first-child,&[data-platform=chrome] .sa-seg>button:first-child{border-left:0}
&[data-platform=android] .sa-seg>button.on,&[data-platform=chrome] .sa-seg>button.on{background:var(--surface2);box-shadow:none;color:var(--fg)}
&[data-platform=win] .sa-seg>button.on{box-shadow:0 1px 2px rgba(0,0,0,.12),inset 0 -2px 0 var(--accent)}
&[data-platform=xp] .sa-seg,&[data-platform=win7] .sa-seg{background:transparent;padding:0;gap:0}
&[data-platform=xp] .sa-seg>button,&[data-platform=win7] .sa-seg>button{border:1px solid var(--line);margin-left:-1px;border-radius:0;color:var(--fg);background:linear-gradient(#fff,#ecebe6)}
&[data-platform=xp] .sa-seg>button.on,&[data-platform=win7] .sa-seg>button.on{background:linear-gradient(#dcdad0,#f3f2ec);box-shadow:inset 1px 1px 2px rgba(0,0,0,.2)}
&[data-platform=win7] .sa-seg>button.on{background:linear-gradient(#e5f4fc,#c4e5f6 45%,#98d1ef 50%,#a9dcf4)}
& .sa-card{background:var(--surface);border-radius:var(--r);box-shadow:var(--shadow)}
&[data-platform=win] .sa-card,&[data-platform=gnome] .sa-card{box-shadow:0 0 0 1px var(--line),0 1px 3px rgba(0,0,0,.05)}
&[data-platform=android] .sa-card,&[data-platform=chrome] .sa-card{box-shadow:none}
&[data-platform=xp] .sa-card,&[data-platform=win7] .sa-card{box-shadow:none;border:1px solid var(--line)}
& .sa-chip{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 9px;border-radius:12px;background:var(--surface2);color:var(--fg2);font-size:12px;white-space:nowrap}
& .sa-badge{display:inline-block;min-width:18px;padding:0 5px;border-radius:9px;background:var(--accent);color:var(--on-accent);font-size:11px;line-height:18px;text-align:center}
& .sa-kbd{display:inline-block;padding:0 5px;border-radius:4px;border:1px solid var(--line);border-bottom-width:2px;font:11px/16px var(--mono);color:var(--fg2)}
& .sa-sw{appearance:none;-webkit-appearance:none;position:relative;width:38px;height:22px;border-radius:11px;background:var(--fg3);cursor:pointer;transition:background .2s;flex:none;margin:0;outline:none}
& .sa-sw::after{content:"";position:absolute;left:2px;top:2px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .2s}
& .sa-sw:checked{background:var(--accent)}
& .sa-sw:checked::after{transform:translateX(16px)}
&[data-platform=ios] .sa-sw{width:51px;height:31px;border-radius:16px;background:rgba(120,120,128,.24)}
&[data-platform=ios] .sa-sw::after{width:27px;height:27px}
&[data-platform=ios] .sa-sw:checked{background:#34c759}
&[data-platform=ios] .sa-sw:checked::after{transform:translateX(20px)}
&[data-platform=android] .sa-sw,&[data-platform=chrome] .sa-sw{width:46px;height:26px;border-radius:13px;background:var(--surface2);box-shadow:inset 0 0 0 2px var(--fg3)}
&[data-platform=android] .sa-sw::after,&[data-platform=chrome] .sa-sw::after{left:6px;top:6px;width:14px;height:14px;background:var(--fg3);box-shadow:none}
&[data-platform=android] .sa-sw:checked,&[data-platform=chrome] .sa-sw:checked{background:var(--accent);box-shadow:none}
&[data-platform=android] .sa-sw:checked::after,&[data-platform=chrome] .sa-sw:checked::after{transform:translateX(18px) scale(1.5);background:#fff}
&[data-platform=win] .sa-sw{width:40px;height:20px;background:transparent;box-shadow:inset 0 0 0 1px var(--fg2)}
&[data-platform=win] .sa-sw::after{left:4px;top:4px;width:12px;height:12px;background:var(--fg2);box-shadow:none}
&[data-platform=win] .sa-sw:checked{background:var(--accent);box-shadow:none}
&[data-platform=win] .sa-sw:checked::after{transform:translateX(20px);background:#fff}
&[data-platform=xp] .sa-sw,&[data-platform=win7] .sa-sw{width:13px;height:13px;border-radius:2px;background:#fff;box-shadow:inset 0 0 0 1px #1c5180}
&[data-platform=xp] .sa-sw::after,&[data-platform=win7] .sa-sw::after{display:none}
&[data-platform=xp] .sa-sw:checked,&[data-platform=win7] .sa-sw:checked{background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 13 13'%3E%3Cpath d='M3 6.5l2.3 2.3L10 4' fill='none' stroke='%2321a121' stroke-width='2'/%3E%3C/svg%3E") center/13px no-repeat}
& .sa-range{appearance:none;-webkit-appearance:none;height:20px;background:transparent;cursor:pointer;min-width:0;margin:0}
& .sa-range::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:linear-gradient(var(--accent),var(--accent)) 0/var(--p,50%) 100% no-repeat,var(--surface2)}
& .sa-range::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;margin-top:-6px;border-radius:50%;background:#fff;border:0;box-shadow:0 0 0 1px rgba(0,0,0,.12),0 1px 3px rgba(0,0,0,.3)}
& .sa-range::-moz-range-track{height:4px;border-radius:2px;background:var(--surface2)}
& .sa-range::-moz-range-progress{height:4px;border-radius:2px;background:var(--accent)}
& .sa-range::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#fff;border:0;box-shadow:0 0 0 1px rgba(0,0,0,.12),0 1px 3px rgba(0,0,0,.3)}
&[data-platform=android] .sa-range::-webkit-slider-thumb,&[data-platform=chrome] .sa-range::-webkit-slider-thumb{background:var(--accent);box-shadow:none}
&[data-platform=win] .sa-range::-webkit-slider-thumb{background:var(--accent);box-shadow:0 0 0 4px var(--surface),0 0 0 5px var(--line)}
& .sa-cover{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;padding:16px;
 background:rgba(245,245,247,.72);background:color-mix(in srgb,var(--bg) 74%,transparent);-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px);animation:$K-fade .18s}
& .sa-cover[hidden]{display:none}
& .sa-cover-card{text-align:center;max-width:320px;width:100%}
& .sa-cover-card h2{margin:0 0 6px;font-size:26px;line-height:1.2}
& .sa-cover-card p{margin:0 0 14px;color:var(--fg2)}
& .sa-cover-card .sa-row{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
& .sa-ov{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.32);animation:$K-fade .15s}
& .sa-dlg{background:var(--surface);color:var(--fg);border-radius:calc(var(--r) + 2px);box-shadow:0 12px 40px rgba(0,0,0,.3);padding:18px;width:100%;max-width:380px;max-height:100%;overflow:auto;animation:$K-pop .18s}
& .sa-dlg-t{margin:0 0 10px;font-size:1.15em;font-weight:600}
& .sa-dlg-b{color:var(--fg2)}
& .sa-dlg-b:empty{display:none}
& .sa-dlg-f{display:flex;justify-content:flex-end;gap:8px;margin-top:16px;flex-wrap:wrap}
&[data-platform=ios] .sa-dlg{max-width:300px;text-align:center;border-radius:14px;background:rgba(242,242,247,.96)}
&[data-platform=ios].sa-dark .sa-dlg{background:rgba(44,44,46,.96)}
&[data-platform=ios] .sa-dlg-f{justify-content:stretch}
&[data-platform=ios] .sa-dlg-f .sa-btn{flex:1}
&[data-platform=android] .sa-dlg,&[data-platform=chrome] .sa-dlg{border-radius:28px;padding:22px}
&[data-platform=xp] .sa-dlg{border:3px solid #0055e5;border-radius:7px 7px 0 0;padding:0 12px 12px;background:#ece9d8}
&[data-platform=xp] .sa-dlg-t{margin:0 -12px 12px;padding:5px 10px;font-size:13px;font-weight:700;color:#fff;background:linear-gradient(#0a62e8,#0546c8 30%,#0b56dc 80%,#0846c2);text-shadow:1px 1px #0f1089}
&[data-platform=win7] .sa-dlg{border:1px solid #6b7d93;border-radius:6px;padding:0 12px 12px;background:#f0f0f0}
&[data-platform=win7] .sa-dlg-t{margin:0 -12px 12px;padding:7px 10px;font-size:12px;font-weight:400;background:linear-gradient(#dbe8f7,#c2d6ef);border-radius:5px 5px 0 0}
&[data-platform=xp].sa-dark .sa-dlg,&[data-platform=win7].sa-dark .sa-dlg{background:#333}
& .sa-toast{position:absolute;left:50%;bottom:22px;z-index:80;transform:translate(-50%,12px);max-width:calc(100% - 32px);padding:8px 14px;border-radius:var(--rb);
 background:rgba(32,32,34,.92);color:#fff;font-size:13px;box-shadow:0 4px 18px rgba(0,0,0,.25);opacity:0;pointer-events:none;transition:opacity .2s,transform .2s;text-align:center}
& .sa-toast.show{opacity:1;transform:translate(-50%,0)}
&[data-platform=android] .sa-toast{border-radius:4px;left:16px;right:16px;transform:translateY(12px);max-width:none;text-align:left}
&[data-platform=android] .sa-toast.show{transform:none}
& .sa-menu{position:absolute;z-index:70;min-width:150px;max-width:260px;padding:4px;border-radius:var(--r);background:var(--surface);border:1px solid var(--line);box-shadow:0 8px 28px rgba(0,0,0,.2);animation:$K-pop .12s}
& .sa-mi{display:flex;align-items:center;gap:8px;width:100%;border:0;background:transparent;color:var(--fg);font:inherit;text-align:left;padding:6px 10px;border-radius:calc(var(--r) - 4px);cursor:pointer;white-space:nowrap}
& .sa-mi:hover{background:var(--accent);color:var(--on-accent)}
& .sa-mi.danger{color:var(--danger)}
& .sa-mi.danger:hover{background:var(--danger);color:#fff}
& .sa-msep{height:1px;margin:4px 6px;background:var(--line)}
&[data-platform=xp] .sa-menu{border-radius:0;border-color:#aca899;padding:2px;box-shadow:2px 2px 3px rgba(0,0,0,.3)}
&[data-platform=xp] .sa-mi{border-radius:0;padding:4px 18px}
&[data-platform=xp] .sa-mi:hover{background:#316ac5}
&[data-platform=win] .sa-mi:hover,&[data-platform=gnome] .sa-mi:hover,&[data-platform=android] .sa-mi:hover,&[data-platform=chrome] .sa-mi:hover{background:var(--hover);color:var(--fg)}
& .sa-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--fg3);text-align:center;padding:24px}
& .sa-w100{width:100%}
@keyframes $K-fade{from{opacity:0}to{opacity:1}}
@keyframes $K-pop{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
`;

  function css(id, appCss) {
    const sid = 'ossim-sa-css-' + id;
    if (document.getElementById(sid)) return;
    const el = document.createElement('style');
    el.id = sid;
    el.textContent = (BASE + (appCss || '')).replace(/\$K/g, 'ossim-sa-' + id).replace(/&/g, '.ossim-sa-' + id);
    document.head.appendChild(el);
  }
  const isTyping = el => !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) &&
    !(el.tagName === 'INPUT' && /^(checkbox|radio|range|color|button|submit)$/.test(el.type));
  const pad = u.pad;
  function fmtTime(sec) {
    sec = Math.max(0, Math.floor(sec));
    const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return h ? h + ':' + pad(m) + ':' + pad(s) : pad(m) + ':' + pad(s);
  }
  function dataURLtoBlob(d) {
    const [head, b64] = d.split(',');
    const mime = (head.match(/data:([^;]+)/) || [])[1] || 'application/octet-stream';
    const bin = atob(b64); const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }
  const blobToDataURL = b => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
  const DIRS_IMG = ['Pictures', '图片', '我的文档\\图片收藏', '我的文档\\My Pictures', '我的图片', 'Documents\\Pictures'];
  const DIRS_DOC = ['Documents', '文档', '我的文档', 'My Documents'];
  const DIRS_DL = ['Downloads', '下载'];
  function pickDir(fs, mime) {
    const list = (/^image\//.test(mime) ? DIRS_IMG : []).concat(DIRS_DOC, DIRS_DL);
    for (const d of list) {
      const p = fs.norm(fs.sep === '/' ? d.replace(/\\/g, '/') : d, fs.home);
      try { if (fs.isDir(p)) return p; } catch (e) {}
    }
    return fs.home;
  }

  function setup(root, api, id, appCss) {
    css(id, appCss);
    const offs = [], rfns = [], tfns = [];
    let ro = null, actx = null;
    root.tabIndex = -1;
    const c = {
      root, api, u, h: u.h, esc: u.esc, store: api.store, fmtTime, isTyping,
      $: s => root.querySelector(s),
      $$: s => Array.from(root.querySelectorAll(s)),
      on(el, type, sel, fn, o) { const off = u.on(el, type, sel, fn, o); offs.push(off); return off; },
      listen(t, type, fn, o) { t.addEventListener(type, fn, o); const off = () => t.removeEventListener(type, fn, o); offs.push(off); return off; },
      timeout(fn, ms) { const t = setTimeout(fn, ms); offs.push(() => clearTimeout(t)); return t; },
      interval(fn, ms) { const t = setInterval(fn, ms); offs.push(() => clearInterval(t)); return t; },
      cleanup(fn) { offs.push(fn); },
      typing: e => isTyping(e && e.target),
      modal: () => !!root.querySelector(':scope > .sa-ov'),
      focus() { try { root.focus({ preventScroll: true }); } catch (e) {} },
      var: n => getComputedStyle(root).getPropertyValue(n).trim(),
      platform: () => root.getAttribute('data-platform') || 'generic',
      dark: () => root.classList.contains('sa-dark'),
      /* requestAnimationFrame 循环：fn(dt 秒, 时间戳) */
      loop(fn) {
        let rid = 0, last = 0, run = false;
        const step = t => { if (!run) return; const dt = last ? Math.min(0.05, (t - last) / 1000) : 0; last = t; fn(dt, t); if (run) rid = requestAnimationFrame(step); };
        const L = { start() { if (run) return; run = true; last = 0; rid = requestAnimationFrame(step); }, stop() { run = false; cancelAnimationFrame(rid); }, get running() { return run; } };
        offs.push(() => L.stop());
        return L;
      },
      onResize(fn) { if (fn) rfns.push(fn); return c; },
      onTheme(fn) { tfns.push(fn); return c; },
      onKey(fn) { return c.listen(root, 'keydown', e => { if (!c.modal()) fn(e); }); },
      size: () => ({ w: root.clientWidth, h: root.clientHeight }),
      /* 共享的 AudioContext（卸载时关闭） */
      audio() {
        if (!actx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return null;
          actx = new AC();
        }
        if (actx.state === 'suspended') actx.resume().catch(() => {});
        return actx;
      },
      hasAudio: () => !!actx,
      toast(msg, ms) {
        let t = root.querySelector(':scope > .sa-toast');
        if (!t) { t = u.h('<div class="sa-toast" role="status"></div>'); root.appendChild(t); }
        t.textContent = msg; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show');
        clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), ms || 1900);
      },
      /* 应用内模态框：{ title, text|html, buttons:[{label,value,pri,danger,validate(body)}], onOpen(body,close), cls, dismiss } → Promise<value|null> */
      dialog(o) {
        return new Promise(res => {
          const ov = u.h('<div class="sa-ov"><div class="sa-dlg" role="dialog"></div></div>');
          const d = ov.firstChild;
          if (o.cls) d.classList.add(...o.cls.split(' '));
          if (o.width) d.style.maxWidth = o.width + 'px';
          d.innerHTML = (o.title ? '<h3 class="sa-dlg-t">' + u.esc(o.title) + '</h3>' : '') + '<div class="sa-dlg-b"></div><div class="sa-dlg-f"></div>';
          const body = d.querySelector('.sa-dlg-b'), foot = d.querySelector('.sa-dlg-f');
          if (o.html != null) body.innerHTML = o.html; else if (o.text) body.textContent = o.text;
          const btns = o.buttons || [{ label: '确定', value: true, pri: true }];
          btns.forEach((b, i) => {
            const el = u.h('<button class="sa-btn' + (b.pri ? ' pri' : '') + (b.danger ? ' danger' : '') + '" data-i="' + i + '"></button>');
            el.textContent = b.label; foot.appendChild(el);
          });
          let done = false;
          const close = v => { if (done) return; done = true; ov.remove(); c.focus(); res(v === undefined ? null : v); };
          foot.addEventListener('click', e => {
            const el = e.target.closest('[data-i]'); if (!el) return;
            const b = btns[+el.dataset.i];
            if (b.validate && !b.validate(body)) return;
            close(typeof b.value === 'function' ? b.value(body) : b.value);
          });
          ov.addEventListener('keydown', e => {
            e.stopPropagation();
            if (e.key === 'Escape') { e.preventDefault(); close(null); }
            else if (e.key === 'Enter' && !(e.target.tagName === 'TEXTAREA') && !e.target.closest('.sa-dlg-f')) {
              const pi = btns.findIndex(b => b.pri); if (pi >= 0) { e.preventDefault(); foot.querySelector('[data-i="' + pi + '"]').click(); }
            }
          });
          ov.addEventListener('pointerdown', e => { if (e.target === ov && o.dismiss !== false) close(null); });
          root.appendChild(ov);
          if (o.onOpen) o.onOpen(body, close);
          const f = body.querySelector('input:not([type=checkbox]):not([type=radio]),textarea,select') || foot.querySelector('.pri') || foot.lastChild;
          setTimeout(() => { try { f && f.focus({ preventScroll: true }); if (f && f.select && f.tagName === 'INPUT') f.select(); } catch (e) {} }, 20);
        });
      },
      confirm(text, ok, danger, detail) {
        return c.dialog({ title: text, text: detail || '', buttons: [{ label: '取消', value: false }, { label: ok || '确定', value: true, pri: true, danger: !!danger }] }).then(v => !!v);
      },
      prompt(title, val, ph) {
        return c.dialog({
          title, html: '<input class="sa-input sa-w100" maxlength="80">',
          onOpen(b) { const i = b.querySelector('input'); i.value = val || ''; i.placeholder = ph || ''; },
          buttons: [{ label: '取消', value: null }, { label: '确定', pri: true, value: b => b.querySelector('input').value.trim() }]
        });
      },
      /* 弹出菜单：items = [{ label, value, danger } | '-'] → Promise<value|null> */
      menu(anchor, items, pos) {
        return new Promise(res => {
          const m = u.h('<div class="sa-menu" role="menu"></div>');
          items.forEach((it, i) => {
            if (it === '-') { m.appendChild(u.h('<div class="sa-msep"></div>')); return; }
            const b = u.h('<button class="sa-mi' + (it.danger ? ' danger' : '') + '" data-i="' + i + '"></button>');
            b.textContent = it.label; m.appendChild(b);
          });
          root.appendChild(m);
          const rr = root.getBoundingClientRect(), sc = rr.width / (root.offsetWidth || 1) || 1;
          let x, y;
          if (pos) { x = pos.x; y = pos.y; }
          else { const ar = anchor.getBoundingClientRect(); x = (ar.left - rr.left) / sc; y = (ar.bottom - rr.top) / sc + 4; if (x + m.offsetWidth > root.clientWidth) x = (ar.right - rr.left) / sc - m.offsetWidth; }
          if (y + m.offsetHeight > root.clientHeight - 4) y = Math.max(4, (pos ? y : (anchor.getBoundingClientRect().top - rr.top) / sc - 4) - m.offsetHeight);
          m.style.left = Math.max(4, Math.min(x, root.clientWidth - m.offsetWidth - 4)) + 'px';
          m.style.top = Math.max(4, y) + 'px';
          let done = false;
          const close = v => { if (done) return; done = true; m.remove(); document.removeEventListener('pointerdown', out, true); root.removeEventListener('keydown', key, true); res(v === undefined ? null : v); };
          const out = e => { if (!m.contains(e.target)) { if (anchor && anchor.contains && anchor.contains(e.target)) e.stopPropagation(); close(null); } };
          const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(null); } };
          m.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) close(items[+b.dataset.i].value); });
          setTimeout(() => { if (!done) document.addEventListener('pointerdown', out, true); }, 0);
          root.addEventListener('keydown', key, true);
          offs.push(() => close(null));
        });
      },
      /* 保存文件：有系统文件系统时写入"文档/图片"，否则浏览器下载。data = 字符串 | Blob | dataURL */
      async save(name, data, mime) {
        mime = mime || 'text/plain';
        const fs = api.fs;
        if (fs) {
          try {
            const dir = pickDir(fs, mime);
            const dot = name.lastIndexOf('.');
            const nm = fs.uniqueName(dir, dot > 0 ? name.slice(0, dot) : name, dot > 0 ? name.slice(dot) : '');
            const p = fs.norm(nm, dir);
            let d = data;
            if (d instanceof Blob) d = /^image\//.test(mime) ? await blobToDataURL(d) : await d.text();
            fs.write(p, d, { mime });
            c.toast('已保存到 ' + (fs.display ? fs.display(p) : p), 2600);
            return p;
          } catch (e) { console.warn('[storeapps] 写入文件失败，改为下载', e); }
        }
        const blob = data instanceof Blob ? data : (typeof data === 'string' && /^data:/.test(data)) ? dataURLtoBlob(data) : new Blob([data], { type: mime + ';charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = name; a.style.display = 'none';
        root.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        c.toast('已下载 ' + name);
        return true;
      },
      /* 平台对应的应用内文字色/画布配色辅助 */
      done(extra) {
        extra = extra || {};
        return {
          destroy() { try { extra.destroy && extra.destroy(); } catch (e) { console.error(e); } c.destroy(); },
          setTheme(t) { tfns.forEach(f => { try { f(t); } catch (e) { console.error(e); } }); }
        };
      },
      destroy() {
        offs.splice(0).forEach(f => { try { f(); } catch (e) {} });
        if (actx) { try { actx.close(); } catch (e) {} actx = null; }
      }
    };
    /* 尺寸档位类：sa-xs <400、sa-sm <560、sa-lg ≥760；sa-short 高 <520、sa-tiny 高 <420 */
    const sizeCls = () => {
      const w = root.clientWidth, h = root.clientHeight;
      if (!w || !h) return;
      const cl = root.classList;
      cl.toggle('sa-xs', w < 400); cl.toggle('sa-sm', w < 560); cl.toggle('sa-lg', w >= 760);
      cl.toggle('sa-short', h < 520); cl.toggle('sa-tiny', h < 420);
      rfns.forEach(f => { try { f(w, h); } catch (e) { console.error(e); } });
    };
    if (window.ResizeObserver) { ro = new ResizeObserver(sizeCls); ro.observe(root); offs.push(() => ro.disconnect()); }
    else c.listen(window, 'resize', sizeCls);
    c.relayout = sizeCls;
    /* .sa-range 的已填充部分（--p）：原来没人设置，一直停在 50%，拖动时只有圆点在动。
       拖动时（input 事件）只改这一个样式；新渲染出来的滑块由 MutationObserver 补一次；程序改了 value 的调 c.syncRanges() */
    const syncRange = r => { const mn = r.min === '' ? 0 : +r.min, mx = r.max === '' ? 100 : +r.max; r.style.setProperty('--p', ((+r.value - mn) / ((mx - mn) || 1) * 100).toFixed(2) + '%'); };
    c.syncRanges = () => root.querySelectorAll('.sa-range').forEach(syncRange);
    c.listen(root, 'input', e => { if (e.target.classList && e.target.classList.contains('sa-range')) syncRange(e.target); });
    if (window.MutationObserver) { const mo = new MutationObserver(c.syncRanges); mo.observe(root, { childList: true, subtree: true }); offs.push(() => mo.disconnect()); }
    /* 焦点：点击非输入区域时把焦点留在应用根上，让键盘操作只作用于当前应用；按钮不抢走输入框焦点 */
    c.listen(root, 'pointerdown', e => {
      const t = e.target;
      if (isTyping(t) || t.closest('input,textarea,select,[contenteditable="true"],.sa-menu')) return;
      if (t.closest('button')) {
        e.preventDefault();
        if (isTyping(document.activeElement) && root.contains(document.activeElement)) return;
      }
      c.focus();
    }, true);
    setTimeout(() => { sizeCls(); if (!root.contains(document.activeElement)) c.focus(); }, 0);
    return c;
  }

  NS.kit = { setup, css, fmtTime, isTyping, dataURLtoBlob, blobToDataURL };
  /* 应用文件统一入口：K.app(id, mount) —— 等本库就绪再注册 */
  NS.kit.app = (id, mount) => OSSim.storeApps.define(id, { mount });
})();
