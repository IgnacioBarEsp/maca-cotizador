// Estilos v1.18 para Mis cotizaciones (DraftList117.web). Scoped bajo .m118-cots.
// Copia del canon: proto-fotos.html (base, filas, filtros), modulo/listas.js (hoja cuadriculada),
// modulo/forma.js (foto con cinta), modulo/gestos.js (acciones existentes).

const GRAIN_DAY = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .33 0 0 0 0 .27 0 0 0 0 .2 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const GRAIN_NIGHT = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const QH_R = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='14'%3E%3Cpath d='M0 14V6.2 L1.8 5.1 L3.1 6.4 L4.6 4.9 L6.2 5.8 L7.4 4.6 L8.9 5.9 L10.2 5.2 A4.8 4.8 0 0 0 19.8 5.2 L21.4 6.1 L22.8 4.4 L24.5 5.6 L26.1 4.8 L27.3 6.3 L28.9 4.9 L30.4 5.7 L32.1 4.5 L33.6 5.5 L35.2 4.7 L36.9 6 L38.4 5.1 L40.2 5.4 A4.6 4.9 0 0 0 49.8 5.0 L51.2 4.3 L52.9 5.9 L54.3 4.6 L55.8 5.3 L57.6 4.2 L59.1 5.8 L60.7 4.9 L62.2 6.2 L63.8 4.5 L65.5 5.6 L67.1 4.4 L68.6 5.7 L70.2 5.1 A4.9 4.7 0 0 0 79.8 5.3 L81.3 4.4 L82.9 6 L84.4 4.8 L86.1 5.9 L87.6 4.6 L88.9 5.7 L90 6.2 V14Z'/%3E%3C/svg%3E\") 0 0/90px 14px repeat-x,linear-gradient(#000 0 0) 0 13px/100% calc(100% - 13px) no-repeat";

export const draftList118Style: string = `
.m118-cots{
  --fTitle:var(--m118-serif,"MCaslon",Georgia,serif);--wTitle:400;
  --fBody:var(--m118-sans,"MFranklin","Segoe UI",system-ui,sans-serif);
  --fMoney:var(--m118-serif,"MCaslon",Georgia,serif);--wMoney:400;
  --fName:var(--m118-serif,"MCaslon",Georgia,serif);--wName:400;
  --t:1;--td:1;--dock:4.25rem;--barH:0px;
  --rCtl:10px;--rCard:18px;--rSheet:24px;--rFill:14px;--rTile:50%;--h1:2rem;--h1d:2.5rem;--trackT:0;
  --fs-title:2rem;--fs-money:1.75rem;--fs-sect:1.375rem;--fs-t3:1.25rem;--fs-head:1.0625rem;--fs-body:1rem;--fs-sub:.9375rem;--fs-foot:.8125rem;--fs-cap:.75rem;
  --s1:.25rem;--s2:.5rem;--s3:.75rem;--s4:1rem;--s5:1.25rem;--s6:1.5rem;--s7:2rem;--s8:2.5rem;
  --grain:${GRAIN_DAY};--grainN:${GRAIN_NIGHT};
  --bg:#fbf8f1;
  --ink:#183551;--dim:#516173;--rule:#e1d9ca;--rule2:#8e8474;--edge:#778692;--field:#fffdf7;
  --fieldEdge:#857b6b;
  --fill:linear-gradient(155deg,#2c5475,#173654 78%);--fillInk:#fffef9;
  --fillShadow:0 2px 4px #17365529,0 7px 14px -9px #1736556b;
  --link:#204766;--focus:#204766;--gold:#805110;--green:#286048;--red:#972e31;
  --selBg:#f5ebd5;--selEdge:var(--selMark);--selInk:#183551;--selMark:#95652a;
  --hover:#f3ede2;--raised:#fffdf8;
  --photo:#efe5d8;--photoEdge:#c9b59a;--archHi:#fffaf2;
  --soft:var(--dim);
  --qhP:#fffdf7;--qhL:rgb(70 110 160 / .12);--qhM:rgb(196 92 92 / .45);--qhR:${QH_R};
  color:var(--ink);
  font:400 calc(1rem*var(--t))/1.5 var(--fBody);
  -webkit-text-size-adjust:100%;overflow-wrap:break-word;
}
.m118-cots[data-m="noche"]{
  --grain:${GRAIN_NIGHT};--bg:#16232d;
  --ink:#f2e6d2;--dim:#cdc6b8;--rule:#3b4f5c;--rule2:#8e8474;--edge:#90a2aa;--field:#1c2c38;
  --fieldEdge:#7a8d99;
  --fill:linear-gradient(150deg,#f3e6d2,#e6d3b3);--fillInk:#16232d;--fillShadow:none;
  --link:#c8dfee;--focus:#c8dfee;--gold:#efc17b;--green:#a9d8b7;--red:#ffb5a8;
  --selBg:#38302b;--selEdge:var(--selMark);--selInk:#f2e6d2;--selMark:#efc17b;
  --hover:#20323f;--raised:#263946;
  --photo:#213039;--photoEdge:#3d505c;--archHi:#2c3a44;
  --qhP:#26313b;--qhL:rgb(160 190 230 / .12);--qhM:rgb(255 140 140 / .3);
}
.m118-cots *,.m118-cots *::before,.m118-cots *::after{box-sizing:border-box}
.m118-cots button,.m118-cots input{font:inherit;color:inherit}
.m118-cots button{cursor:pointer}
.m118-cots :focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.m118-cots svg.i{width:calc(1.25rem*min(var(--t),1.5));height:calc(1.25rem*min(var(--t),1.5));flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.m118-cots .wrap{max-width:70rem;margin:0 auto}
.m118-cots .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.m118-cots h1,.m118-cots h2,.m118-cots h3,.m118-cots p{margin:0}
.m118-cots h1,.m118-cots h2{margin:0;font-weight:400;text-wrap:balance}
.m118-cots h1{font:var(--wTitle) calc(var(--h1)*var(--td))/1.12 var(--fTitle);letter-spacing:var(--trackT);font-size:calc(var(--fs-title)*var(--td))}
.m118-cots .strong{font-weight:600}
.m118-cots .money{font-family:var(--fMoney);font-weight:var(--wMoney);font-variant-numeric:tabular-nums lining-nums;color:var(--ink)}
.m118-cots .cts{font-size:.8em}
.m118-cots .w-green{color:var(--green)}.m118-cots .w-gold{color:var(--gold)}.m118-cots .w-red{color:var(--red)}
.m118-cots .wait{color:var(--dim)}
.m118-cots .link{display:inline-flex;align-items:center;gap:.4rem;min-height:3rem;min-width:3rem;padding:.25rem .5rem;border:0;border-radius:var(--rCtl);background:none;color:var(--link);font-weight:600;font-size:calc(var(--fs-sub)*var(--t))}
.m118-cots .lbl3{font-size:calc(var(--fs-sub)*var(--t))}
.m118-cots .small{font-size:calc(var(--fs-foot)*var(--t));line-height:1.45;color:var(--dim)}
.m118-cots p,.m118-cots .small{text-wrap:pretty}
.m118-cots h1,.m118-cots h2{text-wrap:balance}
.m118-cots .blk{border-top:1px solid var(--rule);margin-top:1.5rem;padding-top:1.25rem}
.m118-cots .blk.first{border-top:0;margin-top:0;padding-top:.75rem}
.m118-cots .ohsub{margin-top:.15rem}
.m118-cots h1+.small{margin-top:var(--s1)}

/* Búsqueda */
.m118-cots .catbody>.search{margin-top:var(--s4)}
.m118-cots .search{position:relative;display:block}
.m118-cots .search svg{position:absolute;left:.8rem;top:50%;transform:translateY(-50%);color:var(--dim);pointer-events:none;z-index:1}
.m118-cots .search input{width:100%;min-height:3rem;padding:.6rem .75rem .6rem 2.6rem;border:1px solid var(--fieldEdge);border-radius:var(--rCtl);background:var(--field);box-shadow:inset 0 1px 2px rgba(60,45,25,.14);font-weight:400;font-size:calc(1rem*var(--t));color:var(--ink);-webkit-appearance:none;appearance:none}
.m118-cots[data-m="noche"] .search input{box-shadow:inset 0 1px 2px rgba(0,0,0,.28)}
.m118-cots .search input::placeholder{color:var(--dim);opacity:1}
.m118-cots .search input:focus{outline:2px solid var(--focus);outline-offset:-1px}

/* Filtros en tira */
.m118-cots .strip{display:flex;align-items:center;gap:.5rem;overflow-x:auto;margin:.75rem -1.25rem .25rem;padding:.1rem 1.25rem .35rem;scroll-padding:0 1.25rem;scrollbar-width:none}
.m118-cots .strip::-webkit-scrollbar{display:none}
.m118-cots .chipset{display:flex;gap:.5rem;flex:none}
.m118-cots .strip.filt{gap:var(--s5)}
.m118-cots .strip.filt .chipset{gap:var(--s5)}
.m118-cots .cotsf .chipset{display:flex;flex-wrap:nowrap;justify-content:space-between;gap:var(--s3,.75rem);width:100%}
.m118-cots .cotsf .chip{flex:none;min-width:2.75rem;justify-content:center}
.m118-cots .chip{min-height:3rem;padding:.4rem .9rem;border:1px solid var(--edge);border-radius:var(--rCtl);background:var(--field);font-size:calc(var(--fs-sub)*var(--t));color:var(--ink)}
.m118-cots .strip .chip{display:inline-flex;align-items:center;gap:.45rem;white-space:nowrap}
.m118-cots .strip.filt .chip:not(.x){border:0!important;background:none!important;box-shadow:none!important;padding-inline:0;color:var(--dim);font-weight:500}
.m118-cots .strip.filt .chip:not(.x):is([aria-pressed="true"],[aria-checked="true"]){color:var(--ink)}
.m118-cots .strip.filt .chip .w{position:relative;display:inline-block}
.m118-cots .strip.filt .chip:not(.x) .w::after{content:"";position:absolute;left:.05em;right:.05em;bottom:-.3em;height:2px;background:radial-gradient(circle at 1px 1px,currentColor .8px,transparent 1.1px) 0 0/5px 2px repeat-x;color:var(--dim);opacity:.55;pointer-events:none;transition:opacity var(--t-ui) var(--ease-out)}
.m118-cots .strip.filt .chip .w:has(>.trazo)::after{opacity:0}
.m118-cots .trazo{position:absolute;left:-.14em;bottom:-.46em;width:calc(100% + .28em);height:.5em;overflow:visible;color:var(--selMark);pointer-events:none}
.m118-cots .trazo path{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;vector-effect:non-scaling-stroke}
.m118-cots .cotsf .qi .cl{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.m118-cots .cotsf .qi .i{width:1.35rem;height:1.35rem;vertical-align:-.3rem}
.m118-cots .cotsf .cnt{margin-left:.35em;font:500 calc(var(--fs-foot)*var(--t)) var(--fBody);color:var(--dim);font-variant-numeric:tabular-nums}
.m118-cots .cotscap{margin:.1rem 0 0;color:var(--dim)}
.m118-cots .cotsg{margin-top:var(--s4)}
@media(min-width:851px){.m118-cots .cotsg{border-image:linear-gradient(90deg,transparent,var(--rule) 6%,var(--rule) 94%,transparent) 1}}
.m118-cots .cotsg .lbl3{margin:0 0 var(--s1)}
.m118-cots .cots-arch{margin-top:1.25rem;border-top:1px solid var(--rule)}
.m118-cots .cots-arch .arch-t{min-height:48px;padding:.5rem 0}
.m118-cots .cots-arch .arch-t .end svg{width:18px;height:18px;color:var(--soft)}
.m118-cots .cots-arch .qlist .row{opacity:.78}

/* Lista de cotizaciones: hojitas cuadriculadas arrancadas */
.m118-cots .catbody .qlist{display:grid;gap:1rem;padding-top:.35rem}
.m118-cots .qslot{display:contents}
.m118-cots .row{display:flex;align-items:center;gap:.85rem;width:100%;min-height:3.5rem;padding:.65rem 0;border:0;border-bottom:1px solid var(--rule);background:none;text-align:left;color:var(--ink);border-radius:0;flex-wrap:wrap;row-gap:.35rem}
.m118-cots .row>.grow{flex:1 1 calc(6rem*var(--t))}
.m118-cots .row>.arch+.grow{flex-basis:calc(5rem*var(--t))}
.m118-cots .row .who{display:block;font:var(--wName) calc(1.0625rem*var(--t))/1.3 var(--fName);font-size:calc(var(--fs-head)*var(--t))}
.m118-cots .row .end{margin-left:auto;text-align:right;display:grid;justify-items:end;gap:.1rem}
.m118-cots .row .end .money{font-size:calc(1rem*var(--t))}
.m118-cots .arch{width:4rem;height:5rem;flex:none;border-radius:2rem 2rem .25rem .25rem;background:var(--photo);border:1px solid var(--photoEdge);overflow:hidden;display:grid;place-items:end center}
.m118-cots .arch svg{width:100%;height:92%}
.m118-cots .small .cts{font-size:1em}
.m118-cots .catbody .qlist .qslot .row{position:relative;isolation:isolate;min-height:5.8rem;padding:1.15rem .9rem .75rem 1.6rem;border:0!important;background:none!important;rotate:-.35deg;filter:drop-shadow(0 5px 6px rgb(40 30 20 / .14)) drop-shadow(0 1px 1px rgb(40 30 20 / .12))}
.m118-cots .catbody .qlist .qslot:nth-child(2n) .row{rotate:.4deg}
.m118-cots .catbody .qlist .qslot .row::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:0 0 3px 3px;background:linear-gradient(90deg,transparent 0 1rem,var(--qhM) 1rem calc(1rem + 1.5px),transparent 0),linear-gradient(90deg,var(--qhL) 1px,transparent 1px) 0 .95rem/.9rem .9rem,linear-gradient(180deg,var(--qhL) 1px,transparent 1px) 0 .95rem/.9rem .9rem,var(--qhP);-webkit-mask:var(--qhR);mask:var(--qhR)}
.m118-cots .catbody .qlist .qslot:nth-child(3n+2) .row::before{-webkit-mask-position:-37px 0,0 13px;mask-position:-37px 0,0 13px}
.m118-cots .catbody .qlist .qslot:nth-child(3n) .row::before{-webkit-mask-position:-61px 0,0 13px;mask-position:-61px 0,0 13px}
.m118-cots[data-m="noche"] .catbody .qlist .qslot .row{filter:drop-shadow(0 6px 8px rgb(0 0 0 / .4))}
.m118-cots .catbody .qlist .qslot .row:hover{background:none!important}
.m118-cots .catbody .qlist .qslot .row .who{font-size:calc(var(--fs-head)*var(--t))}
.m118-cots .catbody .qlist .qslot .row .end{display:grid;justify-items:end;gap:.35rem}
.m118-cots .catbody .qlist .qslot .row .end .money{font-size:calc(1.2rem*var(--t))}
.m118-cots .q-sello{display:inline-block;padding:.1rem .4rem .06rem;border:2px solid currentColor;border-radius:6px;font-weight:700;font-size:.72rem;line-height:1.1;letter-spacing:.08em;text-transform:uppercase;rotate:-6deg;opacity:.9}
.m118-cots .q-espera{color:#3b70b3}.m118-cots .q-borrador{color:#6b6f75}.m118-cots .q-vencida{color:#a3402a}.m118-cots .q-apartada{color:#2f7445}.m118-cots .q-archivada{color:#7a6a55}
.m118-cots[data-m="noche"] .q-espera{color:#82abe3}.m118-cots[data-m="noche"] .q-borrador{color:#b4b9bf}.m118-cots[data-m="noche"] .q-vencida{color:#ff9b85}.m118-cots[data-m="noche"] .q-apartada{color:#82c79a}.m118-cots[data-m="noche"] .q-archivada{color:#cbbba3}

/* Foto instantánea y arquito */
.m118-cots .arch{position:relative;overflow:visible!important;box-sizing:border-box;padding:3px 3px 9px!important;border-radius:2px!important;background:#fffdf8!important;border:1px solid rgb(60 45 30 / .12)!important;box-shadow:0 1px 1px rgb(60 45 30 / .08),0 6px 10px -6px rgb(60 45 30 / .5)!important;rotate:-2deg;place-items:stretch!important}
.m118-cots .arch :is(img,svg){display:block;width:100%!important;height:100%!important;margin:0!important;object-fit:cover!important;object-position:center!important;border-radius:1px;background:radial-gradient(85% 60% at 50% 72%,var(--archHi),var(--photo))}
.m118-cots .arch::before{content:"";position:absolute;z-index:1;top:-4px;left:27%;width:46%;height:8px;rotate:-5deg;background:repeating-linear-gradient(-45deg,rgb(255 255 255 / .22) 0 4px,transparent 4px 8px),rgb(216 191 148 / .85);clip-path:polygon(0 0,5% 25%,0 50%,5% 75%,0 100%,100% 100%,95% 75%,100% 50%,95% 25%,100% 0);pointer-events:none}
.m118-cots .qslot:nth-child(even) .arch{rotate:1.6deg}
.m118-cots .qslot:nth-child(even) .arch::before{rotate:4deg;left:29%}
.m118-cots[data-m="noche"] :is(.arch,.ph){filter:brightness(.92)}
.m118-cots[data-m="noche"] .arch{background:#f4ecdf!important;border-color:rgb(0 0 0 / .2)!important;box-shadow:0 8px 14px -8px rgb(0 0 0 / .7)!important}
.m118-cots .archp{position:relative;overflow:visible!important;display:block;box-sizing:border-box;padding:6% 6% 20%!important;border-radius:3px!important;background:#fffdf8!important;border:1px solid rgb(60 45 30 / .10)!important;box-shadow:0 1px 1px rgb(60 45 30 / .08),0 10px 18px -12px rgb(60 45 30 / .45)!important;rotate:-1.2deg;aspect-ratio:4/5;margin-bottom:.45rem}
.m118-cots .archp img{display:block;width:100%;height:100%;object-fit:cover!important;object-position:center!important;border-radius:1px;box-shadow:inset 0 0 0 1px rgb(0 0 0 / .06);background:var(--photo)}
.m118-cots .archp svg{display:block;width:100%;height:100%!important;margin-top:0!important;object-fit:cover!important;object-position:center!important;border-radius:1px;background:radial-gradient(85% 60% at 50% 72%,var(--archHi),var(--photo))}
.m118-cots .archp::before{content:"";position:absolute;z-index:1;top:-7px;left:29%;width:42%;height:15px;rotate:-4deg;background:repeating-linear-gradient(-45deg,rgb(255 255 255 / .22) 0 5px,transparent 5px 10px),rgb(216 191 148 / .80);clip-path:polygon(0 0,4% 22%,0 44%,4% 66%,0 88%,2% 100%,98% 100%,100% 82%,96% 60%,100% 38%,96% 18%,100% 0);pointer-events:none}
.m118-cots[data-m="noche"] .archp{background:#f4ecdf!important;border-color:rgb(0 0 0 / .2)!important;box-shadow:0 12px 22px -12px rgb(0 0 0 / .7)!important}
.m118-cots[data-m="noche"] .archp :is(img,svg){background:radial-gradient(85% 60% at 50% 72%,#fbf5ea,#efe5d8)!important}

/* Vacío y estados de producción */
.m118-cots .empty{display:grid;justify-items:start;gap:.25rem;padding:1rem 0}
.m118-cots .empty p{color:var(--dim)}
.m118-cots .empty:has(.vacio){justify-items:center;text-align:center;padding:2rem 0 1.5rem}
.m118-cots .empty:has(.vacio)>p{max-width:22rem}
.m118-cots .vacio{display:block;width:min(13rem,72vw);height:auto;aspect-ratio:200/160;margin:0 0 .75rem;color:var(--dim);overflow:visible}
.m118-cots .vacio .vl{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 2;stroke-dashoffset:0;opacity:.8}
.m118-cots .vacio .vf{stroke:none;opacity:.7}
.m118-cots .vacio .vf.r{fill:#e07f98}.m118-cots .vacio .vf.g{fill:#6f9d72}.m118-cots .vacio .vf.k{fill:#d6a35f}.m118-cots .vacio .vf.o{fill:#f0a23a}.m118-cots .vacio .vf.b{fill:#7fa3c9}.m118-cots .vacio .vf.c{fill:#a9c7dd}

/* Acciones ocultas para gestos (mismos controles/testIDs de producción, sin ruido visual v1.18) */
.m118-cots .m118-sr-action{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important;border:0!important;background:none!important}
.m118-cots .m118-action-row{display:flex;flex-wrap:wrap;gap:12px;margin-top:12px}
.m118-cots .m118-action-btn{min-height:48px;min-width:48px;padding:.5rem 1rem;border:1px solid var(--rule2);border-radius:var(--rCtl);background:none;color:var(--ink);font-weight:600;font-size:calc(var(--fs-sub)*var(--t))}
.m118-cots .m118-action-btn.gold{border-color:var(--gold);color:var(--gold)}
.m118-cots .m118-notice{margin-top:12px;display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:10px 16px;border-radius:12px;background:#173653;color:#fff}
.m118-cots .m118-notice p{color:#fff;font-size:calc(var(--fs-foot)*var(--t));line-height:1.45}
.m118-cots .m118-notice button{min-height:48px;min-width:48px;border:0;background:none;color:#ffdf9e;font-weight:600;font-size:calc(var(--fs-foot)*var(--t))}
.m118-cots .m118-action-error{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:12px;color:var(--ink)}

/* Hojas de confirmación / error (fuera del canon basal) */
.m118-cots .m118-modal-overlay{position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:20px;background:rgba(19,46,82,.5)}
.m118-cots .m118-modal-sheet{width:100%;max-width:440px;display:grid;gap:14px;padding:20px;border:1px solid var(--rule);border-radius:var(--rSheet);background:var(--raised);color:var(--ink)}
.m118-cots .m118-modal-sheet h2{font:400 24px/1.2 var(--fTitle)}
.m118-cots .m118-modal-sheet .strong{color:var(--ink);font-size:calc(var(--fs-sub)*var(--t))}
.m118-cots .m118-modal-sheet p{font-size:calc(var(--fs-foot)*var(--t));line-height:1.45;color:var(--dim)}
.m118-cots .m118-modal-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end}
.m118-cots .m118-modal-btn{min-height:48px;padding:.55rem 1rem;border:1px solid var(--ink);border-radius:var(--rCtl);background:none;color:var(--ink);font-weight:600;font-size:calc(var(--fs-sub)*var(--t))}
.m118-cots .m118-modal-btn.primary{border-color:transparent;background:var(--fill);color:var(--fillInk)}

@media (min-width:1024px){
  .m118-cots .catbody .qlist{grid-template-columns:repeat(auto-fill,minmax(21rem,1fr));gap:1.2rem 1rem}
  .m118-cots .strip.filt{flex-wrap:wrap;overflow:visible;margin:.75rem 0 .25rem;padding:0}
  .m118-cots .strip.filt .chipset{flex-wrap:wrap}
  .m118-cots .cotsf .qi .cl{position:static;width:auto;height:auto;overflow:visible;clip-path:none;margin-left:.4em}
  .m118-cots .cotsf .chipset{justify-content:flex-start;gap:var(--s5,1.5rem)}
  .m118-cots .cotscap{display:none}
}
@media (prefers-reduced-motion:reduce){
  .m118-cots .catbody .qlist .qslot .row{rotate:0deg}
}
@media (forced-colors:active){
  .m118-cots .catbody .qlist .qslot .row::before{background:Canvas;-webkit-mask:none;mask:none;border:1px solid CanvasText}
  .m118-cots .arch{border:1px solid CanvasText!important}
  .m118-cots .arch::before,.m118-cots .archp::before{content:none}
}
`;
