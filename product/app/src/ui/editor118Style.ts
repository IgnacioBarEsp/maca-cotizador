// Estilos del Editor 117/118 web (P-134, W3). CSS canónico v1.18 con scope .m118-editor.
// Valores copiados de evidence/codigo-v118-src (proto-fotos.html, modulo/papeles.js, modulo/tablas.js).
// No usa shareCardStyle117 ni estilos RN viejos. Tokens de día/noche propios + fallback a --m118-* del marco W1.

const RUIDO = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45  0 0 0 0 .35  0 0 0 0 .2  0 0 0 .1 -.03'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const FIBRA = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35  0 0 0 0 .22  0 0 0 0 .08  0 0 0 .5 -.18'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E\")";
const GRAIN_DAY = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .33 0 0 0 0 .27 0 0 0 0 .2 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const GRAIN_NIGHT = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const MADERA = (b: string) => `radial-gradient(circle at 23% 37%,rgb(84 56 28 / .16) 0 .6px,transparent 1.2px) 0 0/37px 29px ${b},radial-gradient(circle at 71% 64%,rgb(255 246 226 / .3) 0 .8px,transparent 1.4px) 5px 9px/23px 31px ${b},repeating-linear-gradient(88deg,transparent 0 23px,rgb(90 60 30 / .06) 23px 24px,transparent 24px 61px) ${b},linear-gradient(172deg,#cba36c,#b98f59) ${b}`;
const MADERA_N = (b: string) => `radial-gradient(circle at 23% 37%,rgb(0 0 0 / .18) 0 .6px,transparent 1.2px) 0 0/37px 29px ${b},linear-gradient(172deg,#6f5636,#5b4529) ${b}`;
const svgUrl = (s: string) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
const PINZA_SVG = svgUrl("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 24'><defs><linearGradient id='m' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f1f3f5'/><stop offset='.5' stop-color='#bcc3ca'/><stop offset='1' stop-color='#8e969e'/></linearGradient></defs><path d='M33 10V6a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v4' fill='none' stroke='#8b929a' stroke-width='3'/><rect x='5' y='9' width='86' height='13' rx='5' fill='url(#m)' stroke='#7d858d'/><path d='M15 17h66' stroke='#000' stroke-opacity='.16' stroke-width='1.5'/></svg>");
const CORDEL = svgUrl("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 12' preserveAspectRatio='none'><path d='M0 2C30 11 70 11 100 2' fill='none' stroke='#a88458' stroke-width='1.4' vector-effect='non-scaling-stroke'/></svg>");
const CHEV_DAY = svgUrl("<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='#516173' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'><path d='m6 9 6 6 6-6'/></svg>");
const CHEV_NIGHT = svgUrl("<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='#cdc6b8' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'><path d='m6 9 6 6 6-6'/></svg>");

export const editor118Style: string = `
@keyframes r13-trazo{from{clip-path:inset(0 100% 0 0)}}
.m118-editor{
  --fTitle:var(--m118-serif,"MCaslon",Georgia,serif);
  --fBody:var(--m118-sans,"MFranklin","Segoe UI",system-ui,sans-serif);
  --fMoney:var(--fTitle);--fName:var(--fTitle);
  --wTitle:400;--wMoney:400;--wName:400;
  --t:var(--m118-t,1);--td:var(--m118-td,1);
  --t-tap:120ms;--t-ui:180ms;--t-capa:260ms;
  --ease-out:cubic-bezier(.2,.8,.2,1);--ease-io:cubic-bezier(.4,0,.6,1);
  --fs-title:2rem;--fs-money:1.75rem;--fs-sect:1.375rem;--fs-t3:1.25rem;--fs-head:1.0625rem;--fs-body:1rem;--fs-sub:.9375rem;--fs-foot:.8125rem;--fs-cap:.75rem;
  --s1:.25rem;--s2:.5rem;--s3:.75rem;--s4:1rem;--s5:1.25rem;--s6:1.5rem;--s7:2rem;--s8:2.5rem;
  --r-ctl:10px;--r-btn:14px;--r-surface:18px;--r-sheet:24px;--r-pill:999px;
  --rCtl:10px;--rFill:14px;--rCard:18px;--rSheet:24px;--rTile:10px;--r-chip:10px;--r-card:18px;
  --h-sm:2.75rem;--h-ctl:3rem;--h-btn:3.5rem;
  --ink:#183551;--dim:#516173;--rule:#e1d9ca;--rule2:#8e8474;--edge:#778692;--field:#fffdf7;
  --fill:linear-gradient(155deg,#2c5475,#173654 78%);--fillInk:#fffef9;
  --fillShadow:0 2px 4px #17365529,0 7px 14px -9px #1736556b;--e-press:0 2px 4px #17365529,0 7px 14px -9px #1736556b;
  --link:#204766;--focus:#204766;--gold:#805110;--green:#286048;--red:#972e31;
  --selBg:#f5ebd5;--selEdge:#95652a;--selInk:#183551;--selMark:#95652a;--hover:#f3ede2;
  --raised:#fffdf8;--raisedImg:linear-gradient(108deg,#fff5df,#fffdf8 38%,#fffefa 65%,#edf4f7);
  --scrim:#18283a6b;--paper:#fffdf9;--paperInk:#2e4a63;--paperMuted:#4f5964;--paperGold:#755b00;--paperLine:#e4dccd;
  --figure:#1c2630;--photo:#efe5d8;--photoEdge:#c9b59a;--cardShadow:0 1px 2px #4b331b23,0 10px 22px -10px #4e341e55;
  --grain:${GRAIN_DAY};--grainN:${GRAIN_NIGHT};--grainImg:${GRAIN_DAY};--grainImgN:${GRAIN_NIGHT};
  --gLine:#cfbca0;--gSoft:#dbcfbb;--gFaint:#e9e0d2;
  --mat:radial-gradient(circle at 50% 44%,#fbf7ef 0%,#efe5d5 100%);--matRing:#f8f2e6;
  --paperLift:0 1px 0 rgba(140,114,78,.34),0 4px 10px -6px rgba(60,45,25,.22);
  --paperCard:0 1px 0 rgba(120,95,60,.28),0 9px 18px -11px rgba(60,45,25,.28);
  --ctlFlat:rgba(255,253,248,.68);--ctlEdge:rgba(120,108,90,.40);--fieldEdge:#857b6b;--selTint:#f5ebd5;
  --tray:#f2ece1;--card2:#fffdf8;--fieldTint:rgba(168,140,98,.05);--fieldTintOn:rgba(168,140,98,.11);
  --chev:${CHEV_DAY};
  --switchOff:#778692;--switchOn:#95652a;--knob:#fffef9;--offBg:#eae3d6;--offInk:#525c66;
  --inkPress:inset 0 1px 2px rgba(60,45,25,.14);--stepRing:#8f7350;
  --ticket-paper:#fffdf6;--ticket-texture:${RUIDO};
  position:relative;width:100%;min-width:0;box-sizing:border-box;
  color:var(--ink);font:400 calc(var(--fs-body)*var(--t))/1.5 var(--fBody);overflow-wrap:break-word;
  -webkit-text-size-adjust:100%;
}
.m118-editor[data-night="true"]{
  --ink:#f2e6d2;--dim:#cdc6b8;--rule:#3b4f5c;--rule2:#8e8474;--edge:#90a2aa;--field:#1c2c38;
  --fill:linear-gradient(150deg,#f3e6d2,#e6d3b3);--fillInk:#16232d;--fillShadow:0 2px 6px #0000004d;--e-press:0 2px 6px #0000004d;
  --link:#c8dfee;--focus:#c8dfee;--gold:#efc17b;--green:#a9d8b7;--red:#ffb5a8;
  --selBg:#38302b;--selEdge:#efc17b;--selInk:#f2e6d2;--selMark:#efc17b;--hover:#20323f;
  --raised:#263946;--raisedImg:linear-gradient(115deg,#263946,#202e39 66%,#302f31);
  --scrim:#05090dcc;--paper:#e9e1d3;--paperLine:#cfc5b3;--cardShadow:none;
  --grain:${GRAIN_NIGHT};--grainN:${GRAIN_NIGHT};--grainImg:${GRAIN_NIGHT};--grainImgN:${GRAIN_NIGHT};
  --gLine:#7a6c51;--gSoft:#534f43;--gFaint:#393c39;
  --mat:radial-gradient(circle at 50% 44%,#293843 0%,#1e2b34 100%);--matRing:#192731;
  --paperLift:0 1px 0 rgba(0,0,0,.36);--paperCard:0 1px 0 rgba(0,0,0,.45);
  --ctlFlat:rgba(28,44,56,.55);--ctlEdge:rgba(154,172,180,.32);--fieldEdge:#7a8d99;--selTint:#38302b;
  --tray:#252e32;--card2:#263946;--fieldTint:rgba(255,255,255,.04);--fieldTintOn:rgba(255,255,255,.08);
  --chev:${CHEV_NIGHT};
  --switchOff:#808d9a;--switchOn:#efc17b;--knob:#16232d;--offBg:#2b3c48;--offInk:#cdc6b8;
  --inkPress:inset 0 1px 2px rgba(0,0,0,.28);--stepRing:#b59a72;
  --ticket-paper:#24303a;--ticket-texture:none;
}
.m118-editor *,.m118-editor *::before,.m118-editor *::after{box-sizing:border-box}
.m118-editor button{font:inherit;color:inherit;cursor:pointer}
.m118-editor h1,.m118-editor h2,.m118-editor h3,.m118-editor p{margin:0}
.m118-editor h1,.m118-editor h2,.m118-editor h3{font-weight:400;text-wrap:balance}
.m118-editor h1{font:400 calc(var(--fs-title)*var(--td))/1.12 var(--fTitle);letter-spacing:0}
.m118-editor .h2{font:400 calc(var(--fs-sect)*var(--td))/1.25 var(--fTitle)}
.m118-editor .h3{font:400 calc(var(--fs-t3)*var(--td))/1.3 var(--fName)}
.m118-editor .small{font-size:calc(var(--fs-foot)*var(--t));line-height:1.45;color:var(--dim)}
.m118-editor .strong{font-weight:600}
.m118-editor .grow{flex:1;min-width:0}
.m118-editor .w-green{color:var(--green)}.m118-editor .w-gold{color:var(--gold)}.m118-editor .w-red{color:var(--red)}
/* .sr canónico: oculto a la vista (clip rect), pero conserva caja de texto como en la referencia */
.m118-editor .sr{position:absolute;width:auto;height:auto;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.m118-editor .money{font-family:var(--fMoney);font-weight:var(--wMoney);font-variant-numeric:tabular-nums lining-nums;color:var(--ink)}
.m118-editor .cts{font-size:.8em}
.m118-editor :is(.small,small) .cts{font-size:1em}
.m118-editor svg.i{width:calc(1.25rem*min(var(--t),1.5));height:calc(1.25rem*min(var(--t),1.5));flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.m118-editor button:focus-visible{outline:2px solid var(--focus);outline-offset:2px}

/* Cifras que ruedan (roll canónico) */
.m118-editor .roll{display:inline-block;white-space:nowrap}
.m118-editor .roll .vis{display:inline-flex;line-height:1.2em;height:1.2em;vertical-align:bottom}
.m118-editor .roll .dg{display:inline-block;height:1.2em;overflow:hidden}
.m118-editor .roll .col{display:flex;flex-direction:column;transition:transform var(--t-capa) var(--ease-out)}
.m118-editor .roll .col span{display:block;height:1.2em;line-height:1.2em;text-align:center}
.m118-editor .roll .ch{display:inline-block;line-height:1.2em}

/* Barra de detalle de respaldo (se oculta si el marco W1 ya montó .m118-appbar) */
.m118-editor .m118-editor-top{display:flex;align-items:center;justify-content:space-between;gap:.5rem;min-height:3.75rem;margin:.25rem 0 0 -.5rem;padding-right:.25rem}
.m118-editor .m118-editor-top .m118-back{display:inline-flex;align-items:center;gap:.4rem;min-height:3rem;min-width:3rem;padding:0 .5rem 0 .25rem;border:0;border-radius:var(--rCtl,10px);background:none;color:var(--link);font:600 calc(.95rem*var(--t))/1.5 var(--fBody);text-align:left}
.m118-editor .m118-editor-top .m118-back svg{width:1.25rem;height:1.25rem;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;display:block}
.m118-editor .m118-editor-top .m118-kebab{width:3rem;height:3rem;min-width:3rem;min-height:3rem;display:grid;place-items:center;border:0;border-radius:var(--rCtl,10px);background:none;color:var(--ink);padding:0}
.m118-editor .m118-editor-top .m118-kebab svg{width:1.25rem;height:1.25rem;display:block;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.m118-frame:has(.m118-appbar) .m118-editor-top{display:none!important}
.m118-frame:has(.m118-editor) .m118-dock{display:none!important}
@media (min-width:1024px){
  .m118-editor .m118-editor-top{margin:1rem 0 0;padding:0}
}

/* Cabecera: foto instantánea con cinta kraft (misma forma que forma.js v1.18), título y pastilla */
.m118-editor .ramo{display:flex;align-items:center;gap:1rem;margin:.25rem 0 .5rem}
.m118-editor .arch{position:relative;overflow:visible!important;box-sizing:border-box;width:4rem;height:5rem;flex:none;display:grid;place-items:stretch!important;padding:3px 3px 9px!important;border-radius:2px!important;background:#fffdf8!important;border:1px solid rgb(60 45 30 / .12)!important;box-shadow:0 1px 1px rgb(60 45 30 / .08),0 6px 10px -6px rgb(60 45 30 / .5)!important;rotate:-2deg}
.m118-editor .arch :is(img,svg){display:block;width:100%!important;height:100%!important;margin:0!important;object-fit:cover!important;object-position:center!important;border-radius:1px;background:radial-gradient(85% 60% at 50% 72%,var(--archHi,#fffaf2),var(--photo));box-shadow:inset 0 0 0 1px rgb(0 0 0 / .06)}
.m118-editor .arch::before{content:"";position:absolute;z-index:1;top:-4px;left:27%;width:46%;height:8px;rotate:-5deg;background:repeating-linear-gradient(-45deg,rgb(255 255 255 / .22) 0 4px,transparent 4px 8px),rgb(216 191 148 / .85);clip-path:polygon(0 0,5% 25%,0 50%,5% 75%,0 100%,100% 100%,95% 75%,100% 50%,95% 25%,100% 0);pointer-events:none}
.m118-editor[data-night="true"] .arch{background:#f4ecdf!important;border-color:rgb(0 0 0 / .2)!important;box-shadow:0 8px 14px -8px rgb(0 0 0 / .7)!important}
.m118-editor[data-night="true"] .arch :is(img,svg){background:radial-gradient(85% 60% at 50% 72%,#2c3a44,#213039)!important}
.m118-editor[data-night="true"] .arch,.m118-editor[data-night="true"] .ph{filter:brightness(.92)}
.m118-editor .ramo .qst{margin:0}
.m118-editor .pill{display:inline-flex;align-items:center;gap:.35rem;max-width:100%;min-height:1.75rem;padding:.15rem .7rem .15rem .55rem;border-radius:999px;background:var(--pillBg,#f2e9d8);color:var(--pillInk,#183551);font:600 calc(.8125rem*var(--t))/1.25 var(--fBody);vertical-align:middle}
.m118-editor .pill svg{width:calc(1rem*min(var(--t),1.5));height:calc(1rem*min(var(--t),1.5));flex:none}
.m118-editor .pill.done{background:var(--pillDone,#e2eee5);color:var(--pillDoneInk,#22573f)}
.m118-editor .pill.quiet{background:none;box-shadow:inset 0 0 0 1px var(--rule2);color:var(--dim)}
.m118-editor .pill.warn{background:var(--selBg,#f5ebd5);color:var(--gold,#805110)}
.m118-editor[data-night="true"] .pill.done{background:#21392b;color:#bfe5cb}
.m118-editor[data-night="true"] .pill.quiet{box-shadow:inset 0 0 0 1px var(--rule2);color:var(--dim)}

/* Tallas y opciones: palabras con trazo, sin cajas */
.m118-editor .segm{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;margin:1.25rem 0 0;padding:4px;border:0;border-radius:0;background:none;box-shadow:none;overflow:visible}
.m118-editor .segm button{position:relative;min-height:var(--h-ctl);display:inline-flex;align-items:center;justify-content:center;gap:.4rem;padding:.3rem .35rem;border:0!important;border-radius:10px;background:none;box-shadow:none!important;color:var(--dim);font:600 calc(var(--fs-sub)*var(--t))/1.15 var(--fBody);text-align:center;line-height:1.15}
.m118-editor .segm button[aria-checked="true"]{color:var(--ink);background:none;box-shadow:none!important}
.m118-editor :is(.segm button,.optab,.ref){transition:transform var(--t-tap,120ms) var(--ease-out,cubic-bezier(.2,.8,.2,1)),color var(--t-ui,180ms) var(--ease-out,cubic-bezier(.2,.8,.2,1))}
.m118-editor :is(.segm button,.optab,.ref):active{transform:scale(.97)}
.m118-editor .w{position:relative;display:inline-block}
.m118-editor .trazo{position:absolute;left:-.14em;bottom:-.46em;width:calc(100% + .28em);height:.5em;overflow:visible;color:var(--selMark);pointer-events:none;animation:r13-trazo var(--t-capa,260ms) var(--ease-io,cubic-bezier(.4,0,.6,1)) backwards}
.m118-editor .trazo path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;vector-effect:non-scaling-stroke}
.m118-editor .segm button .w::after,.m118-editor .optab .w::after,.m118-editor .ref .w::after{content:"";position:absolute;left:.05em;right:.05em;bottom:-.3em;height:2px;background:radial-gradient(circle at 1px 1px,currentColor .8px,transparent 1.1px) 0 0/5px 2px repeat-x;color:var(--dim);opacity:.55;pointer-events:none;transition:opacity var(--t-ui,180ms) var(--ease-out,cubic-bezier(.2,.8,.2,1))}
.m118-editor .segm button .w:has(>.trazo)::after,.m118-editor .optab .w:has(>.trazo)::after,.m118-editor .ref .w:has(>.trazo)::after{opacity:0}
.m118-editor .optabs{display:grid;grid-template-columns:1fr 1fr;gap:.5rem;margin:1.25rem 0 0;padding:0;border:0;background:none;max-width:30rem}
.m118-editor .optab{display:grid;gap:.1rem;min-height:3.5rem;padding:.35rem .25rem;border:0!important;border-radius:0;background:none;box-shadow:none;text-align:left;color:var(--dim);font-size:calc(var(--fs-sub)*var(--t));font-weight:600;line-height:1.2}
.m118-editor .optab[aria-pressed="true"]{background:none;color:var(--ink)}
.m118-editor .optab .small{font-weight:600;color:inherit}
.m118-editor .optab .money{font-size:calc(1.05rem*var(--t));color:inherit}
.m118-editor .optdel{margin-top:.35rem}
.m118-editor .link{display:inline-flex;align-items:center;gap:.4rem;min-height:3rem;min-width:3rem;padding:.25rem .5rem;border:0;border-radius:var(--rCtl);background:none;color:var(--link);font-weight:600;font-size:calc(var(--fs-sub)*var(--t));text-align:left}

/* Rejilla de tres columnas en escritorio */
.m118-editor .cols{display:block}
.m118-editor .cols.c3{--cn:3}
@media (min-width:1024px){
  .m118-editor .cols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 2.75rem;align-items:stretch}
  .m118-editor .cols>div{display:flex;flex-direction:column;min-width:0}
  .m118-editor .only-m{display:none!important}
}
@media (max-width:1023.98px){
  .m118-editor .only-d{display:none!important}
}

/* Tablitas de madera con pinza y hojas de papel */
.m118-editor .tbl-tabla{position:relative;margin:1.7rem -.4rem 0;padding:1.5rem .45rem .5rem;border-radius:14px;background:${MADERA('border-box')};box-shadow:inset 0 1px 0 rgb(255 255 255 / .28),inset 0 -2px 0 rgb(60 35 10 / .22),0 16px 28px -20px rgb(40 25 10 / .6)}
.m118-editor[data-night="true"] .tbl-tabla{background:${MADERA_N('border-box')}}
.m118-editor .tbl-tabla+.tbl-tabla{margin-top:2rem}
.m118-editor .only-m>.tbl-tabla{margin-top:1.8rem}
@media (min-width:900px){
  .m118-editor .tbl-tabla{margin:1.9rem 0 0;padding:1.75rem .7rem .7rem}
}
.m118-editor .tbl-pinza{position:absolute;z-index:3;left:50%;top:-.55rem;width:6.2rem;height:1.9rem;margin-left:-3.1rem;border-radius:7px 7px 13px 13px;background:linear-gradient(180deg,#e2e5e8,#a7aeb5 55%,#80878e);box-shadow:inset 0 1px 0 #fff,0 4px 6px -2px rgb(0 0 0 / .35);pointer-events:none}
.m118-editor .tbl-pinza::before{content:"";position:absolute;left:50%;top:-.66rem;width:2.7rem;height:1.1rem;margin-left:-1.35rem;border:3px solid #8b929a;border-bottom:0;border-radius:10px 10px 0 0}
.m118-editor .tbl-pinza::after{content:"";position:absolute;left:.8rem;right:.8rem;bottom:.45rem;height:2px;border-radius:2px;background:rgb(0 0 0 / .16)}
.m118-editor .tbl-hoja{position:relative;border-radius:3px 3px 6px 6px;background:var(--tblF,none),var(--tblP,#fffdf8);color:var(--tblI,inherit);box-shadow:0 1px 1px rgb(0 0 0 / .12),0 8px 14px -10px rgb(0 0 0 / .4)}
.m118-editor .tbl-hoja>.blk{margin:0!important;padding:1rem 1rem 1.1rem!important;border:0!important}
@media (min-width:900px){.m118-editor .tbl-hoja>.blk{padding:1.1rem 1.25rem 1.3rem!important}}
.m118-editor .tbl-blanca{--tblP:#fffefa;--tblF:linear-gradient(transparent 3.35rem,rgb(196 64 64 / .45) 3.35rem calc(3.35rem + 1.5px),transparent 0),repeating-linear-gradient(180deg,transparent 0 1.9rem,rgb(60 100 160 / .08) 1.9rem calc(1.9rem + 1px))}
.m118-editor .tbl-verde{--tblP:#f1f5e4;--tblF:linear-gradient(90deg,transparent calc(100% - 6.5rem),rgb(70 130 80 / .22) calc(100% - 6.5rem) calc(100% - 6.5rem + 1px),transparent 0 calc(100% - 3.25rem),rgb(70 130 80 / .22) calc(100% - 3.25rem) calc(100% - 3.25rem + 1px),transparent 0),repeating-linear-gradient(180deg,transparent 0 1.6rem,rgb(70 130 80 / .13) 1.6rem calc(1.6rem + 1px))}
.m118-editor .tbl-kraft{--tblP:#ecd9b6;--tblF:${FIBRA};--tblI:#2e2213}
.m118-editor .tbl-kraft .small{color:#56432b}
.m118-editor .tbl-recibo{--tblP:#fffdf6;--tblF:${RUIDO}}
.m118-editor[data-night="true"] .tbl-hoja{--tblF:none;--tblI:inherit}
.m118-editor[data-night="true"] .tbl-blanca{--tblP:#1f2b35}
.m118-editor[data-night="true"] .tbl-verde{--tblP:#1e2e28}
.m118-editor[data-night="true"] .tbl-kraft{--tblP:#33291d}
.m118-editor[data-night="true"] .tbl-kraft .small{color:inherit}
.m118-editor[data-night="true"] .tbl-recibo{--tblP:var(--ticket-paper)}

/* Sellos de paso */
.m118-editor .tbl-paso{position:absolute;z-index:4;left:.55rem;top:-1rem;display:grid;place-items:center;width:2.5rem;height:2.5rem;border-radius:50%;background:#fbf4e6;color:#a3402a;font:italic 700 1.3rem/1 var(--fTitle,Georgia,serif);box-shadow:inset 0 0 0 2px currentColor,inset 0 0 0 4px #fbf4e6,inset 0 0 0 5px currentColor,0 2px 4px rgb(60 35 10 / .35);rotate:-10deg;pointer-events:none}
.m118-editor .tbl-paso::after{content:"";position:absolute;inset:0;border-radius:50%;background:${RUIDO};mix-blend-mode:screen;opacity:.6}
.m118-editor[data-night="true"] .tbl-paso{background:#2a2420;color:#ef9a80;box-shadow:inset 0 0 0 2px currentColor,inset 0 0 0 4px #2a2420,inset 0 0 0 5px currentColor}

/* Bloques y encabezados */
.m118-editor .blk{padding:1.75rem 0 0}
.m118-editor .blk-h{display:flex;align-items:center;gap:.5rem;margin-bottom:.75rem;flex-wrap:wrap}
.m118-editor .blk-h .h2{font-size:calc(var(--fs-sect)*var(--td))}
.m118-editor .blk-h .right{margin-left:auto}

/* Receta */
.m118-editor .rec{padding:.7rem 0;border-bottom:1px dashed var(--gSoft)}
.m118-editor .rec:last-of-type{border-bottom:0}
.m118-editor .rec .l1,.m118-editor .rec .l2{display:flex;justify-content:space-between;align-items:center;gap:.25rem .75rem;flex-wrap:wrap}
.m118-editor .rec .l1 .name{flex:1 1 auto;display:flex;align-items:baseline;gap:.5rem;font-weight:600;font-size:calc(var(--fs-body)*var(--t));line-height:1.5}
.m118-editor .rec .l1 .name::after{content:"";flex:1 1 1.5rem;min-width:1.5rem;border-bottom:1.5px dotted var(--gSoft);transform:translateY(-.3em)}
.m118-editor .rec .l2{margin-top:.15rem;flex-wrap:nowrap;align-items:center}
.m118-editor .rec .l2>.small{min-width:0;line-height:1.45}
.m118-editor .rec .name>.ico{align-self:center;width:1.75rem;height:1.75rem;margin:-.4rem 0;flex:none}
.m118-editor .ico{width:1.5rem;height:1.5rem;flex:none;overflow:visible;--icl:var(--ink);forced-color-adjust:none}
.m118-editor .ico :is(path,circle,ellipse){stroke:var(--icl);stroke-width:1.15;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.m118-editor .ico .c{fill:var(--ic,currentColor)}.m118-editor .ico .c2{fill:var(--ic,currentColor);fill-opacity:.5}
.m118-editor .ico .g{fill:var(--icg,#94b88c)}.m118-editor .ico .k{fill:var(--ick,#efc65a)}.m118-editor .ico .d{fill:var(--icd,#6b4a2b)}
.m118-editor .ico .w{fill:#fffdf8}.m118-editor .ico .b{fill:#6f8fcf}.m118-editor .ico .h{fill:var(--raised)}
.m118-editor .ico .l{fill:none}.m118-editor .ico .cs{fill:none;stroke:var(--ic);stroke-width:1.6}
.m118-editor .ico .sh{fill:none;stroke:#fff;stroke-width:1.4;opacity:.8}.m118-editor .ico .t{fill:var(--icl);stroke:none;opacity:.45}.m118-editor .ico .tl{fill:#f6e3b0;stroke:none}
.m118-editor .step{display:flex;align-items:center;gap:.1rem;margin-left:auto;border:0;background:transparent;box-shadow:none}
.m118-editor .step button{position:relative;isolation:isolate;width:3rem;height:3rem;min-height:3rem;padding:0;border:0;border-radius:50%;background:none;color:var(--ink);display:grid;place-items:center;transition:transform var(--t-tap,120ms) var(--ease-out,cubic-bezier(.2,.8,.2,1))}
.m118-editor .step button::before{content:"";position:absolute;inset:.3rem;z-index:-1;border:1.5px solid var(--stepRing);border-radius:50%;background:transparent}
.m118-editor .step button:last-child::before{border-color:var(--gLine);background:var(--selTint)}
.m118-editor .step button:active{transform:scale(.93)}
.m118-editor .step button svg.i{width:1.25rem;height:1.25rem}
.m118-editor .step output,.m118-editor .step .qtyin{min-width:2.25rem;width:2.25rem;font-family:var(--fMoney);font-weight:400;font-size:calc(1.25rem*var(--t));font-variant-numeric:tabular-nums;color:var(--ink)}
.m118-editor .step output{display:grid;place-items:center}
.m118-editor .step .qtyin{display:block;box-sizing:border-box;height:2.5rem;margin:0;padding:0;border:1px solid transparent;border-radius:8px;background:transparent;text-align:center;line-height:1.2;-moz-appearance:textfield;appearance:textfield;outline:none}
.m118-editor .step .qtyin::-webkit-outer-spin-button,.m118-editor .step .qtyin::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.m118-editor .step .qtyin:focus-visible{border-color:var(--selEdge,#b8892f);background:var(--field);outline:2px solid var(--focus);outline-offset:1px}
.m118-editor .sec{display:inline-flex;align-items:center;justify-content:center;gap:.5rem;min-height:3rem;padding:.25rem .5rem;border:0;border-radius:var(--rCtl);background:none;color:var(--link);font:600 calc(var(--fs-sub)*var(--t))/1.5 var(--fBody);text-align:center}
.m118-editor .sec>span{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px}
.m118-editor .sec.flush{padding-left:0;padding-right:.5rem}

/* Tu ganancia */
.m118-editor .pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(calc(8.5rem*var(--td)),1fr));gap:.5rem 1.25rem;margin:.1rem 0 .25rem}
.m118-editor .pair>div{display:grid;gap:.05rem;align-content:start}
.m118-editor .pair .money,.m118-editor .pair .roll{font:400 calc(1.75rem*var(--td))/1.2 var(--fMoney);font-variant-numeric:tabular-nums lining-nums;color:var(--ink)}
.m118-editor .hand{margin:.35rem 0 0;display:flex;align-items:center;gap:0 .5rem;flex-wrap:wrap}
.m118-editor .lbl2{margin:.75rem 0 .1rem}
.m118-editor #lbl-margen .tb-pista{font:italic 500 .92rem/1 var(--fTitle,Georgia,serif);color:#6b5236;letter-spacing:0;text-transform:none}
.m118-editor[data-night="true"] #lbl-margen .tb-pista{color:var(--dim)}

/* Etiquetas de margen colgadas de un cordel */
.m118-editor .refs{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem .7rem;margin:.3rem 0 .9rem;padding:.55rem .2rem 0;background:${CORDEL} 0 0/100% .9rem no-repeat}
.m118-editor .refs .ref{position:relative;isolation:isolate;display:grid;justify-items:center;align-content:center;gap:.15rem;min-height:4.5rem;margin-top:.7rem;padding:1.2rem .25rem .55rem;border:0!important;border-radius:0;background:none;box-shadow:none!important;color:#3a2814!important;font:500 calc(1.125rem*var(--t))/1.2 var(--fMoney);font-variant-numeric:tabular-nums;filter:drop-shadow(0 1px 1px rgb(60 40 20 / .22)) drop-shadow(0 5px 6px rgb(60 40 20 / .14));transform-origin:50% -.6rem;rotate:var(--r,2.5deg);cursor:pointer}
.m118-editor .refs .ref:nth-child(2){--r:-2deg}
.m118-editor .refs .ref:nth-child(3){--r:3deg}
.m118-editor .refs .ref::before{content:"";position:absolute;inset:0;z-index:-1;background:${FIBRA},#f0dcb8;clip-path:polygon(50% 0,100% 18%,100% 100%,0 100%,0 18%);border-radius:0 0 6px 6px}
.m118-editor .refs .ref::after{content:"";position:absolute;left:50%;top:-.7rem;width:.7rem;height:1.45rem;translate:-50% 0;background:radial-gradient(circle at 50% calc(100% - .3rem),#f6efe1 0 .17rem,#8a6a3e .19rem .29rem,transparent .31rem),linear-gradient(#a88458,#a88458) 50% 0/1.4px calc(100% - .45rem) no-repeat;pointer-events:none}
.m118-editor .refs .ref[aria-pressed="true"]{rotate:0deg;translate:0 -3px;color:#2a1c0c!important}
.m118-editor .refs .ref[aria-pressed="true"]::before{background:${FIBRA},#fbf1dc}
.m118-editor .refs .ref b{font-family:var(--fMoney);font-weight:400;font-size:1.18rem!important;line-height:1.2}
.m118-editor .refs .ref .ref-p{font:600 .8125rem/1.1 var(--fBody);color:var(--dim);font-variant-numeric:tabular-nums}
.m118-editor .refs .ref[aria-pressed="true"] .ref-p{color:var(--gold)}
.m118-editor[data-night="true"] .refs .ref .ref-p{color:#6b5236}

/* Ajustes: temporada y descuento */
.m118-editor .adj{display:grid;margin-top:.5rem;min-width:0}
.m118-editor .adjrow{display:flex;align-items:center;gap:.5rem 1rem;width:100%;min-height:3.5rem;padding:.4rem 0;border:0;border-bottom:0;border-radius:0;background:none;text-align:left;font-weight:600;font-size:calc(var(--fs-sub)*var(--t));color:var(--ink);min-width:0}
.m118-editor .adjrow small{display:block;font-weight:400;font-size:calc(var(--fs-foot)*var(--t));color:var(--dim)}
.m118-editor .adjrow .add{display:inline-flex;align-items:center;gap:.35rem;color:var(--link)}
.m118-editor .adjrow .money{font-size:calc(1.125rem*var(--t));font-weight:var(--wMoney)}
.m118-editor .adjrow .pen-i{color:var(--link);width:1.15rem;height:1.15rem}
.m118-editor label.adjrow.switch{position:relative;cursor:pointer}
.m118-editor .switch i{width:2.75rem;height:1.6rem;border-radius:999px;background:var(--switchOff);position:relative;flex:none;display:block}
.m118-editor .switch i::after{content:"";position:absolute;top:.2rem;left:.2rem;width:1.2rem;height:1.2rem;border-radius:50%;background:var(--knob);transition:transform var(--t-ui,180ms) var(--ease-out,cubic-bezier(.2,.8,.2,1))}
.m118-editor .switch:has(input:checked) i{background:var(--switchOn)}
.m118-editor .switch:has(input:checked) i::after{transform:translateX(1.15rem)}
.m118-editor .switch input{position:absolute;inset:0;z-index:1;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.m118-editor .switch:has(input:disabled){cursor:default}
.m118-editor .switch input:disabled{cursor:default}
.m118-editor .switch:has(input:focus-visible){outline:2px solid var(--focus);outline-offset:2px}
.m118-editor[data-night="true"] .switch i{box-shadow:inset 0 1px 2px rgb(var(--m118-ink,24 53 81) / .28)}
.m118-editor .switch i{box-shadow:inset 0 1px 2px rgb(24 53 81 / .28)}

/* Tarjeta pública de la clienta */
.m118-editor .cardzone{display:grid;justify-items:center;gap:.75rem}
.m118-editor .card{width:13.5rem;flex:none;background:var(--paper);color:var(--paperInk);border:1px solid var(--paperLine);border-radius:1rem;padding:1rem .9rem 1.1rem;text-align:center;box-shadow:var(--cardShadow);font-size:16px;line-height:1.4;font-family:var(--fBody)}
.m118-editor .card .mk{font:400 1.05rem/1 var(--fTitle,Georgia,serif);letter-spacing:.3em;margin-left:.3em}
.m118-editor .card .mk2{font-size:.6rem;letter-spacing:.18em;color:var(--paperMuted);margin:.25rem 0 .5rem;text-transform:uppercase}
.m118-editor .card svg.ill{width:6.5rem;height:7.5rem;display:block;margin:0 auto .4rem}
.m118-editor .card img.ill{width:6.5rem;height:7.5rem;object-fit:contain;display:block;margin:0 auto .4rem}
.m118-editor .card .nm{font:400 1.05rem/1.2 var(--fTitle,Georgia,serif)}
.m118-editor .card .sz{font-size:.7rem;color:var(--paperMuted)}
.m118-editor .card .pr{font:400 1.25rem/1.2 var(--fTitle,Georgia,serif);margin:.35rem 0 .1rem;font-variant-numeric:tabular-nums;color:var(--figure)}
.m118-editor .card .dep{font-size:.68rem;color:var(--paperGold);font-weight:600}
.m118-editor .card .val{font-size:.66rem;color:var(--paperMuted);margin-top:.35rem}
.m118-editor .card .how{font-size:.66rem;margin-top:.35rem;padding-top:.35rem;border-top:1px solid var(--paperLine)}
.m118-editor .card .fol{font-size:.66rem;font-weight:600;margin-top:.2rem}
.m118-editor .card .ops{margin:.25rem 0 .35rem;text-align:left;font-size:.72rem}
.m118-editor .card .ops p{display:flex;justify-content:space-between;gap:.5rem;padding:.3rem 0;border-top:1px solid var(--paperLine)}
.m118-editor .card .ops p span:last-child{font-variant-numeric:tabular-nums;color:var(--figure);white-space:nowrap}
.m118-editor[data-night="true"] .card{background:var(--paper);border-color:var(--paperLine);box-shadow:none}
.m118-editor .tb-cardbtn{all:unset;box-sizing:border-box;display:block;border-radius:16px;cursor:pointer;transition:transform 200ms cubic-bezier(.23,1,.32,1)}
@media (hover:hover) and (pointer:fine){.m118-editor .tb-cardbtn:hover{transform:translateY(-3px) rotate(-.6deg)}}
.m118-editor .tb-cardbtn:active{transform:scale(.98)}
.m118-editor .tb-cardbtn:focus-visible{outline:2px solid var(--selEdge,#b8892f);outline-offset:4px}
.m118-editor .tb-nota{display:flex;align-items:flex-start;gap:.1rem;justify-self:end;margin:-.35rem .3rem .1rem 0;color:#4a3420;font:italic 500 1.08rem/1.1 var(--fTitle,Georgia,serif);rotate:-4deg;pointer-events:none;font-size:17.28px}
.m118-editor .tb-nota svg{flex:none;width:2.7rem;height:2rem;margin-top:-1rem;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.m118-editor[data-night="true"] .tb-nota{color:#e6d3b1}
.m118-editor .cardrow{display:flex;align-items:center;gap:.9rem;width:100%;min-height:4.5rem;padding:.25rem 0;border:0;background:none;text-align:left;color:var(--ink)}
.m118-editor .cardshare{display:flex;justify-content:center;margin-top:var(--s2);}
.m118-editor .mini{width:3.25rem;height:4.1rem;flex:none;background:var(--paper);border:1px solid var(--paperLine);border-radius:.3rem;display:grid;place-items:center;color:var(--paperInk)}
.m118-editor .mini img{width:2.6rem;height:3.2rem;object-fit:contain;display:block}
.m118-editor .mini svg{width:2.6rem;height:3rem;display:block}
.m118-editor .cardrow .h3{display:block;font-size:20px}

/* Precio, acciones y ticket */
.m118-editor .total{position:sticky;z-index:10;bottom:0;margin:1rem -1.25rem 0;padding:1rem 1.25rem .9rem;background:var(--barBg,#fffdf8);border-top:var(--barEdge,none);box-shadow:var(--barShadow,0 -10px 18px -13px #3d372c45);border-radius:var(--rSheet) var(--rSheet) 0 0}
.m118-editor .total .tl{display:flex;justify-content:space-between;align-items:center;min-height:3rem;gap:.25rem 1rem;flex-wrap:wrap}
.m118-editor .total .tl .strong{font-weight:600}
.m118-editor .total .tl .money{font-size:calc(var(--fs-money)*var(--td));line-height:1.2}
.m118-editor .total .tlv{display:inline-flex;align-items:center;gap:.1rem;margin-left:auto;margin-right:-.75rem}
.m118-editor .pen{width:3rem;height:3rem;display:grid;place-items:center;flex:none;border:0;border-radius:var(--rCtl);background:none;color:var(--link)}
.m118-editor .pen .i{width:1.2rem;height:1.2rem}
.m118-editor .total .tlin{margin-left:auto;width:min(100%,calc(11rem*var(--td)));height:3rem;padding:0 .75rem;border:1px solid var(--selEdge);border-bottom-width:2px;border-radius:var(--rCtl);background:var(--field);box-shadow:var(--inkPress);color:var(--ink);font:400 calc(1.5rem*var(--td))/1.2 var(--fMoney);font-variant-numeric:tabular-nums;text-align:right}
.m118-editor .total .review-row{display:flex;align-items:center;flex-wrap:wrap;gap:.25rem .65rem;margin-top:.6rem;color:var(--gold);font-size:calc(.8125rem * var(--t))}
.m118-editor .total .review-row .link{min-height:2.75rem}
.m118-editor .total .acts{margin-top:.6rem;display:flex;gap:.5rem .75rem;flex-wrap:wrap;align-items:center}
.m118-editor .total .acts>*{flex:1 1 auto}
.m118-editor .total .acts .fill{flex:1.6 1 auto}
.m118-editor .fill{display:inline-flex;align-items:center;justify-content:center;gap:.6rem;min-height:3.5rem;padding:.75rem 1.25rem;border:1px solid transparent;border-radius:var(--rFill,14px);background:var(--fill);color:var(--fillInk);box-shadow:var(--fillShadow);font:400 calc(1.0625rem*var(--td))/1.3 var(--fTitle);text-align:center;transition:transform var(--t-tap,120ms) var(--ease-out,cubic-bezier(.2,.8,.2,1))}
.m118-editor .fill:active{transform:scale(.98)}
.m118-editor .fill.wide{width:100%}
.m118-editor .fill[aria-disabled="true"]{background:var(--offBg);color:var(--offInk);box-shadow:none;cursor:not-allowed}
.m118-editor .tb-enhoja{position:static!important;margin:0!important;padding:1rem 1.1rem 1.1rem!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important}
.m118-editor :is(.tb-ticket,.tb-enhoja) .tl>.strong:first-child{font:700 .74rem/1.2 var(--fBody);letter-spacing:.12em;text-transform:uppercase;color:var(--dim)}
.m118-editor :is(.tb-ticket,.tb-enhoja) .acts{margin-top:.6rem!important;padding-top:.75rem;border-top:1.5px dashed rgb(70 55 35 / .24)}
.m118-editor :is(.tb-ticket,.tb-enhoja) .acts .fill{border-radius:10px!important;outline:1.5px dashed rgb(255 255 255 / .42);outline-offset:-5px;box-shadow:0 8px 14px -10px rgb(15 35 55 / .7)!important}
.m118-editor :is(.tb-ticket,.tb-enhoja) .acts .fill:focus-visible{outline:2px solid var(--selEdge,#b8892f);outline-offset:3px}
.m118-editor :is(.tb-ticket,.tb-enhoja) .acts .sec{min-height:var(--h-btn,3.5rem);border:1.5px solid rgb(50 40 30 / .3)!important;border-radius:10px!important;background:rgb(255 255 255 / .55)!important;box-shadow:none!important;text-decoration:none!important;font:400 calc(var(--fs-head)*var(--t))/1.2 var(--fTitle)}
.m118-editor :is(.tb-ticket,.tb-enhoja) .acts .sec span{text-decoration:none!important}
.m118-editor .total.tb-ticket{position:sticky;bottom:0;margin:1rem -1.25rem 0;padding:1rem 1.25rem .75rem;background:var(--ticket-texture),var(--ticket-paper)!important;border:0!important;border-radius:0!important;box-shadow:0 -12px 22px -16px rgb(60 40 20 / .5)!important;overflow:visible}
.m118-editor .total.tb-ticket::before{content:"";position:absolute;left:0;right:0;top:-8px;height:9px;background:var(--ticket-paper);-webkit-mask:conic-gradient(from 135deg at top,#0000,#000 1deg 89deg,#0000 90deg) top/14px 100% repeat-x;mask:conic-gradient(from 135deg at top,#0000,#000 1deg 89deg,#0000 90deg) top/14px 100% repeat-x;pointer-events:none}
.m118-editor[data-night="true"] :is(.tb-ticket,.tb-enhoja) .acts{border-top-color:rgb(242 230 210 / .3)}
.m118-editor[data-night="true"] :is(.tb-ticket,.tb-enhoja) .acts .sec{color:var(--ink);background:var(--ticket-paper)!important;border-color:var(--edge)!important}
.m118-editor .total.tb-ticket>.tbl-paso{top:-1.45rem;left:.9rem}
@media (max-width:1023.98px){
  /* Ronda 13: en teléfono el sello 4 queda arriba del ticket y acciones con aire */
  .m118-editor .total.tb-ticket .acts{margin-top:.6rem}
}

/* Hoja de datos extra del editor (nombre del encargo/ramo, descripción y canal), abierta desde ⋮ */
.m118-editor .m118-extra-backdrop{position:fixed;inset:0;z-index:80;display:grid;place-items:center;padding:16px;background:var(--scrim)}
.m118-editor .m118-extra-sheet{width:100%;max-width:26rem;max-height:min(85vh,40rem);overflow:auto;display:grid;gap:.75rem;padding:1.25rem;border-radius:1rem;background:var(--raised,#fffdf8);color:var(--ink);border:1px solid var(--rule);box-shadow:var(--sheetShadow)}
.m118-editor .m118-extra-head{display:flex;align-items:center;justify-content:space-between;gap:.75rem}
.m118-editor .m118-extra-head h2{margin:0;font:400 1.375rem/1.25 var(--fTitle,Georgia,serif)}
.m118-editor .m118-extra-toggle{display:flex;align-items:center;justify-content:space-between;gap:.75rem;min-height:3rem;padding:.4rem 0;border:0;border-bottom:1px solid var(--rule);background:none;text-align:left;font:600 calc(.9rem*var(--t))/1.4 var(--fBody);color:var(--ink)}
.m118-editor .m118-extra-field{display:grid;gap:.3rem;font:600 calc(.8125rem*var(--t))/1.4 var(--fBody);color:var(--ink)}
.m118-editor .m118-extra-field input,.m118-editor .m118-extra-field textarea{width:100%;box-sizing:border-box;min-height:3rem;padding:.55rem .75rem;border:1px solid var(--edge);border-radius:.6rem;background:var(--field);color:var(--ink);font:400 1rem/1.4 var(--fBody);resize:vertical}
.m118-editor .m118-extra-field input:focus-visible,.m118-editor .m118-extra-field textarea:focus-visible{outline:2px solid var(--focus);outline-offset:1px}
.m118-editor .m118-extra-channel{display:flex;align-items:center;justify-content:space-between;gap:.5rem;width:100%;min-height:3rem;padding:.45rem .75rem;border:1px solid var(--edge);border-radius:.6rem;background:var(--field);color:var(--ink);font:400 1rem/1.4 var(--fBody);text-align:left}
.m118-editor .m118-extra-channels{display:grid;gap:.35rem;margin-top:.35rem}
.m118-editor .m118-extra-chip{min-height:3rem;padding:.4rem .75rem;border:1px solid var(--rule);border-radius:.6rem;background:none;color:var(--ink);font:600 calc(.9rem*var(--t))/1.3 var(--fBody);text-align:left}
.m118-editor .m118-extra-chip[aria-pressed="true"]{border-color:var(--selEdge,#b8892f);background:var(--selBg)}

/* Ajustes móviles de encabezado y tablitas */
@media (max-width:899px){
  .m118-editor .ramo .qst{margin-top:0}
  .m118-editor .segm{grid-auto-flow:column}
}
@media (prefers-reduced-motion:reduce){
  .m118-editor *,.m118-editor *::before,.m118-editor *::after{transition:none!important;animation:none!important}
  .m118-editor :is(.segm button,.optab,.ref):active{transform:none}
}
.m118-editor[data-motion="reducido"] *,.m118-editor[data-motion="reducido"] *::before,.m118-editor[data-motion="reducido"] *::after{transition:none!important;animation:none!important}
.m118-editor[data-motion="reducido"] :is(.segm button,.optab,.ref):active{transform:none}
@media (forced-colors:active){
  .m118-editor .tbl-tabla,.m118-editor .tbl-hoja,.m118-editor .card{background:Canvas!important;border:1px solid CanvasText!important}
  .m118-editor .tbl-pinza,.m118-editor .tbl-paso,.m118-editor .refs .ref::after{display:none}
  .m118-editor .refs .ref,.m118-editor .total.tb-ticket{border:1px solid CanvasText!important;filter:none}
  .m118-editor .refs .ref::before{background:Canvas;clip-path:none}
  .m118-editor .total.tb-ticket{background:Canvas!important;border-top:1px solid CanvasText!important}
  .m118-editor .total.tb-ticket::before{display:none}
}
`;
