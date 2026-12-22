// Client surface v1.18 (#645). Uses kit tokens from themeStyle117/kitWeb; every layout may reflow at 200%.
const S = '.answer117.people117.k118';

export const clientV118Style: string = `
${S}{box-sizing:border-box;max-width:100%;background:var(--k-bg,#fbf8f1);color:var(--k-ink,#183551);font-family:var(--k-sans,"Segoe UI",system-ui,sans-serif);overflow-x:visible}
${S} *,${S} *::before,${S} *::after{box-sizing:border-box}
${S} .wrap{width:100%;max-width:1240px;margin:0 auto;padding:20px;min-width:0}
${S} .k2-profile,${S} .k2-listPane,${S} .k2-head,.k2-title{min-width:0;max-width:100%;overflow-wrap:normal;word-break:normal}
${S} .k2-top{position:sticky;top:0;z-index:4;margin:0 -1rem;padding:.25rem 1rem .55rem;background:transparent;transition:background-color var(--t-ui,180ms) var(--ease-out,cubic-bezier(.2,.8,.2,1)),box-shadow var(--t-ui,180ms) var(--ease-out,cubic-bezier(.2,.8,.2,1))}
${S} .k2-top.k2-stuck{background:var(--k-bg,#fbf8f1);box-shadow:0 1px 0 var(--k-rule,#e1d9ca)}
${S} .k2-title{align-items:center;gap:.5rem;flex-wrap:wrap}
${S} .k2-title h1,${S} .k2-title h2,${S} .k2-head h1{margin:0;font:400 clamp(1.9rem,5vw,2.4rem)/1.1 var(--k-serif,Georgia,serif);letter-spacing:-.01em;color:var(--k-ink,#183551);overflow-wrap:break-word}
${S} .k2-titleActions{display:inline-flex;flex-wrap:wrap;align-items:center;gap:.25rem;margin:0;padding:0;border:0;background:transparent;position:static;width:auto;max-width:100%}
${S} .k2-new{min-height:48px;min-width:48px;padding:.35rem .25rem;font-weight:600;color:var(--k-link,#204766)!important;text-decoration:none;border:0;background:transparent;cursor:pointer;white-space:normal}
${S} .k2-search{box-sizing:border-box;width:100%;min-height:48px;margin-top:.25rem;padding:.55rem .25rem .55rem 2rem;border:0;border-bottom:1.5px solid var(--k-edge,#778692);border-radius:0;background:transparent!important;color:var(--k-ink,#183551)!important;font:400 1rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .k2-searchWrap{position:relative;display:flex;align-items:center;width:100%;min-width:0}
${S} .k2-searchIcon{position:absolute;left:.15rem;top:50%;width:1.2rem;height:1.2rem;margin-top:-.6rem;color:var(--k-dim,#516173);pointer-events:none}
${S} .k2-results{position:relative;margin-top:2rem;padding:.85rem .7rem .7rem;border-radius:0 10px 10px 10px;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.6' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5  0 0 0 0 .38  0 0 0 0 .15  0 0 0 .16 -.04'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E"),#efdfb8;box-shadow:inset 0 1px 0 rgb(255 255 255/.45),0 1px 1px rgb(0 0 0/.08),0 14px 24px -18px rgb(90 65 20/.55);min-width:0;max-width:100%;color:#3d2d17}
${S} .k2-folderTab{position:absolute;left:0;top:-1.55rem;height:1.6rem;padding:0 1.2rem;border-radius:10px 10px 0 0;background:#efdfb8;font:italic 500 .95rem/1.65rem var(--k-serif,Georgia,serif);color:#6b4f22;box-shadow:inset 0 1px 0 rgb(255 255 255/.45)}
${S} .k2-resultsPicker{margin-top:.75rem;padding-top:.6rem}
${S} .k2-resultsPicker .k2-folderTab{display:none}
${S} .k2-results .k2-row{margin:0 0 .4rem;padding:.65rem .65rem;border:0!important;border-top:2px solid rgb(196 92 92/.38)!important;border-bottom:0!important;border-radius:5px;background:#fffdf7!important;box-shadow:0 1px 1px rgb(0 0 0/.08),0 5px 9px -7px rgb(60 40 10/.45)}
${S} .k2-results .k2-row:active{background:#f6ecd8!important}
${S} .k2-results .k2-grp,${S} .k2-results .k2-cnt,${S} .k2-results .k2-empty,${S} .k2-results .k2-none,${S} .k2-results .msg{color:#6b4f22!important}
${S} .k2-results .k2-empty p,${S} .k2-results .msg{color:#6b4f22!important}
html.night ${S} .k2-results{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='f'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.6' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5  0 0 0 0 .38  0 0 0 0 .15  0 0 0 .16 -.04'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23f)'/%3E%3C/svg%3E"),#3a3122;color:#e3cfa6}
html.night ${S} .k2-folderTab{background:#3a3122;color:#e3cfa6}
html.night ${S} .k2-results .k2-row{background:#26313b!important;border-top-color:rgb(255 140 140/.3)!important}
html.night ${S} .k2-results .k2-row:active{background:#304452!important}
html.night ${S} .k2-results .k2-grp,html.night ${S} .k2-results .k2-cnt,html.night ${S} .k2-results .k2-empty,html.night ${S} .k2-results .k2-empty p,html.night ${S} .k2-results .msg{color:#e3cfa6!important}
${S} .k2-listPane{min-width:0;max-width:100%}
${S} .k2-list{display:grid;min-width:0;max-width:100%}
${S} .k2-grp{display:flex;align-items:baseline;gap:.45rem;margin:1.1rem 0 .1rem;font:600 .8rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);letter-spacing:.06em;text-transform:uppercase;color:var(--k-dim,#516173)!important}
${S} .k2-cnt{font-weight:500;letter-spacing:0;color:var(--k-dim,#516173)!important;font-variant-numeric:tabular-nums}
${S} .k2-row{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem .85rem;width:100%;max-width:100%;min-width:0;min-height:4rem;padding:.6rem 0;border:0;border-bottom:1px solid var(--k-rule,#e1d9ca);border-radius:0;background:none;color:var(--k-ink,#183551)!important;text-align:left;font:inherit;cursor:pointer;touch-action:manipulation;white-space:normal;overflow-wrap:normal;word-break:normal}
${S} .k2-row:active{background:var(--k-hover,#f3ede2)}
${S} .k2-row:focus-visible,${S} button:focus-visible,${S} summary:focus-visible,${S} input:focus-visible,${S} select:focus-visible,${S} textarea:focus-visible{outline:2px solid var(--k-sel,#95652a)!important;outline-offset:2px}
${S} .k2-row.k2-static,${S} .k2-row.k2-static:active{cursor:default;background:none}
${S} .k2-mid{flex:1 1 6rem;min-width:0;display:grid;gap:.15rem}
${S} .k2-name{font:400 1.18rem/1.25 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)!important;overflow-wrap:break-word}
${S} .k2-mid small,${S} .k2-end small{font:400 .9rem/1.35 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)!important;overflow-wrap:normal}
${S} .k2-folio{font-variant-numeric:tabular-nums;opacity:.86;white-space:nowrap}
${S} .k2-end{display:flex;flex-direction:column;align-items:flex-end;justify-content:center;gap:.15rem;text-align:right;flex:0 0 auto;max-width:100%;min-width:0;margin-left:auto}
${S} .k2-when{font:600 .95rem/1.2 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)!important;white-space:nowrap}
${S} .k2-when.late,${S} .k2-late,${S} .k11-tarde{color:var(--k-red,#972e31)!important}
${S} .k2-due{color:var(--k-gold,#805110)!important;font-weight:600;white-space:nowrap}
${S} .k2-due b{font:400 1.05rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-gold,#805110)!important;font-variant-numeric:tabular-nums;white-space:nowrap}
${S} .k2-paid{color:var(--k-green,#286048)!important;white-space:nowrap}
${S} .k2-price{font:400 1.1rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)!important;font-variant-numeric:tabular-nums;white-space:nowrap}
${S} .k2-st{display:inline-block;font-weight:600;white-space:nowrap}
${S} .k2-ap{color:#7a5a12!important}${S} .k2-arm{color:#1f5f8f!important}${S} .k2-listo{color:var(--k-green,#286048)!important}${S} .k2-cam{color:#6b4a8f!important}${S} .k2-ent,${S} .k2-can{color:var(--k-dim,#516173)!important}
html.night ${S} .k2-ap{color:var(--k-gold,#efc17b)!important}html.night ${S} .k2-arm{color:#a9c9f2!important}html.night ${S} .k2-cam{color:#d3b4f5!important}
${S} .k2-face{position:relative;flex:none;display:grid;place-items:center;width:2.9rem;height:2.9rem;color:var(--k-ink,#183551)!important}
${S} .k2-face.big{width:4.4rem;height:4.4rem}
${S} .k2-face img{width:86%;height:86%;border-radius:50%;object-fit:cover}
${S} .k2-ini{font:400 1.02rem/1 var(--k-serif,Georgia,serif);letter-spacing:.02em}
${S} .k2-face.big .k2-ini{font-size:1.5rem}
${S} .k2-ring{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
${S} .k2-ring path{fill:none;stroke:var(--k-rule2,#8e8474)!important;stroke-width:1.3;stroke-linecap:round;vector-effect:non-scaling-stroke}
${S} .k2-gift{display:inline-block;margin-left:.5rem;font:600 .78rem/1 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-gold,#805110)!important;letter-spacing:.02em;vertical-align:.18em}
${S} .k2-warn{display:flex;align-items:center;gap:.75rem;width:100%;min-height:3.5rem;margin:.25rem 0 .5rem;padding:.6rem 0;border:0;border-bottom:1px solid var(--k-rule,#e1d9ca);background:none;color:var(--k-ink,#183551)!important;text-align:left;font:inherit;cursor:pointer;white-space:normal}
${S} .k2-warn>span{flex:1;display:grid;gap:.1rem;min-width:0}
${S} .k2-warn b{font:600 .98rem var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .k2-warn small{font:400 .88rem var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)!important}
${S} .k2-suggestion{display:flex;align-items:center;width:100%;min-height:48px;padding:.5rem 0 .5rem .9rem;border:0;border-left:4px solid var(--k-sel,#95652a);border-radius:0;background:transparent;color:var(--k-link,#204766)!important;font:600 .92rem/1.35 var(--k-sans,"Segoe UI",system-ui,sans-serif);text-align:left;text-decoration:underline;text-underline-offset:.18em;cursor:pointer;white-space:normal;overflow-wrap:break-word}
${S} .k2-empty{display:grid;gap:.25rem;padding:.75rem 0;color:var(--k-dim,#516173)!important}
${S} .k2-empty p{margin:0}
${S} .k2-head{display:flex;flex-direction:column;align-items:stretch;gap:.35rem;margin:.25rem 0 .35rem;padding:0;background:none;border:0;box-shadow:none;position:static;min-width:0}
${S} .k2-headTop{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.25rem .5rem;width:100%;min-width:0}
${S} .k2-headActions{display:flex;align-items:center;gap:.25rem;margin-left:auto;min-width:0}
${S} .k2-id{display:flex;flex-wrap:wrap;align-items:center;gap:.75rem 1rem;width:100%;min-width:0}
${S} .k2-hd{flex:1 1 12rem;min-width:0}
${S} .k2-sub{margin:.2rem 0 0;font:400 .95rem var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)!important;overflow-wrap:normal;word-break:normal}
${S} .k2-back,${S} .k2-edit{display:inline-flex;align-items:center;min-height:48px;padding:0 .25rem;border:0!important;background:transparent!important;color:var(--k-link,#204766)!important;font:600 .95rem/1.2 var(--k-sans,"Segoe UI",system-ui,sans-serif);text-decoration:none;cursor:pointer;box-shadow:none!important}
${S} .k2-edit{text-decoration:underline;text-underline-offset:.18em}
${S} .k2-hidden{display:none!important}
${S} .k2-more{display:inline-grid;place-items:center;width:48px;height:48px;min-width:48px;min-height:48px;padding:0;border:1px solid var(--k-edge,#778692);border-radius:50%;background:transparent;color:var(--k-ink,#183551)!important;font:700 1rem/1 var(--k-sans,"Segoe UI",system-ui,sans-serif);cursor:pointer}
${S} .k2-facts{margin:.35rem 0 .2rem;font:400 .92rem/1.4 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)!important;font-variant-numeric:tabular-nums}
${S} .k2-credit{display:flex;flex-wrap:wrap;align-items:baseline;gap:.15rem .45rem;margin:.6rem 0 0;padding:.55rem 0;border-top:1px solid var(--k-rule,#e1d9ca);border-bottom:1px solid var(--k-rule,#e1d9ca);font:600 .95rem var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)!important}
${S} .k2-credit b{font:400 1.2rem var(--k-serif,Georgia,serif);color:var(--k-green,#286048)!important;white-space:nowrap}
${S} .k2-credit small{flex-basis:100%;font:400 .86rem var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)!important}
${S} .k2-note{margin:.6rem 0 0;padding:.55rem .75rem;border-left:2px solid var(--k-rule2,#8e8474);font:400 .95rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)!important;background:none;overflow-wrap:break-word;word-break:normal}
${S} .k2-lbl{display:block;font:600 .74rem var(--k-sans,"Segoe UI",system-ui,sans-serif);letter-spacing:.06em;text-transform:uppercase;color:var(--k-dim,#516173)!important;margin-bottom:.15rem}
${S} .k2-acts{display:grid;gap:.25rem;margin:1rem 0 .5rem;min-width:0}
${S} .k2-acts .btn{width:100%;min-height:56px;font-size:1.15rem;white-space:normal}
${S} .k2-acts .k2-primary{font:400 1.35rem/1.2 var(--k-serif,Georgia,serif)!important;letter-spacing:.01em}
${S} .k2-contact{justify-self:center;min-height:48px;font-weight:600;border:0;background:transparent;color:var(--k-link,#204766)!important;text-decoration:none}
${S} .k2-sec{margin-top:1.5rem;min-width:0}
${S} .k2-sec>h2{display:flex;flex-wrap:wrap;align-items:baseline;gap:.5rem;margin:0 0 .1rem;font:400 1.45rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)!important}
${S} .k2-sub2{margin:1rem 0 0;font:600 .8rem var(--k-sans,"Segoe UI",system-ui,sans-serif);letter-spacing:.06em;text-transform:uppercase;color:var(--k-dim,#516173)!important}
${S} .k2-none{margin:.5rem 0;color:var(--k-dim,#516173)!important}
${S} .k2-ph{flex:none;width:2.9rem;height:3.6rem;border-radius:1.45rem 1.45rem .35rem .35rem;background:var(--k-hover,#f3ede2);box-shadow:inset 0 0 0 1px var(--k-rule,#e1d9ca)}
${S} .k2-static{border-bottom:1px solid var(--k-rule,#e1d9ca)}
${S} .k2-actionsBody,${S} .k-clubRulesBody{display:grid;gap:.75rem;min-width:0;padding:1.25rem}
${S} .k2-actionsBody h2,${S} .k-clubRulesBody h2{margin:0;font:400 1.5rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)!important}
${S} .k2-actionsWho{display:flex;flex-wrap:wrap;align-items:center;gap:.9rem;min-width:0}
${S} .k2-actionsWho>div{display:grid;gap:.15rem;min-width:0;flex:1 1 10rem}
${S} .k2-actionsWho small{font:400 .9rem/1.35 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)!important}
${S} .k2-binAction{justify-self:start;min-height:48px;color:var(--k-red,#972e31)!important;border-top:1px solid var(--k-rule,#e1d9ca);width:100%;text-align:left;padding-top:.5rem}
${S} .k2-profile .btn.light,${S} .k2-actionsDialog .btn.light{background:transparent!important;border-color:var(--k-edge,#778692)!important;color:var(--k-link,#204766)!important}
${S} .k2-profile .btn:not(.light),${S} .k2-actionsDialog .btn:not(.light){background:var(--k-fill,#183551)!important;color:var(--k-fillInk,#fffef9)!important;border-color:transparent!important;box-shadow:var(--k-fillShadow,none)}
${S} .k12-split{display:grid;grid-template-columns:minmax(260px,360px) minmax(0,1fr);gap:2rem;align-items:start;width:100%;min-width:0}
${S} .k12-lista{position:sticky;top:1rem;max-height:calc(100vh - 2rem);max-height:calc(100dvh - 2rem);overflow:auto;overscroll-behavior:contain;padding:0 1rem 1.5rem 0;margin-left:-.25rem;scrollbar-gutter:stable;min-width:0}
${S} .k12-ficha{min-width:0;min-height:calc(100vh - 8rem);padding:0 0 3rem 2rem;border-left:1px solid var(--k-rule,#e1d9ca)}
${S} .k12-nada{display:grid;place-items:center;text-align:center}
${S} .k12-nada-in{max-width:20rem;margin-top:-4rem;color:var(--k-dim,#516173)!important}
${S} .k12-nada-t{margin:0 0 .25rem;font:400 1.5rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)!important}
${S} .k12-lista .k2-row[aria-current]{position:relative}
${S} .k12-lista .k2-row[aria-current]::before{content:"★";position:absolute;left:-.9rem;top:50%;transform:translateY(-50%);font-size:.9rem;color:var(--k-sel,#95652a)!important}
${S} .k12-lista .k2-row[aria-current] .k2-name{text-decoration:underline;text-decoration-color:var(--k-sel,#95652a);text-decoration-thickness:1.5px;text-underline-offset:.18em}
${S} .k-club{position:relative;margin:.75rem 0 1rem;padding:.9rem 1rem .8rem;border:1px solid var(--k-rule,#d8c9a8)!important;border-left:4px solid var(--k-sel,#95652a)!important;border-radius:4px;background:linear-gradient(180deg,rgb(255 255 255/.55),rgb(239 223 184/.35)),var(--k-raised,#fffdf8)!important;box-shadow:0 1px 1px rgb(60 40 10/.12),0 6px 12px -10px rgb(60 40 10/.45);color:var(--k-ink,#183551)!important;min-width:0}
html.night ${S} .k-club{background:linear-gradient(180deg,rgb(255 255 255/.03),rgb(0 0 0/.12)),#2e2719!important;border-color:#6b5b3f!important}
${S} .k-clubHead{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.5rem}
${S} .k-clubHead h2{display:flex;align-items:center;gap:.45rem;margin:0;font:600 1rem/1.2 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)!important;flex-wrap:wrap;min-width:0}
${S} .k-clubQ{display:inline-grid;place-items:center;width:48px;height:48px;min-width:48px;min-height:48px;padding:0;border:0;background:none;color:var(--k-dim,#516173)!important;cursor:pointer;position:relative;flex:none;margin:-.5rem -.6rem}
${S} .k-clubQMark{display:inline-grid;place-items:center;width:1.75rem;height:1.75rem;border:1.5px solid currentColor;border-radius:50%;font:700 .85rem/1 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .k-clubCount{font:500 .9rem var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)!important;font-variant-numeric:tabular-nums}
${S} .k-clubReady{color:var(--k-gold,#805110)!important;font-weight:600}
${S} .k-clubDots{display:inline-flex;flex-wrap:wrap;gap:.35rem;margin:.5rem 0}
${S} .k-clubDots i{width:.6rem;height:.6rem;border-radius:50%;border:1.3px solid var(--k-rule2,#8e8474)}
${S} .k-clubDots i.on{background:var(--k-sel,#95652a);border-color:var(--k-sel,#95652a)}
${S} .k-clubLead,${S} .k-clubProgress{margin:.25rem 0;color:var(--k-ink,#183551)!important}
${S} .k-clubReward{width:100%;min-height:56px;display:inline-flex;align-items:center;justify-content:center;gap:.4rem;white-space:normal}
${S} .k-clubReward svg{width:1.4rem;height:1.4rem;flex:none}
${S} .k-clubGift{display:flex;flex-wrap:wrap;align-items:center;gap:.75rem;padding:.5rem 0;border-top:1px solid var(--k-rule,#e1d9ca)}
${S} .k-clubGiftText{display:grid;gap:.15rem;flex:1 1 10rem;min-width:0}
${S} .k-clubGiftText span{font:600 .95rem var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)!important}
${S} .k-clubGiftText small{color:var(--k-dim,#516173)!important}
${S} .k-clubUndo{min-height:48px;color:var(--k-link,#204766)!important;border:0;background:transparent;text-decoration:underline;cursor:pointer}
${S} .k-clubDetails{margin-top:.25rem}
${S} .k-clubDetails>summary{display:flex;align-items:center;min-height:48px;cursor:pointer;font:600 .95rem var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-link,#204766)!important}
${S} .k-clubDetailCount{margin:.25rem 0;font:600 .82rem var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)!important}
${S} .k-clubRows{display:grid;gap:.45rem}
${S} .k-clubRow{display:grid;gap:.1rem;padding:.35rem 0;border-top:1px solid var(--k-rule,#e1d9ca);min-width:0}
${S} .k-clubRow span{font:400 1rem var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)!important}
${S} .k-clubRow small{font:400 .86rem var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)!important}
${S} .k-clubEmpty{margin:.25rem 0;color:var(--k-dim,#516173)!important;font-style:italic}
${S} .k-clubRules{width:min(92%,24rem)}
${S} .k-clubRuleList{list-style:none;margin:.2rem 0;padding:0;display:grid;gap:.6rem}
${S} .k-clubRuleList li{display:grid;grid-template-columns:1.4rem 1fr;gap:.5rem;align-items:start;color:var(--k-ink,#183551)!important}
${S} .k-clubRuleList li>span{color:var(--k-gold,#805110)!important}
${S} .k-clubWindow{margin:0;padding-top:.7rem;border-top:1px dashed var(--k-rule,#e1d9ca);color:var(--k-dim,#516173)!important;font-size:.92rem}
${S} .k-reward{min-width:0;max-width:100%;display:grid;gap:1rem}
${S} .k-reward h1{margin:0;font:400 clamp(1.9rem,5vw,2.5rem)/1.1 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)!important}
${S} .k-rewardTag{display:inline-flex;align-items:center;min-height:0;padding:.25rem .55rem;border:0;border-left:2px solid var(--k-gold,#805110);border-radius:0;background:none;color:var(--k-gold,#805110)!important;font:600 .82rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);white-space:normal}
${S} .k-rewardGarden,${S} .k-rewardForm{padding:1rem;border:1px solid var(--k-rule,#e1d9ca);border-radius:var(--k-rCard,18px);background:var(--k-raised,#fffdf8)!important;min-width:0}
${S} .k-rewardGarden h2,${S} .k-rewardForm h2{margin:0;font:400 1.4rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)!important}
${S} .k-rewardForm label{display:flex;flex-direction:column;gap:.35rem;font:600 .9rem var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)!important}
${S} .k-rewardForm :is(input,textarea){box-sizing:border-box;width:100%;min-height:48px;padding:.6rem .75rem;border:1px solid var(--k-edge,#778692);border-radius:var(--k-rCtl,10px);background:var(--k-field,#fffdf7)!important;color:var(--k-ink,#183551)!important;font:400 1rem var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .k-rewardForm textarea{min-height:6rem;resize:vertical}
${S} .k-rewardOk{color:var(--k-green,#286048)!important;font-weight:600}
${S} .k-reward .actions{display:flex;flex-wrap:wrap;gap:.5rem}
${S} .k-reward .actions .btn{flex:1 1 10rem;min-height:48px;white-space:normal;overflow-wrap:normal;word-break:normal}
${S} .blooms{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px}
${S} .bud{box-sizing:border-box;border-radius:50%;aspect-ratio:1;margin:auto;width:min(100%,74px);display:grid;place-items:center;font:1rem Georgia,serif;border:1px dashed var(--k-rule2,#8e8474);color:var(--k-gold,#805110)!important}
${S} .bud.bloom{background:var(--k-fill,#183551);border:0;color:var(--k-fillInk,#ffde99)!important}
${S} .bloom svg{width:68%;height:auto}
${S} .clientForm{display:flex;flex-direction:column;gap:14px;min-width:0;max-width:100%;min-height:0;padding:1.25rem}
${S} .clientForm label{display:flex;flex-direction:column;gap:6px;font:600 .9rem var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)!important}
${S} .clientForm :is(input,select,textarea){box-sizing:border-box;width:100%;max-width:100%;min-height:48px;padding:.6rem .75rem;border:1px solid var(--k-edge,#778692);border-radius:var(--k-rCtl,10px);background:var(--k-field,#fffdf7)!important;color:var(--k-ink,#183551)!important;font:400 1rem/1.35 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} dialog.clientDialog{max-width:calc(100vw - 24px);border:1px solid var(--k-rule,#e1d9ca)!important;border-radius:var(--k-rSheet,24px);background:var(--k-raised,#fffdf8)!important;color:var(--k-ink,#183551)!important}
${S} dialog.clientDialog::backdrop{background:var(--k-scrim,#18283a6b)}
${S} .clientProfilesStatus{color:var(--k-dim,#516173)!important}
${S} .clientSuggestion{color:var(--k-link,#204766)!important}
${S} .actions{max-width:100%}
${S} .actions>*{min-width:0}
${S} .clientPhotoAction,${S} .clientPhotoUndo,${S} .clientPhotoStatus,${S} .fieldError{color:var(--k-ink,#183551)!important}
${S} .clientPhotoUndo::before{content:"";display:none}
${S} .maca-reunify117{color:var(--k-ink,#183551);max-width:100%;min-width:0}
${S} .maca-reunify117 :is(h1,h2,h3,p,small,b,button,summary,span,dt,dd){max-width:100%;min-width:0;white-space:normal;overflow-wrap:break-word}
@media (max-width:1099px){
  ${S} .k12-split{display:block}
  ${S} .k12-lista{position:static;max-height:none;overflow:visible;padding:0;margin:0}
  ${S} .k12-ficha{border:0;padding:0;min-height:0}
}
@media (max-width:68em){
  ${S} .k12-split{display:block}
  ${S} .k12-lista{position:static;max-height:none;overflow:visible;padding:0;margin:0}
  ${S} .k12-ficha{border:0;padding:0;min-height:0}
}
@media (max-width:620px){
  ${S} .wrap{padding:12px}
  ${S} .blooms{gap:4px}
}
@media (prefers-reduced-motion:reduce){
  ${S} *{animation:none!important;transition:none!important;scroll-behavior:auto!important;transform:none!important}
  ${S} .k12-lista .k2-row[aria-current]::before{transform:none!important;top:.75rem}
}
html.still ${S} *,html.still ${S} *::before,html.still ${S} *::after{animation:none!important;transition:none!important;transform:none!important}
html.still ${S} .k12-lista .k2-row[aria-current]::before{transform:none!important;top:.75rem}
`;
