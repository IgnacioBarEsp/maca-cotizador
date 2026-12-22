// PIN local v1.18 (#654/#651): teclado sin cajas, marca discreta y hojas de PIN.
export const pinV118Style: string = `
.pin548-lockBody.k118{background:var(--k-bg,#fbf8f1);color:var(--k-ink,#183551);font-family:var(--k-sans,"Segoe UI",system-ui,sans-serif);gap:10px;padding:24px 20px 28px}
.pin548-tag{display:block;font:500 .82rem/1.2 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173);letter-spacing:0;text-transform:none;margin-bottom:4px}
.pin548-lockBody.k118 .pin548-tag{font:500 .82rem/1.2 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173);letter-spacing:0;text-transform:none}
.pin548-lockBody.k118 .pin548-lockTitle{font:400 min(2.4rem,10.5vw)/1.08 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551);letter-spacing:-.01em;overflow-wrap:normal;word-break:normal}
.pin548-lockBody.k118 .pin548-sr{left:-9999px;top:0;right:auto}
.pin548-lockBody.k118 .pin548-lead{font:400 1.03rem/1.4 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)}
.pin548-lockBody.k118 .pin548-name{font:600 .9rem/1.35 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-dim,#516173)}
.pin548-lockBody.k118 .pin548-dot{border-color:var(--k-edge,#778692);background:transparent}
.pin548-lockBody.k118 .pin548-dotOn{background:var(--k-ink,#183551);border-color:var(--k-ink,#183551)}
.pin548-lockBody.k118 .pin548-alert{color:var(--k-red,#972e31);font:600 .9rem/1.4 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
.pin548-lockBody.k118 .pin548-keypad{gap:4px 8px;margin-top:6px}
.pin548-lockBody.k118 .pin548-key{min-width:58px;min-height:58px;border:0;border-radius:50%;background:transparent;color:var(--k-ink,#183551);font:400 1.55rem/1 var(--k-serif,Georgia,serif)}
.pin548-lockBody.k118 .pin548-key:active{background:var(--k-hover,#f3ede2)}
.pin548-lockBody.k118 .pin548-keyGhost{color:var(--k-link,#204766)}
.pin548-lockBody.k118 .pin548-forgot{min-height:48px;padding:8px 4px;border:0;background:transparent;color:var(--k-link,#204766);font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);text-decoration:underline;text-underline-offset:.18em}
.pin548-lockBody.k118 :is(button):focus-visible{outline:2px solid var(--k-sel,#95652a)!important;outline-offset:2px}
.pin548-createDialog .pin548-panel{background:var(--k-raised,#fffdf8);color:var(--k-ink,#183551);font-family:var(--k-sans,"Segoe UI",system-ui,sans-serif);border:1px solid var(--k-rule,#e1d9ca);border-radius:var(--k-rSheet,24px)}
.pin548-createDialog .pin548-title,.pin548-forgotDialog .pin548-title{font:400 1.45rem/1.2 var(--k-serif,Georgia,serif);color:var(--k-ink,#183551)}
.pin548-createDialog .pin548-copy,.pin548-forgotDialog .pin548-copy{font:400 .95rem/1.45 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:var(--k-ink,#183551)}
.pin548-createDialog .pin548-field input{border:0;border-bottom:1.5px solid var(--k-edge,#778692);border-radius:0;background:transparent;color:var(--k-ink,#183551)}
.pin548-createDialog .pin548-field input:focus{border-bottom-color:var(--k-ink,#183551);outline:2px solid var(--k-sel,#95652a);outline-offset:2px}
.pin548-createDialog .pin548-actions .btn,.pin548-forgotDialog .pin548-actions .btn{min-height:48px;border-radius:var(--k-rBtn,14px);border-color:var(--k-ink,#183551);background:var(--k-fill,#183551);color:var(--k-fillInk,#fffef9);font:400 1.05rem/1.2 var(--k-serif,Georgia,serif)}
.pin548-createDialog .pin548-actions .btn.light,.pin548-forgotDialog .pin548-actions .btn.light{background:transparent;color:var(--k-link,#204766);border-color:var(--k-edge,#778692);font:600 .95rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
.pin548-forgotDialog{background:var(--k-raised,#fffdf8);color:var(--k-ink,#183551);font-family:var(--k-sans,"Segoe UI",system-ui,sans-serif);border:1px solid var(--k-rule,#e1d9ca);border-radius:var(--k-rSheet,24px)}
.pin548-forgotDialog .pin548-alert{color:var(--k-red,#972e31)}
html.night .pin548-lockBody.k118,html.night .pin548-createDialog .pin548-panel,html.night .pin548-forgotDialog{background:var(--k-bg,#16232d);color:var(--k-ink,#f2e6d2)}
@media (prefers-reduced-motion:reduce){
  .pin548-lockBody.k118 *,.pin548-createDialog *, .pin548-forgotDialog *{animation:none!important;transition:none!important;transform:none!important}
}
html.still .pin548-lockBody.k118 *,html.still .pin548-createDialog *,html.still .pin548-forgotDialog *{animation:none!important;transition:none!important;transform:none!important}
`;
