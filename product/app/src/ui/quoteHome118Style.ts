// Estilos v1.18 para Cotizar (QuoteHome117.web). Scoped bajo .m118-quote-home.
// Valores copiados del canon (proto-fotos.html + modulo/papeles.js + modulo/forma.js + relieve rel=1).
// No usa variables globales fuera de .m118-quote-home; toma --m118-serif/--m118-sans del marco W1 con fallback local.

const GRAIN_DAY = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .33 0 0 0 0 .27 0 0 0 0 .2 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const GRAIN_NIGHT = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const RUIDO = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 -.32'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const FIBRA = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.55' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .35  0 0 0 0 .22  0 0 0 0 .08  0 0 0 .5 -.18'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E\")";

export const quoteHome118Style: string = `
.m118-quote-home{
  --fTitle:var(--m118-serif,"MCaslon",Georgia,serif);--wTitle:400;
  --fBody:var(--m118-sans,"MFranklin","Segoe UI",system-ui,sans-serif);
  --fMoney:var(--m118-serif,"MCaslon",Georgia,serif);--wMoney:400;
  --fName:var(--m118-serif,"MCaslon",Georgia,serif);--wName:400;
  --t:1;--td:1;--dock:4.25rem;--barH:0px;
  --rCtl:10px;--rCard:18px;--rSheet:24px;--rFill:14px;--rTile:50%;--h1:2rem;--h1d:2.5rem;--trackT:0;
  --fs-title:2rem;--fs-money:1.75rem;--fs-sect:1.375rem;--fs-t3:1.25rem;--fs-head:1.0625rem;--fs-body:1rem;--fs-sub:.9375rem;--fs-foot:.8125rem;--fs-cap:.75rem;
  --s1:.25rem;--s2:.5rem;--s3:.75rem;--s4:1rem;--s5:1.25rem;--s6:1.5rem;--s7:2rem;--s8:2.5rem;
  --o-off:.5;--o-art:.42;--o-press:.6;--o-mute:.8;
  --t-tap:120ms;--t-ui:180ms;--t-nav:220ms;--t-capa:260ms;--t-largo:400ms;--t-fiesta:800ms;
  --ease-out:cubic-bezier(.2,.8,.2,1);--ease-io:cubic-bezier(.4,0,.6,1);
  --grain:${GRAIN_DAY};--grainN:${GRAIN_NIGHT};
  --bg:#fbf8f1;
  --bgimg:radial-gradient(43% 30rem at 21% 0,#f2dcb980,#f2dcb900 94%),radial-gradient(58% 30rem at 89% 0,#dbeaf2c0,#dbeaf200 90%),linear-gradient(180deg,#fffcf6,#f7f2e8 70rem);
  --ink:#183551;--dim:#516173;--rule:#e1d9ca;--rule2:#8e8474;--edge:#778692;--field:#fffdf7;
  --fill:linear-gradient(155deg,#2c5475,#173654 78%);--fillInk:#fffef9;
  --fillShadow:0 2px 4px #17365529,0 7px 14px -9px #1736556b;
  --link:#204766;--focus:#204766;--gold:#805110;--green:#286048;--red:#972e31;
  --selBg:#f5ebd5;--selEdge:var(--selMark);--selInk:#183551;--selMark:#95652a;
  --hover:#f3ede2;--raised:#fffdf8;
  --paper:#fffdf9;--paperInk:#2e4a63;--paperMuted:#5e6873;--paperGold:#755b00;--paperLine:#e4dccd;
  --photo:#efe5d8;--photoEdge:#c9b59a;--figure:#1c2630;--archHi:#fffaf2;
  --mat:radial-gradient(circle at 50% 44%,#fbf7ef 0%,#efe5d5 100%);--matRing:#f8f2e6;
  --paperCard:0 1px 0 rgba(120,95,60,.28),0 9px 18px -11px rgba(60,45,25,.28);
  --soft:var(--dim);
  color:var(--ink);
  font:400 calc(1rem*var(--t))/1.5 var(--fBody);
  -webkit-text-size-adjust:100%;overflow-wrap:break-word;
}
.m118-quote-home[data-m="noche"]{
  --grain:${GRAIN_NIGHT};
  --bg:#16232d;
  --bgimg:radial-gradient(70% 32rem at 0 0,#243e4e,#16232d00),radial-gradient(57% 32rem at 100% 0,#372e2a,#16232d00);
  --ink:#f2e6d2;--dim:#cdc6b8;--rule:#3b4f5c;--rule2:#8e8474;--edge:#90a2aa;--field:#1c2c38;
  --fill:linear-gradient(150deg,#f3e6d2,#e6d3b3);--fillInk:#16232d;--fillShadow:none;
  --link:#c8dfee;--focus:#c8dfee;--gold:#efc17b;--green:#a9d8b7;--red:#ffb5a8;
  --selBg:#38302b;--selEdge:var(--selMark);--selInk:#f2e6d2;--selMark:#efc17b;
  --hover:#2c4250;--raised:#263946;
  --paper:#e9e1d3;--paperLine:#cfc5b3;
  --photo:#213039;--photoEdge:#3d505c;--archHi:#2c3a44;
  --mat:radial-gradient(circle at 50% 44%,#293843 0%,#1e2b34 100%);--matRing:#192731;
  --paperCard:0 1px 0 rgba(0,0,0,.45);
}
.m118-quote-home *,.m118-quote-home *::before,.m118-quote-home *::after{box-sizing:border-box}
.m118-quote-home svg.i{width:calc(1.25rem*min(var(--t),1.5));height:calc(1.25rem*min(var(--t),1.5));flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;display:block}
.m118-quote-home .mi svg.i{width:calc(1.25rem*min(var(--t),1.5));height:calc(1.25rem*min(var(--t),1.5))}
.m118-quote-home .mode.m1 .art{color:var(--tempOnFill,var(--mArt))}
.m118-quote-home[data-temp] .mode:not(.m1) .art{color:var(--tempInk,var(--mArt))}
.m118-quote-home[data-temp] .mode.m1 .art{color:var(--tempOnFill,var(--mArt))}
.m118-quote-home[data-temp="valentin"][data-m="dia"]{--tempInk:#b8456a;--tempOnFill:#f3a6bd}
.m118-quote-home[data-temp="valentin"][data-m="noche"]{--tempInk:#f3a6bd;--tempOnFill:#b8456a}
.m118-quote-home[data-temp="madres"][data-m="dia"]{--tempInk:#c4532f;--tempOnFill:#f5ab8f}
.m118-quote-home[data-temp="madres"][data-m="noche"]{--tempInk:#f5ab8f;--tempOnFill:#c4532f}
.m118-quote-home[data-temp="muertos"][data-m="dia"]{--tempInk:#c96f00;--tempOnFill:#f6b24a}
.m118-quote-home[data-temp="muertos"][data-m="noche"]{--tempInk:#f6b24a;--tempOnFill:#b86200}
.m118-quote-home[data-temp="navidad"][data-m="dia"]{--tempInk:#b3262e;--tempOnFill:#f19a9a}
.m118-quote-home[data-temp="navidad"][data-m="noche"]{--tempInk:#f19a9a;--tempOnFill:#b3262e}
.m118-quote-home[data-temp="valentin"] .mode.m1 .art{color:var(--tempOnFill)}
.m118-quote-home button,.m118-quote-home input{font:inherit;color:inherit}
.m118-quote-home button{cursor:pointer}
.m118-quote-home :focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.m118-quote-home .wrap{max-width:70rem;margin:0 auto}
.m118-quote-home .wrap.wide{max-width:70rem}
.m118-quote-home .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.m118-quote-home .grow{flex:1;min-width:0}
.m118-quote-home h1,.m118-quote-home h2,.m118-quote-home h3,.m118-quote-home p{margin:0}
.m118-quote-home h1,.m118-quote-home h2,.m118-quote-home h3{font-weight:400;text-wrap:balance}
.m118-quote-home p,.m118-quote-home .small{text-wrap:pretty}
.m118-quote-home h1{font:var(--wTitle) calc(var(--h1)*var(--td))/1.12 var(--fTitle);letter-spacing:var(--trackT);font-size:calc(var(--fs-title)*var(--td))}
@media (max-width:850px){.m118-quote-home h1{padding-right:6.1rem}}
.m118-quote-home .h2{font:var(--wTitle) calc(var(--fs-sect)*var(--td))/1.25 var(--fTitle);letter-spacing:var(--trackT)}
.m118-quote-home .blk-h .h2{font-size:calc(var(--fs-sect)*var(--td))}
.m118-quote-home .small{font-size:calc(var(--fs-foot)*var(--t));line-height:1.45;color:var(--dim)}
.m118-quote-home .strong{font-weight:600}
.m118-quote-home .money{font-family:var(--fMoney);font-weight:var(--wMoney);font-variant-numeric:tabular-nums lining-nums;color:var(--ink)}
.m118-quote-home .cts{font-size:.8em}
.m118-quote-home .w-green{color:var(--green)}.m118-quote-home .w-gold{color:var(--gold)}.m118-quote-home .w-red{color:var(--red)}
.m118-quote-home .wait{color:var(--dim)}
.m118-quote-home .link{display:inline-flex;align-items:center;gap:.4rem;min-height:3rem;min-width:3rem;padding:.25rem .5rem;border:0;border-radius:var(--rCtl);background:none;color:var(--link);font-weight:600;font-size:calc(var(--fs-sub)*var(--t))}
.m118-quote-home .blk{padding:1.75rem 0 0}
.m118-quote-home .blk.first{padding-top:.75rem}
.m118-quote-home .blk-h{display:flex;align-items:center;gap:.65rem;margin-bottom:.75rem;flex-wrap:wrap}
.m118-quote-home .blk-h .right{margin-left:auto}
.m118-quote-home .blk-h .tile{display:none}
.m118-quote-home .blk-h{gap:.5rem}
.m118-quote-home .blk{border-top:1px solid var(--rule);margin-top:1.5rem;padding-top:1.25rem}
.m118-quote-home .blk.first{border-top:0;margin-top:0;padding-top:.75rem}

/* Filas y tiras de cotizaciones */
.m118-quote-home .row{display:flex;align-items:center;gap:.85rem;width:100%;min-height:3.5rem;padding:.65rem 0;border:0;border-bottom:1px solid var(--rule);background:none;text-align:left;color:var(--ink);border-radius:0;flex-wrap:wrap;row-gap:.35rem}
.m118-quote-home .row:last-child{border-bottom:0}
.m118-quote-home .row>.grow{flex:1 1 calc(6rem*var(--t))}
.m118-quote-home .row>.arch+.grow{flex-basis:calc(5rem*var(--t))}
.m118-quote-home .row .who{display:block;font:var(--wName) calc(1.125rem*var(--t))/1.3 var(--fName);font-size:calc(var(--fs-head)*var(--t))}
.m118-quote-home .row .end{margin-left:auto;text-align:right;display:grid;justify-items:end;gap:.1rem}
.m118-quote-home .row .end .money{font-size:calc(1rem*var(--t))}
.m118-quote-home .qlist .row .end .money{font-size:calc(1.0625rem*var(--t))}
.m118-quote-home .arch{width:4rem;height:5rem;flex:none;border-radius:2rem 2rem .25rem .25rem;background:var(--photo);border:1px solid var(--photoEdge);overflow:hidden;display:grid;place-items:end center}
.m118-quote-home .arch svg{width:100%;height:92%}
.m118-quote-home[data-m="noche"] .arch{filter:brightness(.92)}
.m118-quote-home .small .cts{font-size:1em}
.m118-quote-home .list .lbl3{margin:1rem 0 .25rem;color:var(--dim);font-size:calc(var(--fs-sub)*var(--t))}
.m118-quote-home .empty{display:grid;justify-items:start;gap:.25rem;padding:1rem 0}
.m118-quote-home .empty p{color:var(--dim)}
.m118-quote-home .vacio{display:block;width:min(13rem,72vw);height:auto;aspect-ratio:200/160;margin:0 0 .75rem;color:var(--dim);overflow:visible}
.m118-quote-home .vacio .vl{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 2;stroke-dashoffset:0;opacity:.8}
.m118-quote-home .vacio .vf{stroke:none;opacity:.7}
.m118-quote-home .vacio .vf.r{fill:#e07f98}.m118-quote-home .vacio .vf.g{fill:#6f9d72}.m118-quote-home .vacio .vf.k{fill:#d6a35f}.m118-quote-home .vacio .vf.o{fill:#f0a23a}.m118-quote-home .vacio .vf.b{fill:#7fa3c9}.m118-quote-home .vacio .vf.c{fill:#a9c7dd}

/* Cotizar: tres tarjetas */
.m118-quote-home .modes{display:grid;gap:.75rem;margin:1rem 0 .25rem}
.m118-quote-home .mode{position:relative;overflow:hidden;display:flex;align-items:center;gap:1rem;width:100%;min-height:5.75rem;padding:1rem 1.25rem;border:0;border-radius:var(--rCard);text-align:left;color:var(--mInk);background:var(--mBg);transition:transform var(--t-tap) var(--ease-out)}
.m118-quote-home .mode:active{transform:scale(.985)}
.m118-quote-home .mode .mi{position:relative;z-index:1;width:3rem;height:3rem;flex:none;display:grid;place-items:center;border-radius:50%;background:var(--mIc);color:var(--mIcInk,var(--mInk))}
.m118-quote-home .mode .grow{position:relative;z-index:1;display:grid;gap:.15rem;padding-right:2rem}
.m118-quote-home .mode .mt{font:400 calc(1.375rem*var(--td))/1.2 var(--fTitle);font-size:calc(var(--fs-sect)*var(--td))}
.m118-quote-home .mode .ms{font-size:calc(.875rem*var(--t));color:var(--mSub);font-size:calc(var(--fs-sub)*var(--t))}
.m118-quote-home .mode .art{position:absolute;right:-.75rem;bottom:-1.5rem;width:7.5rem;height:7.5rem;color:var(--mArt);opacity:var(--o-art);pointer-events:none}
.m118-quote-home .mode .mi{box-shadow:none;border:1px solid rgb(24 53 81 / .16);outline:1px solid currentColor;outline-offset:-4px}
.m118-quote-home .mode .art{-webkit-mask-image:linear-gradient(to left,#000 42%,rgba(0,0,0,.12) 100%);mask-image:linear-gradient(to left,#000 42%,rgba(0,0,0,.12) 100%)}
.m118-quote-home .mode.m3 .art{right:-1.35rem;bottom:-1.85rem;transform:scale(.86);transform-origin:right bottom}
.m118-quote-home[data-m="dia"] .mode{border-radius:18px;border:1px solid transparent;box-shadow:var(--paperCard)}
.m118-quote-home[data-m="dia"] .mode.m1{--mBg:var(--grainN),linear-gradient(150deg,#254868 0%,#173452 58%,#10253b 100%);border-color:rgb(15 35 56 / .4);--artFill:rgba(255,255,255,.14);box-shadow:0 2px 0 rgb(15 35 56),0 10px 20px -10px rgb(15 35 56 / .44);--mInk:#fffef9;--mSub:#d6e2eb;--mIc:#fffef9;--mIcInk:#183551;--mArt:#fffef9}
.m118-quote-home[data-m="dia"] .mode.m2{--mBg:var(--grain),linear-gradient(150deg,#eef4f9 0%,#dce7f1 100%);border-color:rgb(24 53 81 / .18);--artFill:rgba(44,84,117,.12);--mInk:#183551;--mSub:#3d5266;--mIc:#183551;--mIcInk:#fffef9;--mArt:#2c5475}
.m118-quote-home[data-m="dia"] .mode.m3{--mBg:var(--grain),linear-gradient(150deg,#fbf3e4 0%,#eeddc2 100%);border-color:rgb(168 140 98 / .26);--artFill:rgba(128,81,16,.12);--mInk:#183551;--mSub:#5a4630;--mIc:#fffdf8;--mIcInk:#183551;--mArt:#805110}
.m118-quote-home[data-m="dia"] .mode.m1 .mi{background:var(--bg);outline-color:rgb(24 53 81 / .22)}
.m118-quote-home[data-m="dia"] .mode.m2 .mi{background:var(--ink);border-color:rgb(24 53 81 / .35);outline-color:rgb(255 255 255 / .26)}
.m118-quote-home[data-m="dia"] .mode.m3 .mi{background:var(--raised);border-color:rgb(168 140 98 / .28);outline-color:rgb(128 81 16 / .22)}
.m118-quote-home[data-m="noche"] .mode{border-radius:18px;border:1px solid rgb(255 255 255 / .1);box-shadow:var(--paperCard)}
.m118-quote-home[data-m="noche"] .mode.m1{--mBg:var(--grain),linear-gradient(150deg,#f3e6d2 0%,#e4cfa9 100%);border-color:rgb(239 193 123 / .36);--artFill:rgba(22,35,45,.12);--mInk:#16232d;--mSub:#3a4853;--mIc:#16232d;--mIcInk:#f3e6d2;--mArt:#16232d}
.m118-quote-home[data-m="noche"] .mode.m2{--mBg:var(--grainN),linear-gradient(150deg,#243e52 0%,#1b2d3b 100%);border-color:rgb(255 255 255 / .18);--artFill:rgba(200,223,238,.12);--mInk:#f2e6d2;--mSub:#cdc6b8;--mIc:#16232d;--mIcInk:#f2e6d2;--mArt:#c8dfee}
.m118-quote-home[data-m="noche"] .mode.m3{--mBg:var(--grainN),linear-gradient(150deg,#3f3326 0%,#2b241d 100%);border-color:rgb(239 193 123 / .24);--artFill:rgba(239,193,123,.12);--mInk:#f2e6d2;--mSub:#dccbb0;--mIc:#ffffff14;--mArt:#efc17b}
.m118-quote-home[data-m="noche"] .mode .mi{border-color:rgb(255 255 255 / .16);outline-color:rgb(255 255 255 / .18)}
.m118-quote-home[data-m="noche"] .mode.m1 .mi{outline-color:rgb(243 230 210 / .28)}
.m118-quote-home[data-t="200"] .mode .art{display:none}
.m118-quote-home[data-t="200"] .mode .grow{padding-right:0}
@media (min-width:1024px){
  .m118-quote-home .modes{grid-template-columns:repeat(3,minmax(0,1fr));gap:1rem;margin-top:1.5rem}
  .m118-quote-home .mode{min-height:9rem;align-items:flex-start;flex-direction:column;justify-content:space-between;padding:1.25rem}
  .m118-quote-home .mode .grow{flex:none;padding-right:5rem}
  .m118-quote-home .mode .art{width:9rem;height:9rem}
}

/* Inicio de Cotizar: hoja marfil con cordel (ini-cot) y kraft (ini-ram) */
.m118-quote-home .ini-cot{position:relative;margin-top:1.6rem;padding:1.5rem 1rem .9rem 2.4rem!important;border:0!important;border-radius:4px;background:${RUIDO},#f7f3ea;box-shadow:0 0 0 1px rgb(120 100 70 / .12),0 10px 20px -16px rgb(60 45 25 / .4)}
.m118-quote-home .ini-cot::before{content:"";position:absolute;left:1.15rem;top:0;bottom:0;width:3px;border-radius:2px;background:repeating-linear-gradient(170deg,#a88a64 0 3px,#8a6e4c 3px 5px)}
.m118-quote-home .ini-cot::after{content:"";position:absolute;left:0;right:0;top:.62rem;height:3px;border-radius:2px;background:repeating-linear-gradient(80deg,#a88a64 0 3px,#8a6e4c 3px 5px)}
.m118-quote-home .ini-cot>.ini-mono{display:none}
.m118-quote-home .ini-cot>.blk-h{position:relative;z-index:1}
.m118-quote-home .ini-cot .qlist{position:relative;z-index:1}
.m118-quote-home .ini-cot .qlist .row{position:relative;border-bottom-color:transparent}
.m118-quote-home .ini-cot .qlist .row:not(:last-child)::after{content:"";position:absolute;left:calc(4rem + .85rem);right:0;bottom:-1px;height:1px;background:linear-gradient(90deg,var(--rule),var(--rule) 78%,transparent);pointer-events:none}
.m118-quote-home[data-m="noche"] .ini-cot{background:#26231f;box-shadow:0 0 0 1px rgb(255 255 255 / .08)}
.m118-quote-home aside.ini-ram{position:relative;margin-top:1.6rem;padding:1.7rem 1.1rem 1.2rem!important;border:0!important;border-radius:2px;background:${FIBRA},#e6cc9f;color:#2e2213;box-shadow:0 1px 2px rgb(0 0 0 / .1),0 14px 24px -16px rgb(60 35 10 / .55);rotate:.35deg}
.m118-quote-home aside.ini-ram::before,.m118-quote-home aside.ini-ram::after{content:"";position:absolute;top:-.55rem;width:4.4rem;height:1.25rem;background:rgb(240 232 210 / .82);box-shadow:0 1px 1px rgb(0 0 0 / .1)}
.m118-quote-home aside.ini-ram::before{left:.8rem;rotate:-7deg}
.m118-quote-home aside.ini-ram::after{right:.8rem;rotate:6deg}
.m118-quote-home aside.ini-ram .small,.m118-quote-home aside.ini-ram .rc-p{color:#56432b}
.m118-quote-home aside.ini-ram .link{color:#5a3b12}
.m118-quote-home aside.ini-ram .blk-h .h2{color:#2e2213}
.m118-quote-home[data-m="noche"] aside.ini-ram{background:#3a2e20;color:inherit}
.m118-quote-home[data-m="noche"] aside.ini-ram .small,.m118-quote-home[data-m="noche"] aside.ini-ram .rc-p,.m118-quote-home[data-m="noche"] aside.ini-ram .link,.m118-quote-home[data-m="noche"] aside.ini-ram .blk-h .h2{color:inherit}
.m118-quote-home[data-m="noche"] aside.ini-ram::before,.m118-quote-home[data-m="noche"] aside.ini-ram::after{background:rgb(200 190 165 / .35)}

/* Foto instantánea con cinta de papel kraft */
.m118-quote-home .archp{position:relative;overflow:visible!important;display:block;box-sizing:border-box;padding:6% 6% 20%!important;border-radius:3px!important;background:#fffdf8!important;border:1px solid rgb(60 45 30 / .10)!important;box-shadow:0 1px 1px rgb(60 45 30 / .08),0 10px 18px -12px rgb(60 45 30 / .45)!important;rotate:-1.2deg;aspect-ratio:auto}
.m118-quote-home .archp img{display:block;width:100%;height:100%;object-fit:cover!important;object-position:center!important;border-radius:1px;box-shadow:inset 0 0 0 1px rgb(0 0 0 / .06);background:var(--photo)}
.m118-quote-home .archp svg{display:block;width:100%;height:100%!important;margin-top:0!important;object-fit:cover!important;object-position:center!important;border-radius:1px;background:radial-gradient(85% 60% at 50% 72%,var(--archHi),var(--photo))}
.m118-quote-home .archp::before{content:"";position:absolute;z-index:1;top:-7px;left:29%;width:42%;height:15px;rotate:-4deg;background:repeating-linear-gradient(-45deg,rgb(255 255 255 / .22) 0 5px,transparent 5px 10px),rgb(216 191 148 / .80);clip-path:polygon(0 0,4% 22%,0 44%,4% 66%,0 88%,2% 100%,98% 100%,100% 82%,96% 60%,100% 38%,96% 18%,100% 0);pointer-events:none}
.m118-quote-home[data-m="noche"] .archp{background:#f4ecdf!important;border-color:rgb(0 0 0 / .2)!important;box-shadow:0 12px 22px -12px rgb(0 0 0 / .7)!important}
.m118-quote-home[data-m="noche"] .archp :is(img,svg){background:radial-gradient(85% 60% at 50% 72%,#fbf5ea,#efe5d8)!important}
.m118-quote-home .archp{transition:transform 220ms cubic-bezier(.23,1,.32,1),rotate 220ms cubic-bezier(.23,1,.32,1)}
.m118-quote-home .arch{position:relative;overflow:visible!important;box-sizing:border-box;padding:3px 3px 9px!important;border-radius:2px!important;background:#fffdf8!important;border:1px solid rgb(60 45 30 / .12)!important;box-shadow:0 1px 1px rgb(60 45 30 / .08),0 6px 10px -6px rgb(60 45 30 / .5)!important;rotate:-2deg;place-items:stretch!important}
.m118-quote-home .arch :is(img,svg){display:block;width:100%!important;height:100%!important;margin:0!important;object-fit:cover!important;object-position:center!important;border-radius:1px;background:radial-gradient(85% 60% at 50% 72%,var(--archHi),var(--photo))}
.m118-quote-home .arch::before{content:"";position:absolute;z-index:1;top:-4px;left:27%;width:46%;height:8px;rotate:-5deg;background:repeating-linear-gradient(-45deg,rgb(255 255 255 / .22) 0 4px,transparent 4px 8px),rgb(216 191 148 / .85);clip-path:polygon(0 0,5% 25%,0 50%,5% 75%,0 100%,100% 100%,95% 75%,100% 50%,95% 25%,100% 0);pointer-events:none}
.m118-quote-home .row:nth-child(even) .arch{rotate:1.6deg}
.m118-quote-home .row:nth-child(even) .arch::before{rotate:4deg;left:29%}
.m118-quote-home[data-m="noche"] .arch{background:#f4ecdf!important;border-color:rgb(0 0 0 / .2)!important;box-shadow:0 8px 14px -8px rgb(0 0 0 / .7)!important}
.m118-quote-home .arch{filter:none}
.m118-quote-home[data-m="noche"] .arch,.m118-quote-home[data-m="noche"] .ph{filter:brightness(.92)}
.m118-quote-home .archp .ph{display:block;width:100%;height:100%;object-fit:cover}
.m118-quote-home .ini-r{display:flex;flex-direction:column;align-items:center;gap:.3rem;padding:.35rem .25rem .6rem;border:0;border-radius:18px;background:transparent;color:inherit;font:inherit;cursor:pointer;text-align:center;transition:transform 180ms cubic-bezier(.23,1,.32,1),background-color 180ms ease}
.m118-quote-home .ini-r .archp{width:min(100%,7rem);aspect-ratio:4/5;margin-bottom:.45rem}
.m118-quote-home .ini-r .rc-n{font:var(--wName) calc(1.0625rem*var(--t))/1.25 var(--fName);color:var(--ink)}
.m118-quote-home aside.ini-ram .ini-r .small{color:var(--dim)}
.m118-quote-home .ini-r:active{transform:scale(.97)}
.m118-quote-home .rc-n{font:var(--wName) calc(1.125rem*var(--t))/1.25 var(--fName)}
@media (min-width:1024px){
  .m118-quote-home .ini-dos{display:grid;grid-template-columns:minmax(0,2.1fr) minmax(0,1fr);gap:2.5rem;align-items:start}
  .m118-quote-home .ini-cot{margin-top:1.6rem}
  .m118-quote-home .ini-ramos{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem .9rem;margin-top:.75rem}
}
@media (hover:hover) and (pointer:fine){
  .m118-quote-home .mode{transition:transform 200ms cubic-bezier(.23,1,.32,1),box-shadow 200ms ease,filter 200ms ease}
  .m118-quote-home .mode:hover{transform:translateY(-3px) scale(1.015);filter:brightness(1.04);box-shadow:0 14px 28px -16px #18355166}
  .m118-quote-home .mode:hover .mi{transform:rotate(-10deg) scale(1.08)}
  .m118-quote-home .mode .mi{transition:transform 200ms cubic-bezier(.23,1,.32,1)}
  .m118-quote-home .qlist .row,.m118-quote-home .ini-r{transition:background-color 180ms ease,transform 180ms cubic-bezier(.23,1,.32,1)}
  .m118-quote-home .qlist .row:hover{background-color:var(--hover)}
  .m118-quote-home .qlist .row .arch,.m118-quote-home .ini-r .archp{transition:transform 220ms cubic-bezier(.23,1,.32,1)}
  .m118-quote-home .qlist .row:hover .arch{transform:rotate(-4deg) scale(1.06)}
  .m118-quote-home .ini-r:hover{background-color:var(--hover);transform:translateY(-3px)}
  .m118-quote-home .ini-r:hover .archp{transform:translateY(-3px)!important;rotate:0deg}
  .m118-quote-home .ini-r .archp{transition:transform 220ms cubic-bezier(.23,1,.32,1),rotate 220ms cubic-bezier(.23,1,.32,1)}
}
.m118-quote-home .qlist .row:active{transform:scale(.99)}
@media (prefers-reduced-motion:reduce){
  .m118-quote-home :is(.mode,.mode .mi,.qlist .row,.qlist .row .arch,.ini-r,.ini-r .archp){transition:none!important;transform:none!important}
}
@media (forced-colors:active){
  .m118-quote-home .ini-cot,.m118-quote-home aside.ini-ram{background:Canvas;border:1px solid CanvasText!important}
  .m118-quote-home .ini-cot::before,.m118-quote-home .ini-cot::after,.m118-quote-home .ini-mono,.m118-quote-home aside.ini-ram::before,.m118-quote-home aside.ini-ram::after,.m118-quote-home .archp::before,.m118-quote-home .arch::before{display:none}
}

/* Hojas de apoyo (confirmación papelera / avisos de producción) fuera del canon basal */
.m118-quote-home .m118-modal-overlay{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:20px;background:rgba(19,46,82,.5)}
.m118-quote-home .m118-modal-sheet{width:100%;max-width:440px;display:grid;gap:14px;padding:20px;border:1px solid var(--rule);border-radius:var(--rSheet);background:var(--raised);color:var(--ink)}
.m118-quote-home .m118-modal-sheet h2{font:400 24px/1.2 var(--fTitle)}
.m118-quote-home .m118-modal-sheet p{font-size:calc(var(--fs-foot)*var(--t));line-height:1.45;color:var(--dim)}
.m118-quote-home .m118-modal-sheet .strong{color:var(--ink);font-size:calc(var(--fs-sub)*var(--t))}
.m118-quote-home .m118-modal-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end}
.m118-quote-home .m118-modal-btn{min-height:48px;padding:.55rem 1rem;border:1px solid var(--ink);border-radius:var(--rCtl);background:none;color:var(--ink);font-weight:600;font-size:calc(var(--fs-sub)*var(--t))}
.m118-quote-home .m118-modal-btn.primary{border-color:transparent;background:var(--fill);color:var(--fillInk)}
.m118-quote-home .m118-notice{position:fixed;left:20px;right:20px;bottom:20px;z-index:65;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px;margin:0 auto;max-width:680px;padding:10px 16px;border-radius:12px;background:var(--toast,#173653);color:#fff}
.m118-quote-home .m118-notice p{color:#fff;font-size:calc(var(--fs-foot)*var(--t))}
.m118-quote-home .m118-notice button{min-height:48px;min-width:48px;border:0;background:none;color:#ffdf9e;font-weight:600;font-size:calc(var(--fs-foot)*var(--t))}
`;
