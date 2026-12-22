// Mi cuenta v1.18 (#654, P-134): gafete del taller, pase de invitada y acciones.
const S = '.buy117.account117.k118';

export const accountV118Style: string = `
${S}{background:var(--k-bg,#fbf8f1);color:var(--k-ink,#183551);font-family:var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .wrap{width:min(100%,720px);padding:20px 20px 44px;gap:18px}
${S} .head{gap:10px;border-bottom:0;min-height:48px}
${S} .head h1{font:400 clamp(1.9rem,5vw,2.5rem)/1.08 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551);letter-spacing:-.01em}
${S} .link.back{min-height:48px;min-width:48px;padding:6px 4px;border:0;background:transparent;color:var(--k-link,#204766);font:600 .95rem/1.2 var(--k-sans,"Segoe UI",system-ui,sans-serif);white-space:nowrap;flex:none}
${S} .accountPanel{padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;gap:18px}
${S} .k14-gafete-w{position:relative;display:flex;justify-content:center;padding-top:22px;min-width:0}
${S} .k14-cinta{position:absolute;top:0;left:50%;width:18px;height:34px;margin-left:-9px;background:linear-gradient(90deg,#c9a227,#8a6a3e 50%,#c9a227);clip-path:polygon(0 0,100% 0,100% 100%,50% 80%,0 100%);opacity:.9}
${S} .k14-clip{position:absolute;top:24px;left:50%;width:30px;height:22px;margin-left:-15px;border:2px solid var(--k-rule2,#8e8474);border-radius:7px;background:var(--k-bg,#fbf8f1);z-index:1}
${S} .k14-gafete{position:relative;display:flex;flex-direction:column;align-items:center;gap:8px;width:min(100%,380px);padding:32px 20px 20px;border:1px solid var(--k-rule,#e1d9ca);border-radius:18px;background:var(--k-raisedImg,linear-gradient(108deg,#fff5df,#fffdf8 38%,#fffefa 65%,#edf4f7));box-shadow:0 2px 4px #17365514,0 12px 24px -18px #17365570;text-align:center;min-width:0}
${S} .k14-g-taller{margin:0;font:500 .78rem/1.2 var(--k-sans,"Segoe UI",system-ui,sans-serif);letter-spacing:0;text-transform:none;color:var(--k-dim,#516173)}
${S} .k14-g-foto{position:relative;display:grid;place-items:center;width:96px;height:96px;margin:4px 0;border-radius:50%;background:var(--k-hover,#f3ede2);color:var(--k-ink,#183551);font:400 2.25rem/1 var(--k-serif,Georgia,serif);box-shadow:inset 0 0 0 1px var(--k-rule,#e1d9ca)}
${S} .k14-g-foto img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
${S} .k14-g-foto .k14-g-person{position:relative;inset:auto;width:48%;height:48%}
${S} .k14-g-foto svg:not(.k14-g-person){position:absolute;inset:-4px;width:calc(100% + 8px);height:calc(100% + 8px);pointer-events:none}
${S} .k14-g-foto svg:not(.k14-g-person) path{fill:none;stroke:var(--k-rule2,#8e8474);stroke-width:1.4;stroke-linecap:round}
${S} .k14-g-n{margin:0;font:400 clamp(1.5rem,4vw,1.9rem)/1.15 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551);overflow-wrap:anywhere}
${S} .k14-rol{font:600 .86rem/1.2 var(--k-sans,"Segoe UI",system-ui,sans-serif);letter-spacing:0;text-transform:none;color:var(--k-gold,#805110)}
${S} .k14-rol-inv{color:var(--k-dim,#516173)}
${S} .k14-g-txt,.k14-g-bio{margin:0;font:400 .95rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551);overflow-wrap:anywhere}
${S} .k14-g-bio{color:var(--k-dim,#516173);white-space:pre-wrap}
${S} .k-accountActions{display:grid;gap:0;border-top:1px solid var(--k-rule,#e1d9ca);padding-top:4px}
${S} .k-accountActions .btn{min-height:52px;border:1px solid var(--k-ink,#183551);border-radius:var(--k-rBtn,14px);background:var(--k-fill,#183551);color:var(--k-fillInk,#fffef9);font:400 1.1rem/1.2 var(--k-serif,Georgia,serif)}
${S} .k-accountActions .btn.light{background:transparent;color:var(--k-link,#204766);border-color:var(--k-edge,#778692)}
${S} .accountActions{display:grid;gap:0;border-top:1px solid var(--k-rule,#e1d9ca)}
${S} .accountDanger{display:grid;gap:0;margin-top:4px;border-top:1px solid var(--k-rule,#e1d9ca)}
${S} .accountRow{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;width:100%;min-height:58px;padding:10px 4px;border:0;border-bottom:1px solid var(--k-rule,#e1d9ca);border-radius:0;background:transparent;color:var(--k-ink,#183551);font:600 .96rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);text-align:left;cursor:pointer;touch-action:manipulation}
${S} .accountRow:last-child{border-bottom:0}
${S} .accountRow:active{background:var(--k-hover,#f3ede2)}
${S} .accountRow .k-accountRowIcon{flex:none;display:grid;place-items:center;width:32px;height:32px;border:1.5px solid var(--k-rule2,#8e8474);border-radius:50%;color:var(--k-ink,#183551)}
${S} .accountRow .k-accountRowCopy{flex:1 1 10rem;min-width:0;display:grid;gap:1px}
${S} .accountRow .k-accountRowCopy>span{font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)}
${S} .accountRow .k-accountRowCopy>small{display:block;font:400 .86rem/1.35 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)}
${S} .accountRow .k-accountRowNext{flex:none;margin-left:auto;color:var(--k-dim,#516173);font:400 1.2rem/1 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .accountRow.danger{color:var(--k-red,#972e31)}
${S} .permissions{padding:0;border:0;border-top:1px solid var(--k-rule,#e1d9ca);border-radius:0;background:transparent}
${S} .permissions summary{min-height:48px;padding:8px 4px;font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-link,#204766);cursor:pointer}
${S} .permissions p{margin:0 4px 8px;font:400 .93rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173);overflow-wrap:anywhere}
${S} .accountRights{margin:0;font:400 .93rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)}
${S} .accountProfileState{padding:16px;border:1px solid var(--k-rule,#e1d9ca);border-radius:var(--k-rCard,18px);background:var(--k-raised,#fffdf8)}
${S} .accountProfileState h2{font:400 1.45rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551);margin:0}
${S} .accountProfileState p{margin:0;font:400 .95rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)}
${S} .accountHint{font:400 .86rem/1.35 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)}
${S} .warn{margin:0;padding:10px 12px;border:0;border-left:2px solid var(--k-red,#972e31);border-radius:0;background:transparent;color:var(--k-red,#972e31);font:400 .93rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .notice117.good{margin:0;padding:10px 12px;border:0;border-left:2px solid var(--k-green,#286048);border-radius:0;background:transparent;color:var(--k-green,#286048);font:400 .93rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .sheetBusy{margin:0;color:var(--k-dim,#516173);font:600 .93rem/1.4 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .photoButtons{display:flex;flex-wrap:wrap;gap:10px}
${S} .link{min-height:48px;padding:8px 2px;border:0;background:transparent;color:var(--k-link,#204766);font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);text-decoration:underline;text-underline-offset:.18em;cursor:pointer}
${S} :is(button,a,summary,input,textarea):focus-visible{outline:2px solid var(--k-sel,#95652a)!important;outline-offset:2px}
${S} button:disabled{opacity:.55;cursor:not-allowed}
/* Hojas de cuenta v1.18 */
.sheetBackdrop117 .sheet117{border:1px solid var(--k-rule,#e1d9ca);border-radius:var(--k-rSheet,24px);background:var(--k-raised,#fffdf8);color:var(--k-ink,#183551);font-family:var(--k-sans,"Segoe UI",system-ui,sans-serif)}
.sheetBackdrop117::backdrop{background:var(--k-scrim,#18283a6b)}
.sheetBackdrop117 .sheetHead117 h2{font:400 1.5rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)}
.sheetBackdrop117 .close117{min-width:48px;min-height:48px;border-color:var(--k-rule,#e1d9ca);background:transparent;color:var(--k-ink,#183551)}
.sheetBackdrop117 .field117{font:600 .9rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)}
.sheetBackdrop117 .field117 input,.sheetBackdrop117 .field117 textarea{border:0;border-bottom:1.5px solid var(--k-edge,#778692);border-radius:0;background:transparent;color:var(--k-ink,#183551);font:400 1rem/1.35 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
.sheetBackdrop117 .field117 input:focus,.sheetBackdrop117 .field117 textarea:focus{border-bottom-color:var(--k-ink,#183551);outline:2px solid var(--k-sel,#95652a);outline-offset:2px}
.sheetBackdrop117 .sheetFoot117 .btn{min-height:50px;border-radius:var(--k-rBtn,14px);border-color:var(--k-ink,#183551);background:var(--k-fill,#183551);color:var(--k-fillInk,#fffef9);font:400 1.1rem/1.2 var(--k-serif,Georgia,serif)}
.sheetBackdrop117 .sheetFoot117 .btn.light{background:transparent;color:var(--k-link,#204766);border-color:var(--k-edge,#778692)}
.sheetBackdrop117 .sheetFoot117 .btn.danger{background:var(--k-red,#972e31);border-color:var(--k-red,#972e31);color:var(--k-dangerInk,#fffef9)}
.sheetBackdrop117 .fieldError,.sheetBackdrop117 .warn{color:var(--k-red,#972e31);border-left-color:var(--k-red,#972e31)}
.sheetBackdrop117 .photoPreview117{background:var(--k-hover,#f3ede2);color:var(--k-ink,#183551);font-family:var(--k-serif,Georgia,serif)}
@media (max-width:560px){
  ${S} .wrap{padding:14px 14px 32px}
  ${S} .k14-gafete{padding:30px 14px 18px}
}
@media (prefers-reduced-motion:reduce){
  ${S} *,${S} *::before,${S} *::after{animation:none!important;transition:none!important;transform:none!important}
}
html.still ${S} *,html.still ${S} *::before,html.still ${S} *::after{animation:none!important;transition:none!important;transform:none!important}
html.night ${S} .k14-gafete{background:var(--k-raisedImg,linear-gradient(115deg,#263946,#202e39 66%,#302f31))}
html.night ${S} .k14-cinta{background:linear-gradient(90deg,#f0c66b,#8a6a3e 50%,#f0c66b)}
`;
