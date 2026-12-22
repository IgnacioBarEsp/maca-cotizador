// Hoja Añadir flores e insumos v1.18 (W3 web): CSS canónico de proto-fotos + tablas.js.
// Aislado bajo .m118-supply. No toca tokens globales ni estilos de otras hojas.

const svgUrl = (s: string): string => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;

const RUIDO = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45  0 0 0 0 .35  0 0 0 0 .2  0 0 0 .1 -.03'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const FIBRA = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35  0 0 0 0 .22  0 0 0 0 .08  0 0 0 .5 -.18'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E")`;
const GRAIN_DAY = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .33 0 0 0 0 .27 0 0 0 0 .2 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const GRAIN_NIGHT = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const MADERA = (b: string): string =>
  `radial-gradient(circle at 23% 37%,rgb(84 56 28 / .16) 0 .6px,transparent 1.2px) 0 0/37px 29px ${b},radial-gradient(circle at 71% 64%,rgb(255 246 226 / .3) 0 .8px,transparent 1.4px) 5px 9px/23px 31px ${b},repeating-linear-gradient(88deg,transparent 0 23px,rgb(90 60 30 / .06) 23px 24px,transparent 24px 61px) ${b},linear-gradient(172deg,#cba36c,#b98f59) ${b}`;
const MADERA_N = (b: string): string =>
  `radial-gradient(circle at 23% 37%,rgb(0 0 0 / .18) 0 .6px,transparent 1.2px) 0 0/37px 29px ${b},linear-gradient(172deg,#6f5636,#5b4529) ${b}`;
const PINZA = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 24'><defs><linearGradient id='m' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f1f3f5'/><stop offset='.5' stop-color='#bcc3ca'/><stop offset='1' stop-color='#8e969e'/></linearGradient></defs><path d='M33 10V6a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v4' fill='none' stroke='#8b929a' stroke-width='3'/><rect x='5' y='9' width='86' height='13' rx='5' fill='url(#m)' stroke='#7d858d'/><path d='M15 17h66' stroke='#000' stroke-opacity='.16' stroke-width='1.5'/></svg>`,
);

export const supply118Style: string = `
.m118-supply{
  --ink:#183551;--dim:#516173;--rule:#e1d9ca;--rule2:#8e8474;--edge:#778692;--field:#fffdf7;
  --link:#204766;--focus:#204766;--gold:#805110;--green:#286048;--red:#972e31;
  --selBg:#f5ebd5;--selEdge:#95652a;--selMark:#95652a;--selInk:#183551;
  --fill:linear-gradient(155deg,#2c5475,#173654 78%);--fillInk:#fffef9;
  --fillShadow:0 2px 4px #17365529,0 7px 14px -9px #1736556b;
  --offBg:#eae3d6;--offInk:#525c66;--gFaint:#e9e0d2;
  --scrim:#18283a6b;--sheetPaper:#fffefa;--fieldTint:rgba(168,140,98,.05);
  --s-serif:"MCaslon",Georgia,serif;--s-sans:"MFranklin","Segoe UI",system-ui,sans-serif;
  --t:var(--m118-t,1);--td:var(--m118-td,1);
  --rCtl:10px;--rSheet:18px;--supply-frame:0px;
  font:400 16px/1.5 var(--s-sans);color:var(--ink);
}
@media (min-width:851px){.m118-supply{--supply-frame:85px}}
.m118-supply[data-night="true"]{
  --ink:#f2e6d2;--dim:#cdc6b8;--rule:#3b4f5c;--rule2:#8e8474;--edge:#90a2aa;--field:#1c2c38;
  --link:#c8dfee;--focus:#c8dfee;--gold:#efc17b;--green:#a9d8b7;--red:#ffb5a8;
  --selBg:#38302b;--selEdge:#efc17b;--selMark:#efc17b;--selInk:#f2e6d2;
  --fill:linear-gradient(150deg,#f3e6d2,#e6d3b3);--fillInk:#16232d;--fillShadow:0 2px 6px #0000004d;
  --offBg:#2b3c48;--offInk:#cdc6b8;--gFaint:#393c39;
  --scrim:#05090dcc;--sheetPaper:#1f2b35;--fieldTint:rgba(255,255,255,.04);
}
.m118-supply *,.m118-supply *::before,.m118-supply *::after{box-sizing:border-box}
.m118-supply :is(button,input){font:inherit;color:inherit}
.m118-supply button{cursor:pointer;-webkit-tap-highlight-color:transparent}
.m118-supply :focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.m118-supply .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;position:absolute}
.m118-supply .small{font-size:calc(13px*var(--t));line-height:1.45;color:var(--dim)}
.m118-supply .strong{font-weight:600}
.m118-supply .link{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;min-height:3rem;min-width:3rem;padding:.25rem .5rem;border:0;border-radius:10px;background:none;color:var(--link);font-weight:600;font-size:calc(15px*var(--t));text-decoration:none}
.m118-supply .link:active{opacity:.6}
.m118-supply .fill{display:inline-flex;align-items:center;justify-content:center;gap:.6rem;min-height:3.5rem;min-width:8rem;padding:.75rem 1.25rem;border:1px solid transparent;border-radius:14px;background:var(--fill);color:var(--fillInk);box-shadow:var(--fillShadow);font:400 calc(17px*var(--t))/1.3 var(--s-serif);text-align:center}
.m118-supply .fill:active{transform:scale(.98)}
.m118-supply .fill:disabled,.m118-supply .fill[aria-disabled="true"]{background:var(--offBg);color:var(--offInk);border-color:var(--gFaint);box-shadow:inset 0 1px 2px rgba(60,45,25,.14);cursor:not-allowed}
.m118-supply .fill:disabled:active{transform:none}

/* Velo y hoja blanca con pinza y marco de madera (tablas.js .tb-sh.tb-sh-blanca + .clsheet) */
.m118-supply .scrim{
  position:fixed;z-index:70;left:0;right:0;top:var(--supply-frame);bottom:0;touch-action:none;
  background:linear-gradient(180deg,color-mix(in srgb,var(--scrim) 40%,transparent),var(--scrim) 80%);
}
.m118-supply .sheet{
  position:fixed;z-index:71;left:0;right:0;bottom:0;max-height:90vh;overflow:hidden;
  padding:1rem 1.25rem calc(1.5rem + env(safe-area-inset-bottom,0px));
  border-radius:var(--rSheet) var(--rSheet) 0 0;
  background:var(--sheetPaper);
  box-shadow:0 -12px 28px -14px rgb(40 25 10 / .5);
}
.m118-supply .sheet.clsheet{display:flex;flex-direction:column;overflow:hidden;height:90vh}
.m118-supply .sheet.tb-sh{
  --tbP:#fffefa;--tbF:${RUIDO};--tbI:#183551;
  border-style:solid!important;border-color:transparent!important;
  border-width:1.65rem .5rem 0!important;border-radius:18px 18px 0 0!important;
  background:var(--tbF) padding-box,linear-gradient(var(--tbP),var(--tbP)) padding-box,${PINZA} 50% .12rem/6.2rem 1.55rem no-repeat border-box,${MADERA('border-box')} !important;
  color:var(--tbI);
  box-shadow:0 -12px 28px -14px rgb(40 25 10 / .5)!important;
}
.m118-supply[data-night="true"] .sheet.tb-sh{
  --tbP:#1f2b35;--tbF:none;--tbI:var(--ink);
  background:var(--tbF) padding-box,linear-gradient(var(--tbP),var(--tbP)) padding-box,${PINZA} 50% .12rem/6.2rem 1.55rem no-repeat border-box,${MADERA_N('border-box')} !important;
}
.m118-supply .sheet.tb-sh>.grab{opacity:0}
.m118-supply .grab{width:2.5rem;height:.3rem;border-radius:999px;background:var(--rule);margin:-.25rem auto .75rem;flex:none}
.m118-supply .clhead{position:static;flex:none;margin:0;padding:0 0 .25rem;background:none!important;border-bottom:1px dashed rgb(80 60 35 / .22)!important}
.m118-supply .sh{display:flex;align-items:center;justify-content:space-between;gap:.5rem 1rem;margin:0 0 .25rem;flex-wrap:wrap}
.m118-supply .sh .h2{flex:1;min-width:min-content;margin:0;font:400 calc(20px*var(--td))/1.25 var(--s-serif);color:inherit;text-wrap:balance;outline:none}
.m118-supply[data-night="true"] .clhead{border-bottom-color:rgb(242 230 210 / .3)!important}
.m118-supply .search{position:relative;display:block;margin:0 0 .25rem}
.m118-supply .search .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.m118-supply .search > svg{position:absolute;left:.8rem;top:50%;transform:translateY(-50%);width:20px;height:20px;color:var(--dim);pointer-events:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.m118-supply .search input{
  width:100%;height:48px;min-height:48px;padding:9.6px 12px 9.6px 41.6px;
  border:1px solid #857b6b;border-radius:10px;background:var(--field);color:var(--ink);
  font:400 calc(16px*var(--t))/24px var(--s-sans);box-shadow:inset 0 1px 2px rgb(60 45 25 / .14);
  -webkit-appearance:none;appearance:none;
}
.m118-supply[data-night="true"] .search input{border-color:var(--fieldEdge,#7a8d99);box-shadow:inset 0 1px 2px rgba(0,0,0,.28)}
.m118-supply .search input::placeholder{color:var(--dim);opacity:1}
.m118-supply .search input:focus,.m118-supply .search input:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.m118-supply .search input::-webkit-search-cancel-button{display:revert;-webkit-appearance:searchfield-cancel-button;cursor:pointer}
.m118-supply .list{flex:1 1 auto;min-height:0;overflow:auto;margin:0 -1.25rem calc(-1.5rem - env(safe-area-inset-bottom,0px));padding:0 1.25rem calc(1.5rem + env(safe-area-inset-bottom,0px));overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.m118-supply .list .lbl3{margin:16px 0 4px;padding:0;font:600 calc(13px*var(--t))/1.45 var(--s-sans);color:var(--dim)}
.m118-supply .list .opt{display:flex;align-items:center;gap:.75rem;width:100%;min-height:3.5rem;padding:.35rem 0;border:0;border-bottom:1px solid var(--rule);border-radius:0;background:none;text-align:left;color:var(--ink);font:400 calc(16px*var(--t))/1.5 var(--s-sans);transition:background-color 120ms cubic-bezier(.2,.8,.2,1)}
.m118-supply .list .opt:active{background-color:var(--fieldTint)}
.m118-supply .list .opt > svg.ico{width:32px;height:32px;margin:0 0 0 1.6px;flex:none;overflow:visible;forced-color-adjust:none;vertical-align:baseline}
.m118-supply .ico{--icl:var(--ink);}
.m118-supply .ico :is(path,circle,ellipse){stroke:var(--icl);stroke-width:1.15;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.m118-supply .ico .c{fill:var(--ic)}
.m118-supply .ico .c2{fill:var(--ic);fill-opacity:.5}
.m118-supply .ico .g{fill:var(--icg,#94b88c)}
.m118-supply .ico .k{fill:var(--ick,#efc65a)}
.m118-supply .ico .d{fill:var(--icd,#6b4a2b)}
.m118-supply .ico .w{fill:#fffdf8}
.m118-supply .ico .b{fill:#6f8fcf}
.m118-supply .ico .h{fill:var(--sheetPaper)}
.m118-supply .ico .l{fill:none}
.m118-supply .ico .cs{fill:none;stroke:var(--ic);stroke-width:1.6}
.m118-supply .ico .sh{fill:none;stroke:#fff;stroke-width:1.4;opacity:.8}
.m118-supply .ico .t{fill:var(--icl);stroke:none;opacity:.45}
.m118-supply .ico .tl{fill:#f6e3b0;stroke:none}
.m118-supply .list .opt > .grow{display:block;flex:1 1 0%;min-width:0}
.m118-supply .list .opt > .grow > span:first-child{display:block;font:400 calc(16px*var(--t))/1.5 var(--s-sans);color:var(--ink)}
.m118-supply .list .opt > .grow > .small{display:inline;font:400 calc(13px*var(--t))/1.45 var(--s-sans);color:var(--dim)}
.m118-supply .list .opt > svg.i{width:20px;height:20px;flex:none;color:var(--ink);fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.m118-supply .list .opt[aria-expanded="true"] > svg.i{transform:rotate(90deg)}

/* Panel de opciones (color / cómo lo compras / añadir) */
.m118-supply .mpanel{padding:.25rem 0 1rem;border-bottom:1px solid var(--rule)}
.m118-supply .mdib{display:flex;justify-content:flex-end;margin:-.15rem 0 -.35rem}
.m118-supply .mdib .link{min-height:2.75rem;padding:0 .1rem;color:var(--link);font-size:calc(13px*var(--t));text-decoration:underline;text-underline-offset:.2em}
.m118-supply .lbl2{margin:12px 0 1.6px;font:600 calc(13px*var(--t))/1.45 var(--s-sans);color:var(--dim)}
.m118-supply .segm{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;margin:12px 0 4px;padding:4px;border:0;border-radius:0;background:none}
.m118-supply .segm button{position:relative;min-height:48px;display:inline-flex;align-items:center;justify-content:center;gap:.4rem;padding:.3rem .35rem;border:0;border-radius:10px;background:none;color:var(--dim);font:500 calc(15px*var(--t))/1.15 var(--s-sans);text-align:center}
.m118-supply .segm button[aria-checked="true"]{color:var(--ink);font-weight:600}
.m118-supply .segm button .w{position:relative;display:inline-block}
.m118-supply .segm button .w::after{content:"";position:absolute;left:.05em;right:.05em;bottom:-.3em;height:2px;background:radial-gradient(circle at 1px 1px,currentColor .8px,transparent 1.1px) 0 0/5px 2px repeat-x;color:var(--dim);opacity:.55;pointer-events:none}
.m118-supply .segm button[aria-checked="true"] .w::after{opacity:0}
.m118-supply .picks{display:grid}
.m118-supply .pick{display:flex;align-items:center;gap:.75rem;width:100%;min-height:3rem;padding:0;border:0;border-radius:10px;background:none;text-align:left;font:500 calc(15px*var(--t))/1.35 var(--s-sans);color:var(--ink)}
.m118-supply .pick[aria-checked="true"]{font-weight:600}
.m118-supply .pick .grow{display:flex;justify-content:space-between;gap:.25rem 1rem;flex-wrap:wrap;min-width:0;flex:1}
.m118-supply .pick .money{font-family:var(--s-serif);font-weight:400;font-variant-numeric:tabular-nums lining-nums}
.m118-supply .mrow{display:flex;align-items:center;gap:.5rem 1rem;flex-wrap:wrap;margin-top:.75rem}
.m118-supply .mrow .fill{margin-left:auto}
.m118-supply .mp-step{display:inline-flex;align-items:center;gap:.5rem;font-variant-numeric:tabular-nums}
.m118-supply .mp-step button{min-width:44px;min-height:44px;border:1px solid var(--rule2);border-radius:50%;background:none;color:var(--ink);font-size:1.125rem}
.m118-supply .mp-step button:disabled{opacity:.55}
.m118-supply .mp-step output{min-width:2ch;text-align:center}
.m118-supply .mp-why{margin:.35rem 0 0;font-size:calc(13px*var(--t));line-height:1.45;color:var(--dim)}
.m118-supply .mp-unit{margin:.5rem 0 0;font-size:calc(13px*var(--t));line-height:1.45;color:var(--dim)}
.m118-supply .w-gold{color:var(--gold)}.m118-supply .strong{font-weight:600}
.m118-supply .supply-empty{width:100%;padding:2rem 0;text-align:left}
.m118-supply .supply-empty p{margin:0 0 .75rem;font-size:calc(13px*var(--t));line-height:1.45;color:var(--dim)}
.m118-supply .create-link{color:var(--link);font-weight:600}
.m118-supply .supply-alert{margin:.5rem 0 0;padding:.75rem;border:1px solid var(--red);border-radius:8px;font-size:calc(13px*var(--t));line-height:1.45;color:var(--ink)}
.m118-supply .create-end{display:flex;align-items:center;gap:.4rem;min-height:3rem;margin:1rem 0 0;padding:.25rem .5rem;border:0;border-radius:10px;background:none;color:var(--link);font-weight:600;font-size:calc(15px*var(--t));text-align:left}
.m118-supply .create-end svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round}

@media (min-width:851px) and (max-width:1023.98px){
  .m118-supply .sheet{max-height:calc(90vh - 76.5px)}
  .m118-supply .sheet.clsheet{max-height:calc(90vh - 76.5px)}
}
@media (min-width:1024px){
  .m118-supply .sheet{left:50%;right:auto;bottom:auto;top:calc(50% + 42.5px);transform:translate(-50%,-50%);width:30rem;max-height:calc(100vh - 133px);border-radius:var(--rSheet)}
  .m118-supply .sheet.clsheet{height:calc(100vh - 133px);max-height:calc(100vh - 133px)}
  .m118-supply .sheet.tb-sh{border-width:1.8rem .6rem .6rem!important;border-radius:18px!important;box-shadow:0 24px 50px -20px rgb(40 25 10 / .55)!important}
  .m118-supply .grab{display:none}
}
@media (prefers-reduced-motion:reduce){.m118-supply *{transition:none!important;animation:none!important}}
@media (forced-colors:active){.m118-supply .sheet{background:Canvas!important;border-color:CanvasText!important}.m118-supply .ico{forced-color-adjust:auto}}
`;
