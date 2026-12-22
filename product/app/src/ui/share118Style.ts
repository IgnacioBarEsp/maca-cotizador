// Hoja Compartir v1.18 (P-134): CSS exacto de proto-fotos.html + modulo/tablas.js,
// aislado bajo .m118-share (no toca el resto de la app). Valores copiados tal cual
// del canon privado; los tokens dA-a/noche viven en la propia hoja para que no
// dependa de estilos globales.

const svgUrl = (s: string): string => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;

const RUIDO = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45  0 0 0 0 .35  0 0 0 0 .2  0 0 0 .1 -.03'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const FIBRA = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35  0 0 0 0 .22  0 0 0 0 .08  0 0 0 .5 -.18'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E")`;
const MADERA = (b: string): string =>
  `radial-gradient(circle at 23% 37%,rgb(84 56 28 / .16) 0 .6px,transparent 1.2px) 0 0/37px 29px ${b},radial-gradient(circle at 71% 64%,rgb(255 246 226 / .3) 0 .8px,transparent 1.4px) 5px 9px/23px 31px ${b},repeating-linear-gradient(88deg,transparent 0 23px,rgb(90 60 30 / .06) 23px 24px,transparent 24px 61px) ${b},linear-gradient(172deg,#cba36c,#b98f59) ${b}`;
const MADERA_N = 'radial-gradient(circle at 23% 37%,rgb(0 0 0 / .18) 0 .6px,transparent 1.2px) 0 0/37px 29px border-box,linear-gradient(172deg,#6f5636,#5b4529) border-box';
const PINZA = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 24'><defs><linearGradient id='m' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f1f3f5'/><stop offset='.5' stop-color='#bcc3ca'/><stop offset='1' stop-color='#8e969e'/></linearGradient></defs><path d='M33 10V6a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v4' fill='none' stroke='#8b929a' stroke-width='3'/><rect x='5' y='9' width='86' height='13' rx='5' fill='url(#m)' stroke='#7d858d'/><path d='M15 17h66' stroke='#000' stroke-opacity='.16' stroke-width='1.5'/></svg>`,
);

const GRAIN_DAY = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .33 0 0 0 0 .27 0 0 0 0 .2 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const GRAIN_NIGHT = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const CHEV_DAY = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23516173' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;
const CHEV_NIGHT = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23cdc6b8' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`;

export const share118Style: string = `
.m118-share{
  --s-serif:"MCaslon",Georgia,serif;
  --s-sans:"MFranklin","Segoe UI",system-ui,sans-serif;
  --ink:#183551;--dim:#516173;--rule:#e1d9ca;--rule2:#8e8474;--edge:#778692;--field:#fffdf7;
  --link:#204766;--focus:#204766;--gold:#805110;--green:#286048;--red:#972e31;
  --selBg:#f5ebd5;--selEdge:#95652a;--selMark:#95652a;--selInk:#183551;--switchOn:#95652a;
  --fillInk:#fffef9;--fillShadow:0 2px 4px #17365529,0 7px 14px -9px #1736556b;
  --offBg:#eae3d6;--offInk:#525c66;--gFaint:#e9e0d2;--gSoft:#dbcfbb;--gLine:#cfbca0;
  --fieldEdge:#857b6b;--fieldTint:rgba(168, 140, 98, .05);--fieldTintOn:rgba(168, 140, 98, .11);
  --chev:${CHEV_DAY};
  --scrim:#18283a6b;
  --grain:${GRAIN_DAY};--grainN:${GRAIN_NIGHT};--grainImg:${GRAIN_DAY};
  --fill:linear-gradient(155deg,#2c5475,#173654 78%);
  --sheetRaised:#fffdf8;
  --paper:#fffdf9;--paperLine:#e4dccd;--paperInk:#2e4a63;--paperMuted:#4f5964;--paperGold:#755b00;--figure:#1c2630;
  --cardShadow:0 1px 0 rgb(120 95 60 / .22),0 12px 24px -12px rgb(60 45 25 / .32);
  --share-frame:0px;
  --share-grain:${GRAIN_DAY};
  --share-wood:${MADERA('border-box')};
  font:400 15px/1.5 var(--s-sans);
  color:#2e2213;
}
.m118-share[data-night="true"]{
  --ink:#f2e6d2;--dim:#cdc6b8;--rule:#3b4f5c;--rule2:#8e8474;--edge:#90a2aa;--field:#1c2c38;
  --link:#c8dfee;--focus:#c8dfee;--gold:#efc17b;--green:#a9d8b7;--red:#ffb5a8;
  --selBg:#38302b;--selEdge:#efc17b;--selMark:#efc17b;--selInk:#f2e6d2;--switchOn:#efc17b;
  --fillInk:#16232d;--fillShadow:0 2px 6px #0000004d;
  --offBg:#2b3c48;--offInk:#cdc6b8;--gFaint:#393c39;--gSoft:#534f43;--gLine:#7a6c51;
  --fieldEdge:#7a8d99;--fieldTint:rgba(255, 255, 255, .04);--fieldTintOn:rgba(255, 255, 255, .08);
  --chev:${CHEV_NIGHT};
  --scrim:#05090dcc;
  --grain:${GRAIN_DAY};--grainN:${GRAIN_NIGHT};--grainImg:${GRAIN_NIGHT};
  --fill:linear-gradient(150deg,#f3e6d2,#e6d3b3);
  --sheetRaised:#33291d;
  --paper:#e9e1d3;--paperLine:#cfc5b3;
  --cardShadow:none;
  --share-grain:none;
  --share-wood:${MADERA_N};
  color:var(--ink);
}
@media (min-width:851px){.m118-share{--share-frame:85px}}

.m118-share *,.m118-share *::before,.m118-share *::after{box-sizing:border-box}
.m118-share :is(h2,p,div,section,label,details,summary,button,input,select,canvas){margin:0}
.m118-share :is(button,input,select,summary){font:inherit;color:inherit}
.m118-share button{cursor:pointer;-webkit-tap-highlight-color:transparent}
.m118-share button:focus-visible,.m118-share a:focus-visible,.m118-share select:focus-visible,.m118-share input:focus-visible,.m118-share summary:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.m118-share :is(h1,h2,h3,p){margin:0}
.m118-share h2{font-weight:400;text-wrap:balance}
.m118-share .small{font-size:13px;line-height:1.45;color:var(--dim)}
.m118-share .strong{font-weight:600}

/* Velo de la hoja (mismo degradado que #layer .scrim:has(+ .sheet)) */
.m118-share .scrim{
  position:fixed;z-index:40;left:0;right:0;top:var(--share-frame);bottom:0;
  background:var(--scrim);
  background:linear-gradient(180deg,color-mix(in srgb,var(--scrim) 40%,transparent),var(--scrim) 80%);
  touch-action:none;
}

/* Hoja: papel kraft con pinza y madera (tablas.js .tb-sh.tb-sh-kraft) */
.m118-share .sheet{
  position:fixed;z-index:41;left:0;right:0;bottom:0;
  max-height:90vh;
  overflow:auto;
  padding:1rem 1.25rem calc(1.5rem + env(safe-area-inset-bottom, 0px));
  border-radius:18px 18px 0 0;
  border-top:0;
  overscroll-behavior:contain;
  -webkit-overflow-scrolling:touch;
  outline:none;
}
@media (min-width:851px) and (max-width:1023.98px){
  .m118-share .sheet{max-height:calc(90vh - 76.5px)}
}
.m118-share .sheet.tb-sh{
  --tbP:#ecd9b6;--tbF:${FIBRA};--tbI:#2e2213;
  border-style:solid !important;border-color:transparent !important;
  border-width:1.65rem .5rem 0 !important;border-radius:18px 18px 0 0 !important;
  background:var(--tbF) padding-box,linear-gradient(var(--tbP),var(--tbP)) padding-box,${PINZA} 50% .12rem/6.2rem 1.55rem no-repeat border-box,var(--share-wood) !important;
  color:var(--tbI);
  box-shadow:0 -12px 28px -14px rgb(40 25 10 / .5) !important;
}
.m118-share .sheet.tb-sh>.grab{opacity:0}
.m118-share .sheet.tb-sh .sh .h2{font-family:var(--s-serif)}
.m118-share .sheet .sh .h2{
  flex:1;min-width:min-content;margin:0;color:inherit;
  font:400 20px/1.25 var(--s-serif);
  letter-spacing:0;text-wrap:balance;
}
.m118-share .sheet .sh .h2[tabindex="-1"]:focus{outline:none}
.m118-share .sheet.tb-sh .foot{
  background:linear-gradient(var(--tbP),var(--tbP)) !important;
  border-top:1.5px dashed rgb(80 60 35 / .25) !important;
}
.m118-share .sheet.tb-sh :is(.f input,.f select,.f textarea:not(.gift),.search){background-color:rgb(255 255 255 / .62) !important}
.m118-share .sheet.tb-sh-kraft .small{color:#56432b}
.m118-share .sheet.tb-sh-kraft .micro{color:#56432b}
.m118-share[data-night="true"] .sheet.tb-sh{--tbP:var(--sheetRaised);--tbF:none;--tbI:var(--ink)}
.m118-share[data-night="true"] .sheet.tb-sh .foot{border-top-color:rgb(242 230 210 / .3)!important}
.m118-share[data-night="true"] .sheet.tb-sh :is(.f input,.f select,.f textarea:not(.gift),.search){background-color:var(--field)!important;color-scheme:dark}
.m118-share[data-night="true"] .sheet.tb-sh-kraft :is(.small,.micro){color:var(--dim)}

.m118-share .sheet .grab{
  width:2.5rem;height:.3rem;border-radius:999px;background:var(--rule);
  margin:-.25rem auto .75rem;
}
.m118-share .sheet>.sh{
  display:flex;align-items:center;justify-content:space-between;gap:.5rem 1rem;
  margin-bottom:.75rem;flex-wrap:wrap;
}
.m118-share .sheet .sh .h2{flex:1;min-width:min-content}
.m118-share .sheet .sh .lbl{
  flex:1 1 100%;order:-1;font:600 13px/1.3 var(--s-sans);
  letter-spacing:.06em;text-transform:uppercase;color:var(--dim);
}

/* Cabecera, texto y acciones v1.18 (relieve) */
.m118-share .link,.m118-share .back{
  display:inline-flex;align-items:center;justify-content:center;gap:.4rem;
  min-height:3rem;min-width:3rem;padding:.25rem .5rem;border:0;border-radius:10px;
  background:none;color:var(--link);font-weight:600;font-size:15px;
  text-decoration:none;transition:opacity .12s cubic-bezier(.2,.8,.2,1);
}
.m118-share .link:active{opacity:.6;transition:none}
.m118-share .sec{
  display:inline-flex;align-items:center;justify-content:center;gap:.5rem;
  min-height:3rem;padding:.25rem .5rem;border-radius:10px;background:none;
  color:var(--link);font-weight:600;font-size:15px;text-align:center;
}
.m118-share .sec>span{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px}
.m118-share .fill{
  display:inline-flex;align-items:center;justify-content:center;gap:.6rem;
  min-height:3.5rem;padding:.75rem 1.25rem;border:1px solid transparent;border-radius:14px;
  background:var(--fill);color:var(--fillInk);box-shadow:var(--fillShadow);
  font:400 17px/1.3 var(--s-serif);text-align:center;
  transition:transform .12s cubic-bezier(.2,.8,.2,1),background-color .26s cubic-bezier(.2,.8,.2,1),color .26s cubic-bezier(.2,.8,.2,1),box-shadow .26s cubic-bezier(.2,.8,.2,1);
}
.m118-share .fill:active{transform:scale(.98)}
.m118-share .fill:disabled,.m118-share .fill[aria-disabled="true"]{
  background:var(--offBg);color:var(--offInk);border-color:var(--gFaint);
  box-shadow:inset 0 1px 2px rgb(60 45 25 / .14);cursor:not-allowed;
}
.m118-share .fill:disabled:active{transform:none}
.m118-share .sheet .foot .fill{width:100%}
.m118-share .fill svg,.m118-share .link svg{flex:none;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}

.m118-share .sheet .foot{
  position:sticky;z-index:1;bottom:calc(-1.5rem - env(safe-area-inset-bottom, 0px));
  display:grid;
  margin:1rem -1.25rem calc(-1.5rem - env(safe-area-inset-bottom, 0px));
  padding:.75rem 1.25rem calc(1.25rem + env(safe-area-inset-bottom, 0px));
  background:var(--sheetRaised);
  border-top:1px solid var(--rule);
}
.m118-share .sheet .foot .shareResult{
  padding:0 0 10px;color:#2e2213;font-size:14px;line-height:1.4;overflow-wrap:anywhere;
}
.m118-share .sheet .foot .shareResult[role="alert"]{color:#972e31;font-weight:600}
.m118-share .sheet .foot .share-actions{display:flex;justify-content:center;align-items:center;gap:.5rem 1rem;flex-wrap:wrap;margin-top:.5rem}
.m118-share .sheet .foot .share-actions .link{color:#204766}
.m118-share .sheet .foot .shareRetry{min-height:2.5rem}

/* Campos v1.18 (relieve: renglA3n con subrayado y chevrA3n fino) */
.m118-share .sheet [role="dialog"] label.f,.m118-share .sheet label.f{display:block;margin-top:.85rem}
.m118-share label.f{
  font-size:13px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--dim);
  min-width:0;line-height:1.5;
}
.m118-share label.f input,.m118-share label.f select,.m118-share label.f textarea{
  width:100%;min-height:3rem;border:0;border-bottom:1.5px solid var(--fieldEdge);border-radius:0;
  padding:.55rem .45rem;background-color:var(--fieldTint);background-image:none;
  box-shadow:none;color:var(--ink);font-family:var(--s-sans);font-weight:400;font-size:17px;
  line-height:1.5;letter-spacing:0;text-transform:none;
  transition:border-color .18s cubic-bezier(.2,.8,.2,1),background-color .18s cubic-bezier(.2,.8,.2,1),box-shadow .18s cubic-bezier(.2,.8,.2,1);
}
.m118-share label.f select:not([multiple]){
  appearance:none;-webkit-appearance:none;padding-right:2rem;
  background-image:var(--chev);background-repeat:no-repeat;background-position:right .5rem center;
}
.m118-share label.f :is(input,select,textarea):focus{
  outline:none;border-bottom-color:var(--ink);box-shadow:0 1px 0 var(--ink);background-color:var(--fieldTintOn);
}
.m118-share label.f :is(input,select,textarea)[aria-invalid="true"]{
  border-bottom-color:var(--red);box-shadow:0 1px 0 var(--red);
}
.m118-share .check{
  display:flex;align-items:center;gap:.75rem;min-height:3rem;font-weight:600;font-size:15px;
  cursor:pointer;
}
.m118-share .check input{width:1.5rem;height:1.5rem;margin:0;accent-color:var(--switchOn)}
.m118-share .cardopts{display:grid;gap:.75rem}

/* Tarjeta pA�blica (misma pieza que .card v1.18) */
.m118-share .card{
  width:13.5rem;flex:none;background:var(--paper);color:var(--paperInk);
  border:1px solid var(--paperLine);border-radius:1rem;padding:1rem .9rem 1.1rem;
  text-align:center;box-shadow:var(--cardShadow);font-size:16px;line-height:1.4;
  font-family:var(--s-sans);
}
.m118-share[data-night="false"] .card{
  background:var(--grain),var(--paper);border-color:rgb(168 140 98 / .55);
  box-shadow:0 1px 0 rgb(120 95 60 / .22),0 12px 24px -12px rgb(60 45 25 / .32);
}
.m118-share[data-night="true"] .card{background:var(--paper);border-color:var(--paperLine);box-shadow:none}
.m118-share .card .mk{font:400 1.05rem/1 var(--s-serif);letter-spacing:.3em;margin-left:.3em;color:var(--paperInk)}
.m118-share .card .mk2{font-size:.6rem;letter-spacing:.18em;color:var(--paperMuted);margin:.25rem 0 .5rem;text-transform:uppercase}
.m118-share .card .ill,.m118-share .card svg.ill,.m118-share .card img.ill{
  width:6.5rem;height:7.5rem;display:block;margin:0 auto .4rem;object-fit:contain;
}
.m118-share .card .nm{font:400 1.05rem/1.2 var(--s-serif);color:var(--paperInk)}
.m118-share .card .sz{font-size:.7rem;color:var(--paperMuted)}
.m118-share .card .pr{
  font:400 1.25rem/1.2 var(--s-serif);margin:.35rem 0 .1rem;
  font-variant-numeric:tabular-nums;color:var(--figure);
}
.m118-share .card .dep{font-size:.68rem;color:var(--paperGold);font-weight:600}
.m118-share .card .val{font-size:.66rem;color:var(--paperMuted);margin-top:.35rem}
.m118-share .card .how{font-size:.66rem;margin-top:.35rem;padding-top:.35rem;border-top:1px solid var(--paperLine)}
.m118-share .card .fol{font-size:.66rem;font-weight:600;margin-top:.2rem}
.m118-share .card .ops{margin:.25rem 0 .35rem;text-align:left;font-size:.72rem}
.m118-share .card .ops p{display:flex;justify-content:space-between;gap:.5rem;padding:.3rem 0;border-top:1px solid var(--paperLine)}
.m118-share .card .ops p span:last-child{font-variant-numeric:tabular-nums;color:var(--figure);white-space:nowrap}
.m118-share .sheet-card{display:grid;justify-items:center;margin-bottom:1rem}

/* Lectura congelada: mismos campos que el borrador, deshabilitados con su aspecto canónico */
.m118-share label.f :is(input,select,textarea):disabled{opacity:1;color:var(--ink);-webkit-text-fill-color:var(--ink);cursor:default}
.m118-share .check input:disabled{opacity:1;cursor:default}
.m118-share .check:has(input:disabled){cursor:default}

/* Acciones secundarias (debajo del pliegue; la hoja visible queda igual a v1.18) */
.m118-share .share-extra{
  display:grid;gap:.25rem;margin-top:1.25rem;padding-top:1rem;
  border-top:1px dashed rgb(80 60 35 / .25);
  color:#2e2213;
}
.m118-share .share-extra>.link,.m118-share .share-extra>.sec{
  justify-content:flex-start;color:#204766;font-size:15px;min-height:3rem;text-align:left;
}
.m118-share .share-extra summary{
  display:flex;align-items:center;gap:.4rem;min-height:3rem;cursor:pointer;
  font-size:15px;font-weight:600;color:#204766;list-style:none;
}
.m118-share .share-extra summary::-webkit-details-marker{display:none}
.m118-share .share-extra summary::marker{color:transparent}
.m118-share .share-extra .note{
  white-space:pre-line;overflow-wrap:anywhere;padding:.25rem 0 .6rem;
  font-size:14px;line-height:1.5;color:#2e2213;
}
.m118-share .share-extra .row{display:flex;flex-wrap:wrap;align-items:center;gap:.25rem .75rem}
.m118-share .share-extra .shareOk{font-size:13px;color:#286048;font-weight:600}
.m118-share[data-night="true"] :is(.sheet .foot .share-actions .link,.share-extra>.link,.share-extra>.sec,.share-extra summary){color:var(--link)}
.m118-share[data-night="true"] :is(.sheet .foot .shareResult,.share-extra,.share-extra .note){color:var(--ink)}
.m118-share[data-night="true"] .sheet .foot .shareResult[role="alert"]{color:var(--red)}
.m118-share[data-night="true"] .share-extra .shareOk{color:var(--green)}

@media (max-width:1023.98px){
  .m118-share .sheet>.sh{
    position:sticky;top:0;z-index:3;margin:0 -1.25rem .75rem;
    padding:.25rem 1.25rem .5rem;
    background:var(--share-grain),var(--sheetRaised);background-color:var(--sheetRaised);
    touch-action:none;
  }
  .m118-share .sheet>.grab{position:relative;touch-action:none;cursor:grab}
  .m118-share .sheet>.grab::before{content:"";position:absolute;inset:-.9rem -3rem}
}
@media (min-width:1024px){
  .m118-share .sheet{
    left:50%;right:auto;bottom:auto;top:calc(50% + 42.5px);
    transform:translate(-50%,-50%);width:30rem;
    max-height:calc(100vh - 133px);
    border-radius:24px;
  }
  .m118-share .sheet.tb-sh{
    border-width:1.8rem .6rem .6rem !important;border-radius:18px !important;
    box-shadow:0 24px 50px -20px rgb(40 25 10 / .55) !important;
  }
  .m118-share .sheet .grab{display:none}
}
@media (prefers-reduced-motion:reduce){
  .m118-share .fill,.m118-share .link,.m118-share .sec{transition:none !important}
  .m118-share .fill:active{transform:none}
}
@media (prefers-contrast:more){
  .m118-share{--dim:#3d4b5a;--fieldEdge:#5f5647;--gSoft:#8e8474;--gLine:#857b6b;--rule:#8e8474;--grain:none;--grainN:none;--grainImg:none;--share-grain:none}
  .m118-share[data-night="true"]{--dim:#e3dccf;--fieldEdge:#a9b8c1;--gSoft:#7a8d99;--gLine:#8496a1;--rule:#7a8d99;--grain:none;--grainN:none;--grainImg:none;--share-grain:none}
}
@media (forced-colors:active){
  .m118-share .sheet.tb-sh{background:Canvas !important;border-color:CanvasText !important;box-shadow:none !important}
  .m118-share .card{border-color:CanvasText}
}
`;
