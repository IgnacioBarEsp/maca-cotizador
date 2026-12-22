import { KIT_DAY_TOKENS, KIT_NIGHT_TOKENS } from './kit118Tokens';

function declarations(tokens: Record<string, string>): string {
  return Object.entries(tokens)
    .map(([name, value]) => `${name}:${value};`)
    .join('');
}

// Estilos web F13/F14 del canon P-134. Reutiliza los tokens exactos del kit v1.18 (#643) sin tocar rutas ajenas:
// los nombres de variables quedan bajo el ámbito .ck118.
export const catalogoV118Style = `
.ck118{${declarations(KIT_DAY_TOKENS)}--ck-bg:var(--k-bg);--ck-paper:#fffdf8;--ck-line:var(--k-rule);--ck-ink:var(--k-ink);--ck-muted:var(--k-dim);color:var(--k-ink);font-family:"Libre Franklin","Public Sans","Segoe UI",system-ui,sans-serif;font-size:16px;line-height:1.45;box-sizing:border-box;min-height:100%;background:var(--k-bgimg),var(--k-bg);background-attachment:fixed}
html.night .ck118{${declarations(KIT_NIGHT_TOKENS)}--ck-paper:var(--k-raised);--ck-line:var(--k-rule);--ck-ink:var(--k-ink);--ck-muted:var(--k-dim)}
.ck118 *,.ck118 *::before,.ck118 *::after{box-sizing:border-box}
.ck118 button,.ck118 input,.ck118 select,.ck118 textarea{font:inherit;color:inherit}
.ck118 button{cursor:pointer}
.ck118 button:disabled{cursor:not-allowed;opacity:.62}
.ck118 :focus-visible{outline:2px solid var(--k-sel);outline-offset:2px}
.ck118 h1,.ck118 h2,.ck118 h3,.ck118 p{margin:0}
.ck118 h1,.ck118 h2,.ck118 h3{font-family:"Libre Caslon Text",Caslon,Georgia,serif;font-weight:400;line-height:1.15;overflow-wrap:anywhere}
.ck118 .ck-wrap{width:100%;max-width:1120px;margin:0 auto;padding:20px;display:grid;gap:18px;min-width:0}
.ck118 .ck-head{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px;min-width:0}
.ck118 .ck-head h1{flex:1 1 100%;font-size:clamp(1.75rem,5vw,2.35rem)}
.ck118 .ck-head .ck-actions{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;margin-left:auto}
.ck118 .ck-link{appearance:none;border:0;background:none;padding:0;min-height:48px;min-width:48px;display:inline-flex;align-items:center;gap:6px;color:var(--k-link);font-weight:600;text-decoration:underline;text-underline-offset:3px;text-align:left;overflow-wrap:anywhere}
.ck118 .ck-link.ck-danger{color:var(--k-red)}
.ck118 .ck-btn{appearance:none;border:1px solid transparent;border-radius:14px;background:var(--k-fill);color:var(--k-fillInk);min-height:48px;max-width:100%;padding:10px 18px;display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:600;line-height:1.25;text-align:center;box-shadow:var(--k-fillShadow);overflow-wrap:anywhere}
.ck118 .ck-btn.ck-secondary{background:transparent;color:var(--k-link);border-color:var(--k-rule2);box-shadow:none;text-decoration:underline;text-underline-offset:3px}
.ck118 .ck-btn.ck-danger{background:var(--k-red);color:var(--k-dangerInk);box-shadow:none}
.ck118 .ck-btn.ck-small{min-height:48px;padding:10px 14px}
.ck118 .ck-field{display:grid;gap:6px;min-width:0;font-weight:600;color:var(--k-ink)}
.ck118 input[type="text"],.ck118 input[type="search"],.ck118 input[type="url"],.ck118 input[type="date"],.ck118 input[type="number"],.ck118 select,.ck118 textarea{width:100%;max-width:100%;min-width:0;min-height:48px;padding:10px 12px;border:1px solid var(--k-edge);border-radius:10px;background:var(--k-field);color:var(--k-ink);font-weight:400}
.ck118 textarea{resize:vertical;min-height:84px}
.ck118 .ck-search{display:flex;align-items:center;gap:8px;min-height:48px;padding:0 12px;border:1px solid var(--k-edge);border-radius:10px;background:var(--k-raised)}
.ck118 .ck-search:focus-within{border-color:var(--k-sel);box-shadow:0 0 0 1px var(--k-sel)}
.ck118 .ck-search input{border:0!important;background:none!important;padding:8px 0!important;flex:1;min-width:0;box-shadow:none!important}
.ck118 .ck-search input:focus{outline:none}
.ck118 .ck-segment{display:flex;align-items:center;gap:4px;overflow-x:auto;max-width:100%;padding:2px 0;scrollbar-width:thin}
.ck118 .ck-seg-btn{appearance:none;border:0;border-bottom:2px solid transparent;border-radius:0;background:none;color:var(--k-ink);min-height:48px;min-width:48px;padding:6px 10px;font-weight:600;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.ck118 .ck-seg-btn[aria-checked="true"]{border-bottom-color:var(--k-sel);color:var(--k-Sel,var(--k-sel))}
.ck118 .ck-filters{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;min-width:0}
.ck118 .ck-note{font-size:.9rem;line-height:1.35;color:var(--k-dim);overflow-wrap:anywhere}
.ck118 .ck-note.ck-warn{color:var(--k-gold)}
.ck118 .ck-note.ck-ok{color:var(--k-green)}
.ck118 .ck-empty{padding:28px 12px;text-align:center;color:var(--k-dim);display:grid;gap:10px;justify-items:center}
.ck118 .ck-grp{margin:14px 0 0;font:500 1.25rem/1.2 "Libre Caslon Text",Caslon,Georgia,serif;color:var(--k-ink)}
.ck118 .ck-grp small{font:500 .86rem/1.3 "Libre Franklin","Public Sans",sans-serif;color:var(--k-dim);margin-left:4px}
.ck118 .k3-row,.ck118 .k8-line,.ck118 .k3-crow{width:100%;min-width:0;display:flex;align-items:center;gap:10px;min-height:56px;padding:8px 0;border:0;border-bottom:1px solid var(--k-rule);background:none;text-align:left;color:var(--k-ink)}
.ck118 .k3-row{cursor:pointer;display:grid;grid-template-columns:auto auto minmax(0,1fr);grid-template-areas:"cub ico mid" ". . end";align-items:center;column-gap:10px;row-gap:4px}
.ck118 .k3-row:not(:has(.k3-cubw)){grid-template-columns:auto minmax(0,1fr);grid-template-areas:"ico mid" ". end"}
.ck118 .k3-row .k3-cubw{grid-area:cub}
.ck118 .k3-row>.ico{grid-area:ico}
.ck118 .k3-row .k2-mid,.ck118 .k3-crow .k2-mid{flex:1;min-width:0;display:grid;gap:2px}
.ck118 .k3-row .k2-mid{grid-area:mid;flex:initial}
.ck118 .k2-name{font-family:"Libre Caslon Text",Caslon,Georgia,serif;font-size:1.05rem;line-height:1.25;overflow-wrap:break-word}
.ck118 .k2-mid small{font-size:.87rem;line-height:1.35;color:var(--k-dim);overflow-wrap:break-word}
.ck118 .k2-end{flex:none;max-width:42%;text-align:right;display:grid;gap:2px;justify-items:end}
.ck118 .k2-end small{overflow-wrap:break-word}
.ck118 .k3-row .k2-end{grid-area:end;flex:initial;max-width:none;min-width:0;text-align:left;justify-items:start;justify-self:start}
@media(min-width:760px){
  .ck118 .k3-row{grid-template-columns:auto auto minmax(0,1fr) auto;grid-template-areas:"cub ico mid end"}
  .ck118 .k3-row:not(:has(.k3-cubw)){grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"ico mid end"}
  .ck118 .k3-row .k2-end{text-align:right;justify-items:end;justify-self:end}
}
.ck118 .k3-note{font-size:.85rem;color:var(--k-dim)}
.ck118 .k3-warn{color:var(--k-gold)}
.ck118 .ico,.ck118 .k18-ico{width:2rem;height:2rem;flex:none;display:grid;place-items:center}
.ck118 .ico svg,.ck118 .k18-ico svg{width:100%;height:100%}
.ck118 .k3-cubw{position:relative;display:grid;place-items:center;width:2.7rem;height:2.7rem;flex:none}
.ck118 .k3-cubw .ico{position:relative;z-index:1;width:1.7rem;height:1.7rem;margin-top:-.55rem}
.ck118 .k3-cub{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.ck118 .k3-cubo{fill:none;stroke:var(--k-dim);stroke-width:1.4;stroke-linejoin:round;opacity:.8}
.ck118 .k3-borde{stroke:var(--k-dim);stroke-width:1.7;stroke-linecap:round;opacity:.8}
.ck118 .k3-agua{fill:#3b70b380;transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(var(--q,0))}
.ck118 .k3-row[data-cub="vacia"] .k3-cubo{stroke-dasharray:2.2 2.4}
.ck118 .k3-row[data-falta] .k3-agua{fill:color-mix(in srgb,var(--k-gold) 45%,transparent)}
.ck118 .k3-row[data-falta] :is(.k3-cubo,.k3-borde){stroke:var(--k-gold);opacity:1}
html.night .ck118 .k3-agua{fill:#8fb6e64d}
html.night .ck118 .k3-row[data-falta] .k3-agua{fill:color-mix(in srgb,var(--k-gold) 40%,transparent)}
.ck118 .k3-links{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:center}
.ck118 .k3-pend{padding-top:10px}
.ck118 .k3-pend summary{min-height:48px;display:flex;align-items:center;cursor:pointer;color:var(--k-gold);font-weight:600}
.ck118 .k3-count{padding-bottom:12px}
.ck118 .k3-step,.ck118 .beStepper{display:flex;align-items:center;gap:2px;flex:none}
.ck118 .k3-b{width:48px;height:48px;display:grid;place-items:center;border:0;border-radius:50%;background:none;color:var(--k-ink);font:400 1.45rem/1 "Libre Caslon Text",Georgia,serif}
.ck118 .k3-step input,.ck118 .beStepper input{width:4.2ch;min-width:4.2ch;height:48px;padding:0;border:0;border-bottom:1.5px solid var(--k-edge);border-radius:0;background:none;text-align:center;font:400 1.15rem "Libre Caslon Text",Georgia,serif;font-variant-numeric:tabular-nums;-moz-appearance:textfield;appearance:textfield}
.ck118 .k3-step input::-webkit-inner-spin-button,.ck118 .k3-step input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
.ck118 .k3-step input:focus,.ck118 .beStepper input:focus{outline:none;border-bottom-color:var(--k-sel)}
.ck118 .k3-ch .k3-step input,.ck118 .k3-ch border{box-shadow:inset 0 -2px 0 var(--k-sel)}
.ck118 .k3-was{color:var(--k-dim)}
.ck118 .k3-bad input{border-bottom-color:var(--k-red)}
.ck118 .k3-foot{position:sticky;bottom:0;z-index:5;padding:10px 0 max(10px,env(safe-area-inset-bottom));background:linear-gradient(to top,var(--k-bg) 75%,transparent)}
.ck118 .k3-foot .ck-btn{width:100%;min-height:52px}
.ck118 .k3-foot[hidden]{display:none}
.ck118 .k3-find{width:100%}
.ck118 .k3-shelf-dialog{position:fixed;inset:0;z-index:1200;display:flex;flex-direction:column;background:var(--k-bg);color:var(--k-ink);padding:0;border:0;width:100%;max-width:none;height:100%;max-height:none;margin:0}
.ck118 .k3-shelf-dialog::backdrop{background:var(--k-scrim)}
.ck118 .k3-shelf-dialog form{display:flex;flex-direction:column;min-height:0;height:100%;width:100%}
.ck118 .k3-shelf-head{padding:max(12px,env(safe-area-inset-top)) 20px 12px;border-bottom:1px solid var(--k-rule);display:grid;gap:4px;flex:none;background:var(--k-raised)}
.ck118 .k3-shelf-head h2{font-size:1.5rem}
.ck118 .k3-shelf-body{flex:1;overflow:auto;overscroll-behavior:contain;padding:8px 20px 20px;min-height:0}
@media(min-width:851px){.ck118 .k3-shelf-dialog{inset:10vh 50%;transform:translateX(-50%);width:min(720px,90vw);height:80vh;border-radius:24px;box-shadow:var(--k-sheetShadow);overflow:hidden}.ck118 .k3-shelf-dialog form{border-radius:24px;overflow:hidden}}
/* Administrar ramos F14 */
.ck118 .k18-cat{max-width:1120px;margin:0 auto;width:100%;display:grid;gap:10px;min-width:0}
.ck118 .k18-buscar{display:flex;align-items:center;gap:8px;margin:0;min-width:0}
.ck118 .k18-buscar .ck-search{flex:1;min-width:0}
.ck118 .k18-fbtn{appearance:none;min-height:48px;min-width:48px;display:inline-flex;align-items:center;gap:6px;padding:0 10px;border:1px solid var(--k-edge);border-radius:10px;background:var(--k-raised);color:var(--k-ink);font-weight:600}
.ck118 .k18-fbtn[aria-pressed="true"]{border-color:var(--k-sel);color:var(--k-sel)}
.ck118 .k18-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px 14px;margin-top:6px;align-items:start}
@media(min-width:600px){.ck118 .k18-grid{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(min-width:851px){.ck118 .k18-grid{grid-template-columns:repeat(auto-fill,minmax(12.5rem,1fr));gap:30px 22px}}
.ck118 .k18-card{position:relative;min-width:0;display:grid;gap:4px}
.ck118 .k18-card-main{appearance:none;border:0;background:none;padding:0;text-align:left;display:grid;gap:6px;width:100%;color:var(--k-ink);min-height:48px;cursor:pointer}
.ck118 .k18-card .cap{display:flex;align-items:flex-start;justify-content:space-between;gap:6px;min-width:0}
.ck118 .k18-card .cap>span{display:grid;gap:2px;min-width:0}
.ck118 .k18-card .serif{font-family:"Libre Caslon Text",Caslon,Georgia,serif;font-size:1.1rem;line-height:1.25;overflow-wrap:anywhere}
.ck118 .k18-card small{font-size:.88rem;line-height:1.35;color:var(--k-dim);overflow-wrap:anywhere}
.ck118 .k18-tm{overflow-wrap:anywhere}
.ck118 .k18-fav{position:absolute;top:2px;right:2px;width:48px;height:48px;border-radius:50%;border:1px solid var(--k-rule);background:var(--k-raised);display:grid;place-items:center;color:var(--k-ink);font-size:1.25rem;line-height:1}
.ck118 .k18-fav[aria-pressed="true"]{color:var(--k-gold);border-color:var(--k-gold)}
.ck118 .k18--photo-frame{box-sizing:border-box;position:relative;padding:6% 6% 20%;border-radius:3px;background:#fffdf8;border:1px solid rgb(60 45 30 / .10);box-shadow:0 1px 1px rgb(60 45 30 / .08),0 10px 18px -12px rgb(60 45 30 / .45);rotate:-1.2deg}
.ck118 .k18-grid>.k18-card:nth-child(3n+2) .k18--photo-frame{rotate:.9deg}
.ck118 .k18-grid>.k18-card:nth-child(3n) .k18--photo-frame{rotate:-.4deg}
.ck118 .k18--photo-frame::before{content:"";position:absolute;z-index:2;top:-7px;left:29%;width:42%;height:15px;rotate:-4deg;border-radius:0;background:repeating-linear-gradient(-45deg,rgb(255 255 255 / .22) 0 5px,transparent 5px 10px),rgb(216 191 148 / .80);clip-path:polygon(0 0,4% 22%,0 44%,4% 66%,0 88%,2% 100%,98% 100%,100% 82%,96% 60%,100% 38%,96% 18%,100% 0);pointer-events:none}
.ck118 .k18-grid>.k18-card:nth-child(even) .k18--photo-frame::before{rotate:3deg;left:31%}
.ck118 .k18--photo-frame .photo,.ck118 .k18--photo-frame img{display:block;width:100%;height:100%;aspect-ratio:4/5;object-fit:cover;border-radius:1px;background:var(--k-code,var(--k-raised));box-shadow:inset 0 0 0 1px rgb(0 0 0 / .06);overflow:hidden}
.ck118 .k18--photo-frame .photo-empty{display:grid;place-items:center;width:100%;aspect-ratio:4/5;border-radius:1px;background:var(--k-raisedImg);color:var(--k-dim);font-size:.9rem;text-align:center;padding:8px}
html.night .ck118 .k18--photo-frame{background:#f4ecdf;border-color:rgb(0 0 0 / .2);box-shadow:0 12px 22px -12px rgb(0 0 0 / .7)}
@media(hover:hover) and (pointer:fine){.ck118 .k18-card-main:hover .k18--photo-frame{rotate:0deg;translate:0 -3px}}
.ck118 .k18-ficha{display:grid;gap:16px;min-width:0}
@media(min-width:851px){.ck118 .k18-ficha{grid-template-columns:minmax(0,380px) minmax(0,1fr);align-items:start;gap:2.5rem}.ck118 .k18-ficha>.title,.ck118 .k18-ficha>.k18-topfull{grid-column:1/-1}}
.ck118 .k18-ficha .k18-photo{width:100%}
.ck118 .k18-info{display:grid;gap:12px;min-width:0}
.ck118 .k18-price{font:400 2rem/1.15 "Libre Caslon Text",Caslon,Georgia,serif;font-variant-numeric:tabular-nums}
.ck118 .k18-kv{display:grid;gap:6px}
.ck118 .k18-kv>div{display:flex;justify-content:space-between;gap:12px;border-top:1px solid var(--k-rule);padding-top:7px}
.ck118 .k18-kv dt{color:var(--k-dim);font-size:.92rem}
.ck118 .k18-kv dd{margin:0;font-variant-numeric:tabular-nums}
.ck118 .k18-libreta{position:relative;margin:4px 0;padding:.7rem .9rem .6rem 3.3rem;border-radius:4px 12px 12px 4px;background:#fbf7ee;box-shadow:0 0 0 1px var(--k-rule),0 10px 22px -18px rgba(40,30,10,.5)}
html.night .ck118 .k18-libreta{background:#2c2a26}
.ck118 .k18-libreta::before{content:"";position:absolute;top:0;bottom:0;left:2.85rem;width:1.5px;background:#d98c8c;pointer-events:none}
.ck118 .k18-lib-h{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:0 0 2px;padding-bottom:6px;border-bottom:1.5px solid #d9e2ec}
.ck118 .k18-lib-h span{font:500 1.25rem/1.25 "Libre Caslon Text",Georgia,serif}
.ck118 .k18-lib-h small{font-size:.86rem;color:var(--k-dim)}
.ck118 .k18-libreta .k8-line{position:relative;min-height:52px;border-bottom:1px solid #d9e2ec}
.ck118 .k18-libreta .k8-line>.ico{position:absolute;left:-2.95rem;top:50%;translate:0 -50%;width:2rem;height:2rem}
.ck118 .k18-libreta .k8-line .k2-mid{padding-left:0}
.ck118 .k8-amt{flex:none;font-variant-numeric:tabular-nums;font-size:.95rem}
.ck118 .k18-tams{display:grid;grid-template-columns:repeat(auto-fill,minmax(6.8rem,1fr));gap:10px}
.ck118 .k18-tam{appearance:none;box-sizing:border-box;position:relative;display:grid;justify-items:center;align-content:start;gap:2px;min-height:8.8rem;padding:.6rem .4rem .65rem;border-radius:12px;background:var(--k-raised);box-shadow:0 0 0 1px var(--k-rule);text-align:center;color:var(--k-ink);cursor:pointer;font:inherit}
.ck118 .k18-tam.k18-sel{box-shadow:0 0 0 1.5px var(--k-ink),0 8px 16px -12px #18355155;transform:translateY(-2px)}
.ck118 .k18-tam.k18-off .k18-tam-p,.ck118 .k18-tam.k18-off .kw{opacity:.62}
.ck118 .k18-tam .kw{font:500 1.02rem/1.2 "Libre Caslon Text",Georgia,serif;overflow-wrap:anywhere}
.ck118 .k18-tam-p{font-size:.88rem;font-variant-numeric:tabular-nums}
.ck118 .k18-tam-e{font-size:.72rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--k-green)}
.ck118 .k18-tam.k18-off .k18-tam-e{color:var(--k-dim)}
.ck118 .k18-rd{width:3.6rem;height:3.6rem;fill:none;stroke:var(--k-ink);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.ck118 .k18-tam-mas{border:1.5px dashed var(--k-rule2);box-shadow:none;background:none;place-content:center;color:var(--k-dim);font-weight:600}
.ck118 .k18-mas{display:grid;place-items:center;width:2.2rem;height:2.2rem;border-radius:50%;border:1.5px solid currentColor;font:400 1.4rem/1 sans-serif}
.ck118 .k18-tam-tools{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:center;margin-top:4px}
.ck118 .k18-tam-tools .ck-link{min-height:48px}
.ck118 .k18-aviso{display:flex;align-items:flex-start;gap:8px;margin:2px 0 8px;padding:8px 10px;border-radius:10px;background:color-mix(in srgb,var(--k-gold) 12%,transparent);color:var(--k-ink);font-size:.93rem}
.ck118 .k18-rename{display:flex;flex-wrap:wrap;gap:6px;align-items:end;min-width:0}
.ck118 .k18-rename label{display:grid;gap:4px;flex:1;min-width:8rem;font-size:.86rem;font-weight:600;color:var(--k-dim)}
.ck118 .k18-edit-tools{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center}
.ck118 .k18-edit-tools .ck-link{min-height:48px}
.ck118 .k18-escribe{display:grid;gap:6px;padding:8px;border:1.5px dashed var(--k-rule2);border-radius:12px;background:var(--k-raised)}
.ck118 .k18-escribe .ck-actions{display:flex;gap:8px;flex-wrap:wrap}
.ck118 .k18-foot{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;padding-top:8px;border-top:1px solid var(--k-rule)}
.ck118 .k18-foot .k18-sum{flex:1 0 100%;display:flex;flex-wrap:wrap;gap:2px 14px;font-size:.93rem;color:var(--k-dim)}
.ck118 .k18-foot .k18-sum strong{color:var(--k-ink)}
.ck118 .k18-foot .ck-btn{flex:1 1 9rem}
.ck118 .k18-panel{position:fixed;inset:0;z-index:1200;display:flex;flex-direction:column;background:var(--k-bg);color:var(--k-ink);box-shadow:var(--k-sheetShadow)}
.ck118 .k18-panel.k18-entra{animation:k18-entra 260ms var(--ease-out)}
@keyframes k18-entra{from{transform:translateX(100%)}}
.ck118 .k18-ph{flex:none;display:grid;gap:4px;padding:max(10px,env(safe-area-inset-top)) 20px 10px;border-bottom:1px solid var(--k-rule);background:var(--k-raised)}
.ck118 .k18-ph h2{margin:0;font-size:1.45rem}
.ck118 .k18-q{display:flex;align-items:center;gap:8px;min-height:48px;margin-top:2px;padding:0 12px;border:1px solid var(--k-edge);border-radius:10px;background:var(--k-raised)}
.ck118 .k18-q input{flex:1;min-width:0;border:0!important;background:none!important;padding:8px 0!important;box-shadow:none!important}
.ck118 .k18-pl{flex:1;overflow:auto;overscroll-behavior:contain;padding:8px 20px 16px;min-height:0}
.ck118 .k18-it{appearance:none;box-sizing:border-box;display:flex;align-items:center;gap:10px;width:100%;min-height:56px;padding:8px 0;border:0;border-bottom:1px solid var(--k-rule);background:none;text-align:left;color:var(--k-ink);cursor:pointer}
.ck118 .k18-it .k18-it-main{flex:1;min-width:0;display:grid;gap:2px}
.ck118 .k18-it small{color:var(--k-dim);font-size:.86rem}
.ck118 .k18-it .k18-sum-count{flex:none;font-size:.86rem;color:var(--k-gold);font-weight:600}
.ck118 .k18-it .k18-plus{flex:none;width:36px;height:36px;display:grid;place-items:center;border-radius:50%;border:1px solid var(--k-rule);font:400 1.3rem/1 "Libre Caslon Text",Georgia,serif}
.ck118 .k18-it.k18-suma .k18-plus{animation:k18-pop 320ms var(--ease-out)}
@keyframes k18-pop{40%{transform:scale(1.14)}}
.ck118 .k18-panel-foot{flex:none;display:flex;align-items:center;gap:10px;padding:10px 20px max(12px,env(safe-area-inset-bottom));border-top:1px solid var(--k-rule);background:var(--k-raised)}
.ck118 .k18-panel-foot .k18-lleva{flex:1;min-width:0;font-size:.88rem;color:var(--k-dim)}
.ck118 .k18-panel-foot .ck-btn{flex:none;min-width:7.5rem}
@media(min-width:851px){.ck118 .k18-panel{position:fixed;inset:10vh auto 10vh 50%;left:auto;right:0;width:min(380px,40vw);border-radius:18px 0 0 18px;border-left:1px solid var(--k-rule)}}
.ck118 .k8-line.k8-glow{animation:k8-glow 1000ms var(--ease-out) backwards}
@keyframes k8-glow{from{background:color-mix(in srgb,var(--k-gold) 18%,transparent)}}
.ck118 .k18-dialog{position:fixed;inset:0;z-index:1300;display:grid;place-items:center;background:var(--k-scrim);padding:20px;border:0;max-width:none;max-height:none;width:100%;height:100%;margin:0}
.ck118 .k18-dialog-box{width:min(100%,420px);max-height:calc(100vh - 40px);overflow:auto;background:var(--k-raised);border-radius:18px;padding:20px;display:grid;gap:12px;box-shadow:var(--k-sheetShadow)}
.ck118 .k18-dialog-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:8px}
/* Compras F13 */
.buy117.ck118{background:var(--k-bgimg),var(--k-bg);color:var(--k-ink);height:auto;min-height:100%;font-family:"Libre Franklin","Public Sans","Segoe UI",system-ui,sans-serif}
.buy117.ck118> .wrap{max-width:1120px;padding:20px;gap:20px}
.buy117.ck118 h1,.buy117.ck118 h2{font-family:"Libre Caslon Text",Caslon,Georgia,serif;font-weight:400}
.buy117.ck118 h1{font-size:clamp(1.75rem,5vw,2.35rem);line-height:1.1}
.buy117.ck118 h2{font-size:1.4rem;line-height:1.2}
.buy117.ck118 .head{border-bottom:1px solid var(--k-rule);padding-bottom:12px}
.buy117.ck118 .link{color:var(--k-link);min-height:48px;text-underline-offset:3px}
.buy117.ck118 .btn{border-radius:14px;background:var(--k-fill);color:var(--k-fillInk);border-color:transparent;box-shadow:var(--k-fillShadow);min-height:48px}
.buy117.ck118 .btn.light{background:transparent;border-color:var(--k-rule2);color:var(--k-link);box-shadow:none}
.buy117.ck118 .chip{border-radius:14px;border:1px solid var(--k-edge);background:var(--k-raised);color:var(--k-ink);min-height:48px;min-width:48px;padding:10px 14px;font-weight:600;white-space:nowrap;overflow-wrap:normal}
.buy117.ck118 .chip.on{background:var(--k-fill);border-color:transparent;color:var(--k-fillInk)}
.buy117.ck118 input,.buy117.ck118 select,.buy117.ck118 textarea{border:1px solid var(--k-edge);border-radius:10px;background:var(--k-field);color:var(--k-ink);min-height:48px}
.buy117.ck118 .muted{color:var(--k-dim)}
.buy117.ck118 .warn{color:var(--k-red);background:none;border:0;padding:0;font-weight:600}
.buy117.ck118 .good{color:var(--k-green)}
.buy117.ck118 .orderRow{border-top:1px solid var(--k-rule);color:var(--k-ink);min-height:48px}
.buy117.ck118 .orderRow small{color:var(--k-dim)}
.buy117.ck118 .shopGrid{gap:24px}
@media(max-width:850px){.buy117.ck118 .shopGrid{grid-template-columns:minmax(0,1fr)!important}.buy117.ck118 .shopGrid>aside{display:grid;grid-template-columns:minmax(0,1fr);gap:24px}.buy117.ck118 .chips{display:flex;flex-wrap:wrap;gap:8px;overflow:visible}}
@media(min-width:851px){.buy117.ck118 .shopGrid{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:clamp(30px,5vw,72px)}}
.buy117.ck118 .shopGrid .shelfNote{background:var(--k-raised);border:1px solid var(--k-rule);border-radius:18px;padding:16px 14px}
.buy117.ck118 .purchase{border-top:1px solid var(--k-rule);grid-template-columns:48px minmax(0,1fr)}
.buy117.ck118 .purchase.covered{grid-template-columns:minmax(0,1fr)}
.buy117.ck118 .purchase input[type="checkbox"]{width:48px;height:48px;min-height:48px;margin:4px 0;padding:10px;border:0;background:none}
.buy117.ck118 .purchase input[type="checkbox"]:before{content:'';width:24px;height:24px;border-radius:7px;border:2px solid var(--k-edge);background:var(--k-field);display:grid;place-items:center}
.buy117.ck118 .purchase input[type="checkbox"]:checked:before{content:'✓';color:var(--k-dangerInk);background:var(--k-green);border-color:var(--k-green);font-weight:700}
.buy117.ck118 .purchase summary{min-height:56px;padding:10px 0;color:var(--k-ink);border:0}
.buy117.ck118 .purchase summary b{color:var(--k-link);font-weight:600}
.buy117.ck118 .purchase summary small{color:var(--k-dim)}
.buy117.ck118 .shelfSheet{background:var(--k-scrim);padding:0}
.buy117.ck118 .shelfSheet>form.stack{background:var(--k-raised);border:0;border-radius:24px 24px 0 0;padding:18px 20px max(18px,env(safe-area-inset-bottom));width:min(100%,720px);max-height:calc(100dvh - 20px);box-shadow:var(--k-sheetShadow)}
.buy117.ck118 .shelfSheet .shelfField{border-bottom:1px solid var(--k-rule);padding:8px 0}
.buy117.ck118 .shelfSheet .shelfField>input{border:0;border-bottom:1.5px solid var(--k-edge);border-radius:0;background:transparent;min-height:48px}
.buy117.ck118 .shelfFoot{background:var(--k-raised);padding:10px 0 max(10px,env(safe-area-inset-bottom));display:flex;gap:8px;flex-wrap:wrap;position:sticky;bottom:0;z-index:2}
.buy117.ck118 .shelfFoot .btn{flex:1 1 8rem}
.buy117.ck118 .shelfSheet .msg{border:0;background:none;padding:0;font-weight:600;color:var(--k-gold)}
.buy117.ck118 .k3-say{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;min-height:48px}
.buy117.ck118 .k3-say .ck-warn{color:var(--k-red);font-weight:600}
.ck118 .msg{border:0;background:none;padding:0;font-weight:600;color:var(--k-gold)}
.ck118 .msg.warn{color:var(--k-red)}
.ck118 .msg.good{color:var(--k-green)}
@media(prefers-reduced-motion:reduce){.ck118 *,.ck118 *::before,.ck118 *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
.ck118 .k18-photo-url{display:grid;gap:6px}
.ck118 .k18-photo-url .ck-actions{display:flex;flex-wrap:wrap;gap:8px}
.ck118 .k18-rd{width:3.6rem;height:3.6rem;fill:none;overflow:visible}
.ck118 .k18-rd .k18-tallo{fill:none;stroke:#6a7a62;stroke-width:1.6;stroke-linecap:round}
.ck118 .k18-rd .k18-fl0{fill:#d98b9a}
.ck118 .k18-rd .k18-fl1{fill:#e8b86a}
.ck118 .k18-rd .k18-fl2{fill:#e9d8c4}
.ck118 .k18-rd .k18-fc{fill:#fff8ec}
.ck118 .k18-rd .k18-pap{fill:#f3e3cc;stroke:#cbb896;stroke-width:1.2}
.ck118 .k18-rd .k18-lazo{fill:none;stroke:#b96e7b;stroke-width:1.3;stroke-linecap:round}
.ck118 .k18-rd-off{opacity:.55}
.ck118 .k18-ojo{width:1.1em;height:1.1em;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}
.ck118 .k18-aviso .k18-ojo{color:var(--k-gold);margin-top:2px}
.ck118 .k18-ed{display:grid;gap:16px;min-width:0}
.ck118 .k18-izq{min-width:0}
.ck118 .k18-ix{display:grid;gap:16px;min-width:0}
@media(min-width:851px){
  .ck118 .k18-ed{grid-template-columns:minmax(0,1fr)}
  .ck118 .k18-ed.k18-abierto{grid-template-columns:minmax(0,1fr) minmax(280px,360px);align-items:start}
  .ck118 .k18-ed.k18-abierto .k18-panel{position:sticky;inset:auto;left:auto;right:auto;width:auto;height:auto;max-height:calc(100vh - 40px);border:1px solid var(--k-rule);border-radius:16px;overflow:hidden}
}
.ck118 .k18-fam{display:grid;gap:6px;padding:8px 0;border-bottom:1px solid var(--k-rule)}
.ck118 .k18-fam-h{display:flex;align-items:center;gap:10px;min-width:0}
.ck118 .k18-fam-h .k2-mid{flex:1;min-width:0;display:grid;gap:2px}
.ck118 .k18-fam-h .ico{width:2rem;height:2rem;flex:none}
.ck118 .k18-sws{display:flex;flex-wrap:wrap;gap:6px}
.ck118 .k18-sw{position:relative;appearance:none;display:inline-flex;align-items:center;gap:6px;min-height:48px;max-width:100%;padding:6px 12px;border:1px solid var(--k-edge);border-radius:10px;background:var(--k-raised);color:var(--k-ink);font:inherit;font-weight:600}
.ck118 .k18-sw-t{overflow-wrap:anywhere;text-align:left}
.ck118 .k18-sw.k18-lleva,.ck118 .k18-it.k18-lleva{background:color-mix(in srgb,var(--k-sel) 10%,transparent)}
.ck118 .k18-cuenta{flex:none;min-width:1.7rem;text-align:center;font-variant-numeric:tabular-nums;color:var(--k-gold)}
.ck118 .k18-it .ico{width:2.1rem;height:2.1rem;flex:none}
.ck118 .k18-it .k2-name{font-size:1rem}
.ck118 .k18-it .k18-mas{flex:none;width:2rem;height:2rem;border-radius:50%;border:1px solid var(--k-rule);display:grid;place-items:center;font-size:1.15rem;line-height:1}
.ck118 .k18-ult{display:flex;align-items:center;gap:10px;min-width:0}
.ck118 .k18-ult>span:not(.ico){flex:1;min-width:0;display:grid;gap:1px}
.ck118 .k18-ult small{color:var(--k-dim);font-size:.85rem}
.ck118 .k18-volver{appearance:none;border:0;background:none;padding:0;min-height:48px;display:inline-flex;align-items:center;gap:6px;color:var(--k-link);font:inherit;font-weight:600}
.ck118 .k18-nueva{padding-top:8px}
.ck118 .k8-edit{display:grid;gap:16px;min-width:0}
.ck118 .k8-edit .k18-who{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start}
.ck118 .k18-whof{flex:1;min-width:min(100%,12rem);display:grid;gap:8px}
.ck118 .k8-edit .k18-mini{width:7.5rem;flex:none}
.ck118 .k18-libreta .beRow{display:grid;grid-template-columns:minmax(0,1fr) 145px;gap:8px 14px;align-items:end;padding:10px 0;border-bottom:1px solid #d9e2ec;min-width:0}
@media(max-width:1100px){.ck118 .k18-libreta .beRow{grid-template-columns:minmax(0,1fr)}}
.ck118 .k18-libreta .beRow .beLineInfo{grid-column:1/-1;display:flex;gap:8px;align-items:flex-start;min-width:0}
.ck118 .k18-libreta .beRow .beLineInfo .beText{display:grid;gap:2px;min-width:0;flex:1}
.ck118 .k18-libreta .beRow .beLineInfo .ico{flex:none}
.ck118 .k18-libreta .beRow .beQtyWrap,.ck118 .k18-libreta .beRow .beMeasure{display:grid;gap:2px;min-width:0}
.ck118 .k18-libreta .beRow .beMeasure select{width:100%}
.ck118 .k18-libreta .beRow .beStepper{display:flex;align-items:center;gap:4px;flex-wrap:nowrap}
.ck118 .k18-libreta .beRow .beStepper .btn{min-width:48px;min-height:48px;padding:0;display:inline-flex;align-items:center;justify-content:center}
.ck118 .k18-libreta .beRow .beStepper input{width:100%;min-width:0;text-align:center;padding:6px}
.ck118 .k18-panel .k18-ph{display:grid;gap:8px}
.ck118 .k18-panel .k18-ph h2{font-size:1.4rem}
.ck118 .k18-panel .k18-q input{border:0!important;background:none!important;padding:8px 0!important;box-shadow:none!important}
.ck118 .k18-panel .k18-pl .k2-grp{font:500 1.2rem/1.2 "Libre Caslon Text",Caslon,Georgia,serif;margin:12px 0 4px}
.ck118 .k18-panel .k18-pl .k18-nueva{margin-top:10px}
.ck118 .k18-escribe{align-content:start;justify-items:stretch;text-align:left;gap:6px;padding:10px;cursor:default}
.ck118 .k18-escribe .k18-campo{display:grid;gap:4px;font-size:.86rem;color:var(--k-dim);font-weight:600}
.ck118 .k18-escribe .k18-dos{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ck118 .k18-nuevo{border-style:dashed}
.ck118 .k18-acc{display:flex;flex-wrap:wrap;gap:2px 14px;align-items:center}
.ck118 .k18-ab{appearance:none;border:0;background:none;padding:0;min-height:48px;min-width:48px;display:inline-flex;align-items:center;gap:6px;color:var(--k-link);font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px}
.ck118 .k18-ab.k18-rojo{color:var(--k-red)}
.ck118 .k18-ic{width:1.1rem;height:1.1rem;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ck118 .k18-tam.k18-sel{box-shadow:0 0 0 1.5px var(--k-ink),0 8px 16px -12px #18355155;transform:translateY(-2px)}
.ck118 .k18-tam .kw{font:500 1.02rem/1.2 "Libre Caslon Text",Caslon,Georgia,serif;overflow-wrap:anywhere}
.ck118 .k18-tam-p{font-size:.88rem;font-variant-numeric:tabular-nums}
.ck118 .k18-tam-e{display:inline-flex;align-items:center;gap:4px;font-size:.72rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--k-green)}
.ck118 .k18-tam.k18-off{opacity:.75}
.ck118 .k18-tam.k18-off .k18-tam-e{color:var(--k-dim)}
.ck118 .k18-tam.k18-tam-mas{border:1.5px dashed var(--k-rule2);box-shadow:none;background:none;place-content:center;color:var(--k-dim);font-weight:600}
.ck118 .k18-tam-mas .k18-mas{width:2.2rem;height:2.2rem;border-radius:50%;border:1.5px solid currentColor;display:grid;place-items:center;font-size:1.4rem;line-height:1}
.ck118 .k3-count{display:flex;flex-direction:column;min-height:0;height:100%;flex:1 1 auto;background:var(--k-bg);color:var(--k-ink)}
.ck118 .k3-count .k3-shelf-head{padding:0 0 10px}
.ck118 .k3-count .k3-shelf-body{flex:1 1 auto;overflow:auto;overscroll-behavior:contain;min-height:0;padding:6px 2px 12px}
.ck118 .k3-count .k3-crow[hidden]{display:none}
.ck118 .k3-count .k3-crow .k2-name{font-size:1rem}
.ck118 .k3-count .k3-step input{width:5ch;min-width:5ch}
.ck118 .k3-count .shelfFoot{display:flex;gap:8px;flex-wrap:wrap;align-items:center;position:sticky;bottom:0;z-index:2;padding:10px 0 0;background:var(--k-raised);border-top:1px solid var(--k-rule)}
.ck118 .k3-count .shelfFoot .ck-btn{flex:1 1 8rem}
@media(forced-colors:active){.ck118 .k18-tam,.ck118 .k3-cub,.ck118 .k18--photo-frame,.ck118 .k18-panel{border:1px solid CanvasText}}
`;
