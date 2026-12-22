// Estilos acotados de la Agenda de pared F7 v1.18 (#656) y de su variante de telÃ©fono (#651).
// Consume los atributos raÃ­z data-agenda-style / data-agenda-phone-style / data-postit-change / data-postit-mechanism
// y los tokens DÃ­a/Noche de #643; no crea un segundo almacÃ©n de preferencias.
export const wallStyle118: string = `
.orders118 .agPared118{display:grid;gap:12px;min-width:0;--pw-line:color-mix(in srgb,var(--k-ag-rule,#8a5d39) 42%,transparent);--pp0:var(--k-state-ap);--pp1:var(--k-state-arm);--pp2:var(--k-state-listo);--pp3:var(--k-state-cam);--pp4:var(--k-state-ent);--pp5:var(--k-state-cx);--gi0:var(--k-state-ap-ink);--gi1:var(--k-state-arm-ink);--gi2:var(--k-state-listo-ink);--gi3:var(--k-state-cam-ink);--gi4:var(--k-state-ent-ink);--gi5:var(--k-state-cx-ink)}
.orders118 .pw118-topwrap{position:relative;display:grid;gap:10px;min-width:0}
.orders118 .pw118-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 14px;min-width:0}
.orders118 .pw118-title h1{margin:0;font-family:var(--k-serif);font-size:var(--fs-title);font-weight:400}
.orders118 .pw118-tools{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;min-width:0}
.orders118 .pw118-btn,.orders118 .pw118-date{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:48px;min-width:48px;padding:8px 12px;border:1px solid var(--k-rule2);border-radius:var(--k-rCtl);background:var(--k-raised);color:var(--k-ink);font-weight:600;line-height:1.2;text-align:center;cursor:pointer;transition:background 140ms ease,border-color 140ms ease,translate 140ms ease}
.orders118 .pw118-btn:hover:not(:disabled),.orders118 .pw118-date:hover{background:var(--k-selBg)}
.orders118 .pw118-btn:disabled{opacity:.55;cursor:default}
.orders118 .pw118-btn[aria-pressed="true"],.orders118 .pw118-btn[aria-expanded="true"]{border-color:var(--k-sel);background:var(--k-selBg);box-shadow:inset 0 0 0 1px var(--k-sel)}
.orders118 .pw118-date{position:relative;overflow:hidden}
.orders118 .pw118-date input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;border:0;padding:0}
.orders118 .pw118-date:focus-within{outline:2px solid var(--k-link)!important;outline-offset:3px}
.orders118 .pw118-search{display:flex;align-items:center;gap:8px;min-height:48px;padding:0 10px;border:1px solid var(--k-edge);border-radius:var(--k-rCtl);background:var(--k-field);min-width:min(320px,100%);flex:1 1 240px;max-width:460px}
.orders118 .pw118-search input{flex:1;min-width:0;min-height:48px;border:0;background:transparent;color:var(--k-ink);font:inherit;font-size:16px}
.orders118 .pw118-search button{min-width:48px;min-height:48px;border:0;background:none;color:var(--k-link);font-weight:600}
.orders118 .pw118-filter{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;padding:8px 10px;border:1px solid var(--k-rule);border-radius:var(--k-rCtl);background:var(--k-raised);min-width:0;max-width:100%}
.orders118 .pw118-filter label{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:var(--fs-foot);font-weight:600;color:var(--k-dim);min-width:0;max-width:100%}
.orders118 .pw118-filter select{min-height:48px;max-width:100%;padding:8px 10px;border:1px solid var(--k-edge);border-radius:var(--k-rCtl);background:var(--k-field);color:var(--k-ink);font:inherit;font-size:16px}
.orders118 .pw118-legend{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;font-size:var(--fs-foot);color:var(--k-dim)}
.orders118 .pw118-legend-item{display:inline-flex;align-items:center;gap:5px}
.orders118 .pw118-legend-item i{display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid var(--k-rule2);background:var(--state-bg)}
.orders118 .pw118-legend-item.st0{--state-bg:var(--k-state-ap)}.orders118 .pw118-legend-item.st1{--state-bg:var(--k-state-arm)}.orders118 .pw118-legend-item.st2{--state-bg:var(--k-state-listo)}.orders118 .pw118-legend-item.st3{--state-bg:var(--k-state-cam)}.orders118 .pw118-legend-item.st4{--state-bg:var(--k-state-ent)}.orders118 .pw118-legend-item.st5{--state-bg:var(--k-state-cx)}
.orders118 .pw118-help{position:absolute;z-index:40;right:0;top:calc(100% + 4px);width:min(420px,100%);display:grid;gap:10px;padding:14px 16px;border:1px solid var(--k-rule2);border-radius:var(--k-rCard);background:var(--k-paper);color:var(--k-ink);box-shadow:0 16px 34px -18px rgb(30 20 10 / .65)}
.orders118 .pw118-help p{font-size:var(--fs-foot)}
.orders118 .pw118-help .link{justify-self:start;min-height:48px;padding:0 4px;border:0;background:none;color:var(--k-link);font-weight:600;text-decoration:underline;text-underline-offset:3px}
.orders118 .pw118-menu-panel{display:grid;gap:10px;padding:12px 14px;border:1px solid var(--k-rule);border-radius:var(--k-rCard);background:var(--k-raised);min-width:0}
.orders118 .pw118-menu-panel h2{font-size:var(--fs-t3)}
.orders118 .pw118-menu-panel .b118-choices{align-items:center}
.orders118 .pw118-notice{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px;padding:10px 12px;border:1px solid var(--k-rule2);border-radius:var(--k-rCtl);background:var(--k-raised);color:var(--k-ink);font-size:var(--fs-foot)}
.orders118 .pw118-notice.is-error{border-color:var(--k-red);color:var(--k-red)}
.orders118 .pw118-notice .pw118-undo{min-height:48px;padding:0 10px;border:1px solid var(--k-rule2);border-radius:var(--k-rCtl);background:var(--k-field);color:var(--k-link);font-weight:700}
.orders118 .pw118-board-wrap{position:relative;min-width:0}
.orders118 .pw118-board{position:relative;display:grid;grid-template-columns:repeat(var(--n,7),minmax(230px,1fr));gap:10px;min-height:330px;padding:14px;border-radius:var(--k-rCard);border:1px solid var(--k-rule2);background:var(--k-ag-bg,#c29466);color:var(--k-ag-ink,#2e2a22);overflow-x:auto;overscroll-behavior-x:contain;touch-action:pan-y;cursor:grab;box-shadow:inset 0 1px 0 rgb(255 255 255 / .22),0 14px 30px -24px rgb(40 25 10 / .7)}
.orders118 .pw118-board.pw118-agarra{cursor:grabbing;-webkit-user-select:none;user-select:none}
.orders118 .pw118-board.pw118-empty{display:flex;align-items:center;justify-content:center}
.orders118 .pw118-empty-note{display:grid;justify-items:center;gap:8px;padding:22px 26px;border-radius:8px;text-align:center;background:color-mix(in srgb,var(--k-ag-bg,#c29466) 86%,#000);color:var(--k-ag-ink,#2e2a22);box-shadow:0 8px 18px -12px rgb(0 0 0 / .5)}
.orders118 .pw118-empty-note .pw118-gis{font:italic 600 var(--fs-sect)/1.2 var(--k-serif);letter-spacing:.01em}
.orders118 .pw118-col{position:relative;display:flex;flex-direction:column;gap:8px;min-width:0;min-height:260px;padding:8px;border-radius:8px;background:color-mix(in srgb,var(--k-ag-bg,#c29466) 78%,transparent);border:1px solid color-mix(in srgb,var(--k-ag-rule,#8a5d39) 35%,transparent);transition:outline-color 120ms ease,background 120ms ease}
.orders118 .pw118-col.is-today{border-color:color-mix(in srgb,var(--k-ag-rule,#8a5d39) 78%,var(--k-ag-ink,#2e2a22))}
.orders118 .pw118-col.is-late{background:color-mix(in srgb,var(--k-state-cx) 18%,transparent);border-style:dashed}
.orders118 .pw118-col.is-over{outline:3px solid var(--k-sel);outline-offset:2px;background:color-mix(in srgb,var(--k-selBg) 72%,transparent)}
.orders118 .pw118-col.is-no{outline:3px solid var(--k-red);outline-offset:2px}
.orders118 .pw118-colhead{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 8px;padding:4px 4px 8px;border-bottom:1px dashed color-mix(in srgb,var(--k-ag-rule,#8a5d39) 55%,transparent)}
.orders118 .pw118-colhead h2{margin:0;font-family:var(--k-serif);font-size:var(--fs-t3);font-weight:400;color:var(--k-ag-ink,#2e2a22)}
.orders118 .pw118-colhead small{font-size:var(--fs-cap);color:color-mix(in srgb,var(--k-ag-ink,#2e2a22) 72%,transparent)}
.orders118 .pw118-count{display:inline-flex;align-items:center;justify-content:center;min-width:24px;min-height:24px;padding:0 6px;border-radius:12px;background:color-mix(in srgb,var(--k-ag-ink,#2e2a22) 14%,transparent);color:inherit;font-size:var(--fs-cap);font-weight:700}
.orders118 .pw118-col-reason{margin:0;padding:6px 8px;border-radius:6px;background:var(--k-state-cx);color:var(--k-state-cx-ink);font-size:var(--fs-cap);font-weight:600;line-height:1.35}
.orders118 .pw118-colist{display:flex;flex-direction:column;gap:10px;min-width:0;flex:1}
.orders118 .pw118-libre{margin:8px 2px;padding:14px 6px;border:1px dashed color-mix(in srgb,var(--k-ag-rule,#8a5d39) 50%,transparent);border-radius:6px;text-align:center;font-size:var(--fs-foot);color:color-mix(in srgb,var(--k-ag-ink,#2e2a22) 66%,transparent)}
.orders118 .pw118-colfoot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 8px;margin-top:2px;padding:6px 4px 2px;border-top:1px dashed color-mix(in srgb,var(--k-ag-rule,#8a5d39) 45%,transparent);font-size:var(--fs-cap);color:var(--k-ag-ink,#2e2a22)}
.orders118 .pw118-ducks{display:inline-flex;flex-wrap:wrap;gap:3px;align-items:center}
.orders118 .pw118-ducks i{width:9px;height:9px;border-radius:2px;background:var(--pp)}
.orders118 .pw118-dues{display:inline-flex;flex-wrap:wrap;align-items:baseline;gap:4px;margin-left:auto;font-weight:600}
.orders118 .pw118-dues b{font-family:var(--k-serif);font-weight:400;font-size:var(--fs-foot);font-variant-numeric:tabular-nums}
.orders118 .pw118-card{position:relative;z-index:0;isolation:isolate;display:grid;min-width:0;border-radius:4px;background:var(--state-bg,var(--k-state-ap));color:var(--state-ink,var(--k-state-ap-ink));box-shadow:0 1px 0 rgb(0 0 0 / .12),0 7px 13px -10px rgb(50 35 15 / .6);rotate:var(--rot,0deg);transition:rotate 160ms ease,box-shadow 160ms ease,opacity 160ms ease,translate 160ms ease;cursor:grab;touch-action:pan-y}
.orders118 .pw118-card.st0{--state-bg:var(--k-state-ap);--state-ink:var(--k-state-ap-ink);--pp:var(--k-state-ap);--gi:var(--k-state-ap-ink)}
.orders118 .pw118-card.st1{--state-bg:var(--k-state-arm);--state-ink:var(--k-state-arm-ink);--pp:var(--k-state-arm);--gi:var(--k-state-arm-ink)}
.orders118 .pw118-card.st2{--state-bg:var(--k-state-listo);--state-ink:var(--k-state-listo-ink);--pp:var(--k-state-listo);--gi:var(--k-state-listo-ink)}
.orders118 .pw118-card.st3{--state-bg:var(--k-state-cam);--state-ink:var(--k-state-cam-ink);--pp:var(--k-state-cam);--gi:var(--k-state-cam-ink)}
.orders118 .pw118-card.st4{--state-bg:var(--k-state-ent);--state-ink:var(--k-state-ent-ink);--pp:var(--k-state-ent);--gi:var(--k-state-ent-ink)}
.orders118 .pw118-card.st5{--state-bg:var(--k-state-cx);--state-ink:var(--k-state-cx-ink);--pp:var(--k-state-cx);--gi:var(--k-state-cx-ink)}
.orders118 .pw118-card.is-done{box-shadow:0 1px 0 rgb(0 0 0 / .1),0 5px 10px -9px rgb(50 35 15 / .45);filter:saturate(.86)}
.orders118 .pw118-card.pw118-hueco{opacity:.24}
.orders118 .pw118-card.has-menu{z-index:60}
.orders118 .pw118-card.is-pending{outline:2px dashed var(--k-link);outline-offset:2px}
.orders118 .pw118-card-open{display:grid;gap:5px;width:100%;min-width:0;min-height:48px;padding:12px 56px 12px 12px;border:0;border-radius:4px;background:transparent;color:inherit;text-align:left;cursor:inherit;font:inherit}
.orders118 .pw118-card-who{font-family:var(--k-serif);font-size:var(--fs-t3);line-height:1.15;overflow-wrap:anywhere}
.orders118 .pw118-card-ramo,.orders118 .pw118-card-when,.orders118 .pw118-card-meta{font-size:var(--fs-foot);line-height:1.35;opacity:.9;overflow-wrap:anywhere}
.orders118 .pw118-card-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 8px;min-width:0}
.orders118 .pw118-card-hr{font-family:var(--k-serif);font-size:var(--fs-head);font-variant-numeric:tabular-nums}
.orders118 .pw118-card-state{display:inline-flex;align-items:center;gap:4px;font-size:var(--fs-foot);font-weight:700}
.orders118 .pw118-card-state svg{width:15px;height:15px;flex:none}
.orders118 .pw118-card-pie{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:5px 8px;min-width:0;margin-top:2px}
.orders118 .pw118-steps{display:inline-flex;gap:3px;align-items:center}
.orders118 .pw118-steps i{display:inline-block;width:11px;height:11px;border-radius:2px;border:1.4px solid currentColor;opacity:.55}
.orders118 .pw118-steps i.on{background:currentColor;opacity:.95}
.orders118 .pw118-steps i.gain{box-shadow:0 0 0 2px color-mix(in srgb,currentColor 32%,transparent)}
.orders118 .pw118-steps i.lose{opacity:.28}
.orders118 .pw118-money{font-size:var(--fs-foot);font-weight:700;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.orders118 .pw118-money.is-paid{color:var(--k-green)}
.orders118 .pw118-card-arch{display:none}
.orders118 .pw118-card-menu-btn{position:absolute;z-index:3;top:4px;right:4px;display:grid;place-items:center;width:48px;height:48px;border:0;border-radius:50%;background:color-mix(in srgb,var(--state-bg) 70%,#fff 30%);color:var(--state-ink);font-size:1.25rem;line-height:1;cursor:pointer}
html.night .orders118 .pw118-card-menu-btn{background:color-mix(in srgb,var(--state-bg) 78%,#000)}
.orders118 .pw118-card-menu-btn:disabled{opacity:.5;cursor:default}
.orders118 .pw118-cardmenu{position:absolute;z-index:30;top:52px;right:4px;display:grid;gap:2px;width:min(230px,calc(100vw - 28px));padding:6px;border:1px solid var(--k-rule2);border-radius:var(--k-rCtl);background:var(--k-paper);color:var(--k-ink);box-shadow:0 18px 30px -18px rgb(20 15 10 / .7)}
.orders118 .pw118-cardmenu button{display:flex;align-items:center;width:100%;min-height:48px;padding:8px 10px;border:0;border-radius:6px;background:none;color:var(--k-ink);font:inherit;font-size:var(--fs-foot);font-weight:600;text-align:left;cursor:pointer}
.orders118 .pw118-cardmenu button:hover:not(:disabled),.orders118 .pw118-cardmenu button:focus-visible{background:var(--k-selBg)}
.orders118 .pw118-cardmenu button:disabled{opacity:.5;cursor:default}
.orders118 .pw118-cardmenu button.pw118-danger{color:var(--k-red)}
.orders118 .pw118-cardmenu small{padding:4px 10px 6px;font-size:var(--fs-cap);line-height:1.4;color:var(--k-dim)}
.orders118 .pw118-tack{display:none}
/* Los seis estilos, solo con atributos raÃ­z de #651 */
html[data-agenda-style="corcho"] .orders118 .pw118-board{background:radial-gradient(circle at 20% 30%,rgb(90 60 30 / .16) 0 1px,transparent 1.4px) 0 0/19px 23px,radial-gradient(circle at 70% 70%,rgb(255 245 225 / .28) 0 1px,transparent 1.4px) 7px 5px/27px 31px,linear-gradient(172deg,#d2ab7c,#bd905e)}
html[data-agenda-style="corcho"] .orders118 .pw118-card::before{content:"";position:absolute;z-index:2;top:-5px;left:50%;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff 0 12%,var(--pp) 18% 58%,#000 100%);box-shadow:0 2px 4px rgb(0 0 0 / .35);pointer-events:none}
html[data-agenda-style="pizarra"] .orders118 .pw118-board{background-color:#27352e;background-image:radial-gradient(ellipse at 18% 28%,rgb(255 255 255 / .08),transparent 42%),radial-gradient(ellipse at 78% 72%,rgb(255 255 255 / .06),transparent 46%),linear-gradient(180deg,#27352e,#1f2b25);color:#f2efe6;box-shadow:0 0 0 8px #a98258,0 0 0 9px rgb(0 0 0 / .25),inset 0 2px 12px rgb(0 0 0 / .45)}
html[data-agenda-style="pizarra"] .orders118 .pw118-col{background:rgb(255 255 255 / .035);border-color:rgb(242 239 230 / .16)}
html[data-agenda-style="pizarra"] .orders118 .pw118-colhead{border-bottom-color:rgb(242 239 230 / .25)}
html[data-agenda-style="pizarra"] .orders118 .pw118-colhead h2,html[data-agenda-style="pizarra"] .orders118 .pw118-colhead small,html[data-agenda-style="pizarra"] .orders118 .pw118-colfoot{color:#f2efe6}
html[data-agenda-style="pizarra"] .orders118 .pw118-card{background:#35463e;color:#f4f1e8;border:1px solid rgb(242 239 230 / .25);box-shadow:inset 0 0 18px rgb(0 0 0 / .2),0 5px 10px -8px rgb(0 0 0 / .5);--state-ink:#f4f1e8}
html[data-agenda-style="pizarra"] .orders118 .pw118-card-menu-btn{background:var(--pp);color:var(--k-state-ap-ink)}
html[data-agenda-style="pizarra"] .orders118 .pw118-card::before{content:"";position:absolute;z-index:2;top:-4px;left:50%;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:var(--pp);box-shadow:0 2px 4px rgb(0 0 0 / .4);pointer-events:none}
html[data-agenda-style="pizarra"] .orders118 .pw118-gis-raya{display:block;height:2px;margin:4px 0 2px;border-radius:2px;background:repeating-linear-gradient(90deg,rgb(244 241 232 / .8) 0 12px,transparent 12px 17px);opacity:.8}
html[data-agenda-style="kraft"] .orders118 .pw118-board{background:linear-gradient(172deg,#d0ae7e,#bd9763);border-color:#b08a58}
html[data-agenda-style="kraft"] .orders118 .pw118-card{background:var(--state-bg);border-radius:2px;box-shadow:0 1px 0 rgb(0 0 0 / .12),0 6px 12px -9px rgb(50 35 15 / .55)}
html[data-agenda-style="kraft"] .orders118 .pw118-card::before{content:"";position:absolute;z-index:2;top:-7px;left:50%;width:52px;height:16px;margin-left:-26px;background:repeating-linear-gradient(135deg,rgb(255 255 255 / .45) 0 5px,rgb(255 255 255 / .25) 5px 10px);rotate:-3deg;box-shadow:0 1px 2px rgb(0 0 0 / .16);pointer-events:none}
html[data-agenda-style="libreta"] .orders118 .pw118-board{background:linear-gradient(90deg,transparent 0 14px,rgb(231 169 160 / .65) 14px 15.5px,transparent 15.5px),repeating-linear-gradient(180deg,transparent 0 27px,rgb(70 110 160 / .12) 27px 28px),var(--k-ag-bg,#fbf7ee);color:var(--k-ag-ink,#183551)}
html[data-agenda-style="libreta"] .orders118 .pw118-col{background:transparent;border-color:transparent}
html[data-agenda-style="libreta"] .orders118 .pw118-card{background:var(--state-bg);border:1px solid rgb(24 53 81 / .12);border-radius:3px;box-shadow:0 1px 0 rgb(0 0 0 / .06),0 5px 10px -9px rgb(24 53 81 / .35);rotate:calc(var(--rot,0deg) * .35)}
html[data-agenda-style="casillas"] .orders118 .pw118-board{background-image:linear-gradient(rgb(185 198 212 / .7) 1px,transparent 1px),linear-gradient(90deg,rgb(185 198 212 / .7) 1px,transparent 1px);background-size:22px 22px;background-color:var(--k-ag-bg,#f1ebdf);color:var(--k-ag-ink,#183551)}
html[data-agenda-style="casillas"] .orders118 .pw118-col{background:rgb(255 253 248 / .62);border-color:rgb(59 112 179 / .25)}
html[data-agenda-style="casillas"] .orders118 .pw118-card{background:var(--state-bg);border:2px solid color-mix(in srgb,var(--state-ink) 28%,transparent);border-radius:3px;box-shadow:0 1px 0 rgb(0 0 0 / .06),0 5px 10px -9px rgb(24 53 81 / .4);rotate:0deg!important}
html[data-agenda-style="foto"] .orders118 .pw118-board{background:var(--k-ag-bg,#f1ebdf);color:var(--k-ag-ink,#183551)}
html[data-agenda-style="foto"] .orders118 .pw118-col{background:rgb(255 253 248 / .58);border-color:rgb(128 81 16 / .2)}
html[data-agenda-style="foto"] .orders118 .pw118-card{background:var(--k-ag-paper,#fffdf8);color:var(--k-ag-ink,#183551);border:1px solid rgb(128 81 16 / .2);border-radius:4px;rotate:0deg!important;padding-top:0}
html[data-agenda-style="foto"] .orders118 .pw118-card-open{padding-top:8px}
html[data-agenda-style="foto"] .orders118 .pw118-card-arch{display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:4/3;margin-bottom:4px;border:4px solid #fffdf8;border-bottom-width:12px;border-radius:26px 26px 4px 4px;background:color-mix(in srgb,var(--pp) 22%,#fff);overflow:hidden;box-shadow:0 4px 9px -7px rgb(0 0 0 / .45)}
html[data-agenda-style="foto"] .orders118 .pw118-card-arch img{width:100%;height:100%;object-fit:cover}
html[data-agenda-style="foto"] .orders118 .pw118-card-arch svg{width:38%;height:38%;color:color-mix(in srgb,var(--state-ink) 65%,transparent)}
/* Cambio de post-it: Se arranca, Se colorea, Otro encima; en Pizarra se borra y reescribe con gis */
.orders118 .pw118-pila{position:absolute;inset:0;z-index:-1;pointer-events:none;display:none}
.orders118 .pw118-pila i{position:absolute;inset:0;border-radius:inherit;border:1px solid rgb(0 0 0 / .12);box-shadow:0 1px 0 rgb(0 0 0 / .08)}
html[data-postit-mechanism="encima"] .orders118 .pw118-card.pw118-chg .pw118-pila,html[data-postit-mechanism="encima"] .orders118 .pw118-card.pila .pw118-pila{display:block}
.orders118 .pw118-card.pw118-chg::after{content:"";position:absolute;inset:-2px;z-index:-1;border-radius:6px;background:var(--pp);opacity:0;pointer-events:none}
html[data-postit-mechanism="arranca"] .orders118 .pw118-card.pw118-chg::after{inset:auto;right:12px;left:12px;top:-6px;height:12px;border-radius:3px;background:repeating-linear-gradient(135deg,rgb(255 255 255 / .7) 0 4px,rgb(255 255 255 / .35) 4px 8px);z-index:2}
html[data-postit-mechanism="colorea"] .orders118 .pw118-card.pw118-chg::after{inset:0;opacity:1;background:repeating-linear-gradient(118deg,transparent 0 7px,color-mix(in srgb,var(--pp) 82%,var(--gi) 18%) 7px 13px,transparent 13px 20px);mix-blend-mode:multiply;border-radius:4px}
html[data-agenda-style="pizarra"] .orders118 .pw118-card.pw118-chg{box-shadow:inset 0 0 0 1px rgb(244 241 232 / .5),0 5px 10px -8px rgb(0 0 0 / .5)}
html[data-agenda-style="pizarra"] .orders118 .pw118-card.pw118-chg::after{content:"";position:absolute;inset:4px;z-index:-1;border-radius:3px;background:linear-gradient(100deg,transparent 0 12%,rgb(244 241 232 / .24) 18% 34%,transparent 42% 100%);opacity:1;pointer-events:none}
@keyframes pw118-peel{0%{translate:0 0;rotate:var(--rot,0deg)}38%{translate:5px -8px;rotate:calc(var(--rot,0deg) + 3deg)}100%{translate:0 0;rotate:var(--rot,0deg)}}
@keyframes pw118-color{0%{opacity:0;scale:.96}55%{opacity:1;scale:1.015}100%{opacity:1;scale:1}}
@keyframes pw118-stack{0%{translate:0 -4px;opacity:.88}100%{translate:0 0;opacity:1}}
@keyframes pw118-gis{0%{clip-path:inset(0 100% 0 0);opacity:.45}100%{clip-path:inset(0 0 0 0);opacity:1}}
@keyframes pw118-nace{0%{opacity:0;translate:0 8px}100%{opacity:1;translate:0 0}}
@media (prefers-reduced-motion:no-preference){
 html[data-postit-mechanism="arranca"] .orders118 .pw118-card.pw118-chg{animation:pw118-peel 360ms cubic-bezier(.23,1,.32,1) both}
 html[data-postit-mechanism="colorea"] .orders118 .pw118-card.pw118-chg{animation:pw118-color 420ms cubic-bezier(.23,1,.32,1) both}
 html[data-postit-mechanism="encima"] .orders118 .pw118-card.pw118-chg{animation:pw118-stack 360ms cubic-bezier(.23,1,.32,1) both}
 html[data-agenda-style="pizarra"] .orders118 .pw118-card.pw118-chg{animation:pw118-gis 520ms cubic-bezier(.23,1,.32,1) both}
 .orders118 .pw118-edge.is-on::after{animation:pw118-edge 700ms linear forwards}
}
.orders118 .pw118-colist .pw118-card.pw118-enter{animation:pw118-nace 260ms cubic-bezier(.23,1,.32,1) both}
/* Arrastre: fantasma, destinos, borde y ayuda */
.orders118 .pw118-ghost{position:fixed;z-index:95;margin:0;width:230px;max-width:calc(100vw - 24px);pointer-events:none;opacity:.92;rotate:2deg;box-shadow:0 22px 34px -18px rgb(20 15 10 / .75),0 2px 6px rgb(20 15 10 / .25);cursor:grabbing}
.orders118 .pw118-ghost .pw118-card-menu-btn{display:none}
.orders118 .pw118-drops{position:fixed;z-index:90;left:50%;bottom:18px;translate:-50% 0;display:flex;flex-wrap:wrap;justify-content:center;gap:10px;width:min(560px,calc(100vw - 24px));pointer-events:none}
.orders118 .pw118-drop{pointer-events:auto;display:flex;align-items:center;gap:10px;min-height:64px;padding:10px 16px;border:2px dashed color-mix(in srgb,var(--k-rule2) 80%,transparent);border-radius:14px;background:var(--k-paper);color:var(--k-ink);font-weight:700;box-shadow:0 14px 28px -14px rgb(20 15 10 / .7);touch-action:none}
.orders118 .pw118-drop svg{width:38px;height:38px;flex:none}
.orders118 .pw118-drop.is-sobre{border-style:solid;border-color:var(--k-red);background:var(--k-state-cx);color:var(--k-state-cx-ink);scale:1.03}
.orders118 .pw118-edge{position:fixed;z-index:88;top:50%;translate:0 -50%;display:flex;align-items:center;gap:10px;max-width:min(280px,calc(100vw - 24px));padding:12px 16px;border-radius:10px;background:#27352e;color:#f2efe6;box-shadow:0 0 0 4px #a98258,0 14px 26px -12px rgb(0 0 0 / .65);font-weight:700;opacity:0;pointer-events:none;transition:opacity 140ms ease}
.orders118 .pw118-edge.is-on{opacity:1}
.orders118 .pw118-edge.is-right{right:12px}
.orders118 .pw118-edge.is-left{left:12px}
.orders118 .pw118-edge small{display:block;font-weight:500;font-size:var(--fs-cap);color:#cdd6cf}
.orders118 .pw118-edge::after{content:"";position:absolute;left:12px;right:12px;bottom:5px;height:3px;border-radius:2px;background:#f2efe6;transform-origin:left;scale:0 1}
.orders118 .pw118-edge.is-on::after{scale:1 1}
@keyframes pw118-edge{from{scale:0 1}to{scale:1 1}}
.orders118 dialog.pw118-sheet{width:min(520px,calc(100vw - 24px));max-height:calc(100dvh - 32px);margin:auto;overflow:auto;padding:18px;border:1px solid var(--k-rule2);border-radius:var(--k-rSheet,14px);background:var(--k-paper);color:var(--k-ink);box-shadow:0 24px 44px -20px rgb(0 0 0 / .6)}
.orders118 dialog.pw118-sheet[open]{display:grid;gap:12px;position:fixed;inset:0;z-index:60}
.orders118 dialog.pw118-sheet::backdrop{background:var(--k-scrim,rgb(20 20 20 / .4))}
.orders118 .pw118-sheet h2{font-size:var(--fs-head)}
.orders118 .pw118-sheet-days{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}
.orders118 .pw118-sheet-day{display:grid;gap:2px;min-height:52px;padding:8px 10px;border:1px solid var(--k-rule2);border-radius:var(--k-rCtl);background:var(--k-raised);color:var(--k-ink);font:inherit;text-align:left;cursor:pointer}
.orders118 .pw118-sheet-day b{font-weight:700}
.orders118 .pw118-sheet-day small{font-size:var(--fs-cap);color:var(--k-dim)}
.orders118 .pw118-sheet-day:disabled{opacity:.5;cursor:not-allowed}
.orders118 .pw118-sheet-actions{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}
.orders118 .pw118-live{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
/* TelÃ©fono (<851): la lista #648 conserva su estructura y toma el estilo derivado de #651 */
@media (max-width:850px){
 html[data-agenda-phone-style="pizarra"] .orders118 .ag118 .ag118-cork{background:linear-gradient(180deg,#27352e,#1f2b25);border-color:#a98258}
 html[data-agenda-phone-style="pizarra"] .orders118 .ag118 .ag118-row{background:#35463e;color:#f4f1e8;border-color:rgb(242 239 230 / .25)}
 html[data-agenda-phone-style="pizarra"] .orders118 .ag118 .ag118-row .ag118-who,html[data-agenda-phone-style="pizarra"] .orders118 .ag118 .ag118-row .ag118-money{color:#f4f1e8}
 html[data-agenda-phone-style="pizarra"] .orders118 .ag118 .ag118-daytitle{color:#f2efe6}
 html[data-agenda-phone-style="kraft"] .orders118 .ag118 .ag118-cork{background:linear-gradient(172deg,#d0ae7e,#bd9763);border-color:#b08a58}
 html[data-agenda-phone-style="kraft"] .orders118 .ag118 .ag118-daytitle{color:#3a2814}
 html[data-agenda-phone-style="libreta"] .orders118 .ag118 .ag118-cork{background:linear-gradient(90deg,transparent 0 14px,rgb(231 169 160 / .65) 14px 15.5px,transparent 15.5px),repeating-linear-gradient(180deg,transparent 0 27px,rgb(70 110 160 / .12) 27px 28px),var(--k-ag-bg,#fbf7ee);border-color:rgb(24 53 81 / .14)}
 html[data-agenda-phone-style="libreta"] .orders118 .ag118 .ag118-daytitle{color:#183551}
 html[data-agenda-big-photo="true"] .orders118 .ag118 .ag118-row .agPhoto{width:64px;height:78px;border-radius:24px 24px 4px 4px}
 html[data-agenda-big-photo="true"] .orders118 .ag118 .ag118-row{grid-template-columns:64px minmax(0,1fr) minmax(0,auto)}
}
@media (prefers-reduced-motion:reduce){
 .orders118 .pw118-card,.orders118 .pw118-board,.orders118 .pw118-ghost{rotate:0deg!important;translate:none!important;scale:none!important;animation:none!important;transition:none!important}
 .orders118 .pw118-card.pw118-chg::after{animation:none!important;opacity:1}
 .orders118 .pw118-edge,.orders118 .pw118-edge.is-on::after{animation:none!important;transition:none!important;scale:1 1!important}
}
html.still .orders118 .pw118-card,html.still .orders118 .pw118-board,html.still .orders118 .pw118-ghost{rotate:0deg!important;translate:none!important;scale:none!important;animation:none!important;transition:none!important}
html.still .orders118 .pw118-edge,html.still .orders118 .pw118-edge.is-on::after{animation:none!important;transition:none!important;scale:1 1!important}
html.still .orders118 .pw118-card.pw118-chg::after{animation:none!important;opacity:1}
html.still .orders118 .pw118-pila i{translate:none!important;margin:0!important}
`;
