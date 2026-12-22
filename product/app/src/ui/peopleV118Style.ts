// Personas del taller v1.18 (#654, P-134): tablero de grupos reales y ficha con permisos.
const S = '.buy117.people557.k118';

export const peopleV118Style: string = `
${S}{background:var(--k-bg,#fbf8f1);color:var(--k-ink,#183551);font-family:var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .wrap{width:100%;max-width:1100px;margin:0 auto;padding:20px 20px 40px;gap:16px}
${S} .head{gap:8px;border-bottom:1px solid var(--k-rule,#e1d9ca);padding-bottom:12px}
${S} .head h1{font:400 clamp(1.9rem,5vw,2.5rem)/1.08 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551);letter-spacing:-.01em}
${S} .back{min-height:48px;min-width:48px;padding:8px 4px;border:0;background:transparent;color:var(--k-link,#204766);font:600 .95rem/1.2 var(--k-sans,"Segoe UI",system-ui,sans-serif);text-align:left;cursor:pointer}
${S} .warn,${S} .notice{padding:10px 12px;border-left:2px solid var(--k-rule2,#8e8474);border-radius:0;background:transparent;color:var(--k-ink,#183551);font:400 .93rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .warn{border-left-color:var(--k-red,#972e31);color:var(--k-red,#972e31)}
${S} .notice{color:var(--k-green,#286048)}
${S} .k-peopleSummary{margin:0;font:400 .92rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173);font-variant-numeric:tabular-nums}
${S} .k-peopleBoard{gap:18px}
${S} .k-peopleGroups{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:20px;align-items:start;min-width:0}
${S} .k-peopleGroup{min-width:0;padding:14px 14px 8px;border:1px solid var(--k-rule,#e1d9ca);border-radius:var(--k-rCard,18px);background:var(--k-raised,#fffdf8);box-shadow:0 1px 1px rgb(60 40 10/.06),0 8px 16px -14px rgb(60 40 10/.35)}
${S} .k-peopleGroup>h2{display:flex;flex-wrap:wrap;align-items:baseline;gap:.4rem;margin:0 0 8px;padding:0 2px 8px;border-bottom:1px solid var(--k-rule,#e1d9ca);font:400 1.3rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)}
${S} .k-peopleCount{font:500 .86rem/1.2 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173);font-variant-numeric:tabular-nums}
${S} .rowButton{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;width:100%;min-height:60px;padding:10px 4px;border:0;border-bottom:1px solid var(--k-rule,#e1d9ca);border-radius:0;background:transparent;color:var(--k-ink,#183551);text-align:left;cursor:pointer;touch-action:manipulation}
${S} .rowButton:last-child{border-bottom:0}
${S} .rowButton:active{background:var(--k-hover,#f3ede2)}
${S} .k-peopleFace{flex:none;display:grid;place-items:center;width:42px;height:42px;border:1.5px solid var(--k-rule2,#8e8474);border-radius:50%;color:var(--k-ink,#183551);font:400 1rem/1 var(--k-serif,Georgia,serif)}
${S} .rowCopy{flex:1 1 10rem;min-width:0;display:grid;gap:2px}
${S} .rowCopy strong{font:400 1.13rem/1.25 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551);overflow-wrap:anywhere}
${S} .rowCopy small{font:400 .9rem/1.35 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173);overflow-wrap:anywhere}
${S} .next{flex:none;color:var(--k-dim,#516173);font:400 1.25rem/1 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .k-peopleHelp min-width:0;padding:0 2px;border-top:1px solid var(--k-rule,#e1d9ca)}
${S} .k-peopleHelp summary{display:flex;align-items:center;min-height:48px;list-style:none;cursor:pointer;font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-link,#204766)}
${S} .k-peopleHelp summary::-webkit-details-marker{display:none}
${S} .k-peopleHelp p{margin:0 0 10px;font:400 .93rem/1.5 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173);overflow-wrap:anywhere}
${S} .k-peopleDetail{gap:14px;min-width:0}
${S} .k-peopleDetail .head{padding-bottom:10px}
${S} .k-peopleDetail .stack{gap:14px}
${S} .k-peopleDetail section{padding:14px;border:1px solid var(--k-rule,#e1d9ca);border-radius:var(--k-rCard,18px);background:var(--k-raised,#fffdf8);min-width:0}
${S} .k-peopleDetail h2{font:400 1.35rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)}
${S} .k-peopleDetail p{font:400 .98rem/1.5 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551);overflow-wrap:anywhere}
${S} .k-peopleDetail small{font:400 .9rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)}
${S} .k-peoplePersonEmail{margin:0 0 6px;color:var(--k-dim,#516173)!important;overflow-wrap:anywhere}
${S} .switchRow{display:flex;align-items:center;justify-content:space-between;gap:14px;min-height:56px;padding:10px 0;border-top:1px solid var(--k-rule,#e1d9ca);font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)}
${S} .switchRow small{font-weight:400}
${S} .switchRow input{flex:none;width:24px;height:24px;accent-color:var(--k-ink,#183551)}
${S} .actionsStack{gap:10px}
${S} .btn{min-height:50px;padding:12px 18px;border:1px solid var(--k-ink,#183551);border-radius:var(--k-rBtn,14px);background:var(--k-fill,#183551);color:var(--k-fillInk,#fffef9);font:400 1.1rem/1.2 var(--k-serif,Georgia,serif);cursor:pointer}
${S} .btn:not(.light){box-shadow:var(--k-fillShadow,none)}
${S} .btn.light{background:transparent;color:var(--k-link,#204766);border-color:var(--k-edge,#778692)}
${S} .link.red{min-height:48px;padding:8px 0;border:0;background:transparent;color:var(--k-red,#972e31);font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);text-align:left;text-decoration:underline;text-underline-offset:.18em;cursor:pointer}
${S} .confirmDialog{width:min(92%,28rem);max-width:calc(100vw - 24px);padding:20px;border:1px solid var(--k-rule,#e1d9ca);border-radius:var(--k-rSheet,24px);background:var(--k-raised,#fffdf8);color:var(--k-ink,#183551)}
${S} .confirmDialog::backdrop{background:var(--k-scrim,#18283a6b)}
${S} .confirmDialog h2{margin:0 0 10px;font:400 1.4rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)}
${S} .confirmDialog p{margin:0 0 14px;line-height:1.5;color:var(--k-ink,#183551)}
${S} .dialogActions{display:flex;flex-wrap:wrap;gap:10px}
${S} .dialogActions .btn{flex:1 1 10rem}
${S} .btn.danger{background:var(--k-red,#972e31);border-color:var(--k-red,#972e31);color:var(--k-dangerInk,#fffef9)}
${S} :is(button,summary,input):focus-visible{outline:2px solid var(--k-sel,#95652a)!important;outline-offset:2px}
@media (max-width:620px){
  ${S} .wrap{padding:14px 14px 32px}
  ${S} .k-peopleGroups{grid-template-columns:minmax(0,1fr)}
}
@media (prefers-reduced-motion:reduce){
  ${S} *,${S} *::before,${S} *::after{animation:none!important;transition:none!important;transform:none!important}
}
html.still ${S} *,html.still ${S} *::before,html.still ${S} *::after{animation:none!important;transition:none!important;transform:none!important}
`;
