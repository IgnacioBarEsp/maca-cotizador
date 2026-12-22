// Ayuda y recorrido v1.18 (#654, P-134): hojitas de preguntas, hojas de respuesta y diagnóstico.
const S = '.buy117.help562.k118';

export const helpV118Style: string = `
${S}{background:var(--k-bg,#fbf8f1);color:var(--k-ink,#183551);font-family:var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .wrap{width:100%;max-width:820px;margin:0 auto;padding:20px 20px 44px;gap:20px}
${S} .head{gap:10px;border-bottom:0}
${S} .head h1{font:400 clamp(1.9rem,5vw,2.5rem)/1.08 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551);letter-spacing:-.01em}
${S} .link.back{min-height:48px;min-width:48px;padding:6px 4px;border:0;background:transparent;color:var(--k-link,#204766);font:600 .95rem/1.2 var(--k-sans,"Segoe UI",system-ui,sans-serif);white-space:nowrap;flex:none}
${S} .panel{padding:0;border:0;border-radius:0;background:transparent;overflow:visible}
${S} .panel>h2,${S} .k-helpHeading{margin:0 0 10px;font:400 1.45rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)}
${S} .k-helpSub{margin:0 0 12px;font:400 .93rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)}
${S} .helpRoutes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:12px}
${S} .btn.helpRoute{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:4px;min-height:96px;height:auto;padding:14px;border:1px solid var(--k-rule,#e1d9ca);border-radius:var(--k-rCard,18px);background:var(--k-raised,#fffdf8);color:var(--k-ink,#183551);text-align:left;white-space:normal;font:400 1.05rem/1.25 var(--k-serif,Georgia,serif);box-shadow:0 1px 1px rgb(60 40 10/.06),0 8px 16px -14px rgb(60 40 10/.35)}
${S} .btn.helpRoute>svg{width:38px;height:38px;margin-bottom:4px;color:var(--k-ink,#183551)}
${S} .btn.helpRoute>span{font-weight:400}
${S} .btn.helpRoute>small{font:400 .86rem/1.35 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)}
${S} .btn.helpRoute:disabled{opacity:.5}
${S} .helpTopics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:14px;padding:6px 0 0}
${S} .k-helpTopic{position:relative;display:flex;align-items:flex-start;gap:10px;width:100%;min-height:92px;padding:16px 14px 14px;border:0;border-radius:4px 14px 14px 14px;background:linear-gradient(180deg,rgb(255 255 255/.55),rgb(239 223 184/.28)),var(--k-raised,#fffdf8);box-shadow:0 1px 1px rgb(60 40 10/.08),0 8px 14px -12px rgb(60 40 10/.4);color:var(--k-ink,#183551);text-align:left;cursor:pointer;touch-action:manipulation;font:inherit;overflow-wrap:anywhere}
${S} .k-helpTopic:active{background:var(--k-hover,#f3ede2)}
${S} .k-helpCirc{position:relative;flex:none;display:grid;place-items:center;width:38px;height:34px;color:var(--k-ink,#183551);font:400 1.15rem/1 var(--k-serif,Georgia,serif)}
${S} .k-helpCirc svg{position:absolute;inset:0;width:100%;height:100%}
${S} .k-helpCirc svg path{fill:none;stroke:var(--k-rule2,#8e8474);stroke-width:1.6;stroke-linecap:round}
${S} .k-helpQ{position:relative;z-index:1;font:400 1.08rem/1.25 var(--k-serif,Georgia,serif);overflow-wrap:anywhere}
${S} .helpStorage{display:grid;gap:10px;padding-top:18px;border-top:1px solid var(--k-rule,#e1d9ca)}
${S} .helpStorage h2{font:400 1.45rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551);margin:0}
${S} .helpStorage p{margin:0;font:400 .96rem/1.5 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551);overflow-wrap:anywhere}
${S} .btn.helpCheck{justify-self:flex-start;min-height:48px;padding:10px 16px;border:1px solid var(--k-edge,#778692);border-radius:var(--k-rBtn,14px);background:transparent;color:var(--k-link,#204766);font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);cursor:pointer}
${S} .helpError{margin:0;padding:10px 12px;border:0;border-left:2px solid var(--k-red,#972e31);border-radius:0;background:transparent;color:var(--k-red,#972e31);font:600 .93rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .helpStatus{margin:0;color:var(--k-green,#286048);font:600 .95rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .helpMeta{color:var(--k-dim,#516173);font:400 .9rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .helpGuest{padding:0 14px;border:1px solid var(--k-rule,#e1d9ca);border-radius:var(--k-rCard,18px);background:var(--k-raised,#fffdf8)}
${S} .helpGuest>summary{display:flex;align-items:center;gap:8px;min-height:52px;list-style:none;cursor:pointer;font:400 1.2rem/1.25 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)}
${S} .helpGuest>summary::-webkit-details-marker{display:none}
${S} .helpGuest[open]{padding-bottom:14px}
${S} .helpGuestBody{gap:12px;padding-top:2px}
${S} .helpGuestBody>.panel{padding:12px 0 0;border-top:1px solid var(--k-rule,#e1d9ca)}
${S} .helpGuestBody h2{font:400 1.2rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551);margin:0 0 8px}
${S} .helpConfirm{display:flex;flex-direction:column;gap:10px;padding:12px;border:1px solid var(--k-red,#972e31);border-radius:var(--k-rCard,18px);background:transparent;color:var(--k-ink,#183551)}
${S} .helpConfirm h2{font:400 1.2rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-red,#972e31);margin:0}
${S} .helpConfirm p{margin:0;font:400 .93rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)}
${S} .helpConfirmActions{display:flex;flex-wrap:wrap;gap:10px}
${S} .helpConfirmActions .btn{flex:1 1 10rem;min-height:48px}
${S} .btn.helpDanger{min-height:48px;border:1px solid var(--k-red,#972e31);border-radius:var(--k-rBtn,14px);background:transparent;color:var(--k-red,#972e31);font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .btn.helpDangerSolid{min-height:48px;border:1px solid var(--k-red,#972e31);border-radius:var(--k-rBtn,14px);background:var(--k-red,#972e31);color:var(--k-dangerInk,#fffef9);font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} .helpActions{display:flex;flex-direction:column;align-items:flex-start;gap:12px;padding-top:2px}
${S} .btn.helpPrimary{align-self:flex-end;min-height:52px;padding:12px 22px;border:1px solid var(--k-ink,#183551);border-radius:var(--k-rBtn,14px);background:var(--k-fill,#183551);color:var(--k-fillInk,#fffef9);font:400 1.1rem/1.2 var(--k-serif,Georgia,serif);box-shadow:var(--k-fillShadow,none)}
${S} .link.helpPreferences{align-self:flex-start;min-height:48px;border:0;background:transparent;color:var(--k-link,#204766);font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);text-decoration:underline;text-underline-offset:.18em}
${S} .helpVersion{color:var(--k-dim,#516173);font:400 .9rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
${S} :is(button,a,summary,input):focus-visible{outline:2px solid var(--k-sel,#95652a)!important;outline-offset:2px}
/* Hoja de respuesta: misma hojita arrancada */
.k-helpTopicDialog{width:min(92vw,32rem);max-width:calc(100vw - 24px);max-height:min(88dvh,44rem);overflow:auto;padding:0;border:0;border-radius:4px 18px 18px 18px;background:var(--k-raised,#fffdf8);color:var(--k-ink,#183551);box-shadow:0 18px 44px rgb(24 53 81/.24);font-family:var(--k-sans,"Segoe UI",system-ui,sans-serif)}
.k-helpTopicDialog::backdrop{background:var(--k-scrim,#18283a6b)}
.k-helpTopicBody{display:flex;flex-direction:column;gap:14px;padding:22px 20px 20px;min-width:0}
.k-helpTopicBody h2{display:flex;align-items:flex-start;gap:10px;margin:0;font:400 1.35rem/1.25 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551);overflow-wrap:anywhere}
.k-helpTopicBody .k-helpAnswer{margin:0;font:400 1rem/1.55 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551);overflow-wrap:anywhere;outline:none}
.k-helpTopicBody .k-helpAnswer p{margin:0}
.k-helpTopicBody .k-helpAnswer p+p{margin-top:.6rem}
.k-helpTopicBody .k-helpMore{display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end}
.k-helpTopicBody .k-helpMore .btn{min-height:48px;padding:10px 16px;border-radius:var(--k-rBtn,14px);border:1px solid var(--k-ink,#183551);background:var(--k-fill,#183551);color:var(--k-fillInk,#fffef9);font:400 1.05rem/1.2 var(--k-serif,Georgia,serif)}
.k-helpTopicBody .k-helpMore .btn.light{background:transparent;color:var(--k-link,#204766);border-color:var(--k-edge,#778692);font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
@media (max-width:620px){
  ${S} .wrap{padding:14px 20px 32px}
  ${S} .btn.helpPrimary{width:100%}
  .k-helpTopicBody{padding:18px 16px}
}
@media (prefers-reduced-motion:reduce){
  ${S} *,${S} *::before,${S} *::after,.k-helpTopicDialog *,.k-helpTopicDialog *::before,.k-helpTopicDialog *::after{animation:none!important;transition:none!important;transform:none!important}
}
html.still ${S} *,html.still ${S} *::before,html.still ${S} *::after{animation:none!important;transition:none!important;transform:none!important}
`;
