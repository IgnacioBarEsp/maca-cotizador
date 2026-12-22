// Pagos por revisar v1.18 (#655, P-134 / D-064): cash book with clip and drawn «Todo cuadra» receipt.
// Uses the kit118 tokens from the shared theme with day/night fallbacks; scoped to .review118 so the
// v1.17 review sheet and the rest of the workshop keep working unchanged.
export const reviewV118Style: string = `
.review118.review550{--review-ink:var(--k-ink,#183551);--review-line:var(--k-rule,#e1d9ca);background-color:var(--k-bg,#fbf8f1);color:var(--review-ink);max-width:100%;min-width:0}
.review118 .wrap{max-width:820px;gap:14px}
.review118 .back{color:var(--k-link,#204766)}
.review118 .reviewHead{align-items:baseline;justify-content:flex-start;gap:8px 14px}
.review118 .reviewHead h1{font-family:var(--k-serif,Serif,Georgia,serif);font-weight:400;font-size:clamp(2rem,5vw,2.75rem);line-height:1.06;color:var(--k-ink,#183551);hyphens:none}
.review118 .reviewCount{display:inline;padding:0;border:0;border-radius:0;background:none;color:var(--k-green,#286048);font:600 .9rem/1.3 var(--k-sans,"Segoe UI",system-ui,sans-serif);white-space:normal}
.review118 .k23-caja{position:relative;isolation:isolate;box-sizing:border-box;margin-top:10px;padding:26px 20px 22px;border:1px solid #adc8b4;border-radius:18px;background:linear-gradient(180deg,#e8f2e9 0%,#d6e7da 58%,#c8dfce 100%);box-shadow:inset 0 1px 0 rgb(255 255 255/.55),0 14px 30px -22px rgb(24 53 37/.55);color:#173a2b;min-width:0;max-width:100%;overflow-wrap:normal;word-break:normal}
.review118 .k23-clip{position:absolute;z-index:2;top:-13px;right:28px;width:22px;height:42px;border:2.5px solid #66766c;border-bottom:0;border-radius:11px 11px 0 0;box-shadow:0 2px 3px rgb(22 45 31/.25),inset 0 0 0 1px rgb(255 255 255/.22);pointer-events:none}
.review118 .k23-clip::after{content:"";position:absolute;left:4px;right:4px;bottom:0;height:10px;border-radius:6px 6px 0 0;background:linear-gradient(180deg,#dbe5dd,#b6c8bc)}
.review118 .k23-caja p{margin:0}
.review118 .k23-todo{display:grid;justify-items:center;gap:8px;text-align:center;padding:6px 0 2px;min-width:0}
.review118 .k23-rec-art{display:block;width:min(180px,70%);height:auto;max-width:100%;filter:drop-shadow(0 10px 14px rgb(24 53 37/.16))}
.review118 .k23-todo-t{margin:4px 0 0;font:400 clamp(1.65rem,5vw,2rem)/1.15 var(--k-serif,Serif,Georgia,serif);color:#173a2b;overflow-wrap:anywhere}
.review118 .k23-todo-s{max-width:34rem;margin:0;font:400 .98rem/1.5 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:#315544;overflow-wrap:anywhere}
.review118 .k23-todo .btn{margin-top:8px;min-height:48px;min-width:min(100%,12rem);padding:12px 22px;border:1.5px solid #3d6652;border-radius:14px;background:transparent;color:#173a2b;font:600 1rem/1.2 var(--k-sans,"Segoe UI",system-ui,sans-serif);box-shadow:none;cursor:pointer}
.review118 button{min-width:48px}
.review118 .link{min-width:48px}
.review118 .k23-todo .btn:focus-visible,.review118 .reviewRow:focus-visible,.review118 button:focus-visible{outline:3px solid var(--k-focus,#155eef);outline-offset:2px}
.review118 .reviewList>p{margin:0 0 4px;font:400 .96rem/1.5 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:#315544;overflow-wrap:anywhere}
.review118 .reviewRow{color:#173a2b;border-color:rgb(35 76 54/.3);min-height:64px;padding:12px 0;gap:10px}
.review118 .reviewRow:hover{background:rgb(255 255 255/.22)}
.review118 .reviewRowText strong{font:600 .98rem/1.35 var(--k-sans,"Segoe UI",system-ui,sans-serif);color:#173a2b;overflow-wrap:anywhere}
.review118 .reviewRowText small{color:#315544;font:400 .86rem/1.4 var(--k-sans,"Segoe UI",system-ui,sans-serif);overflow-wrap:anywhere}
.review118 .reviewRowText .reviewFolio{white-space:nowrap}
.review118 .reviewWallet{color:#2f604a}
.review118 .reviewWallet svg{width:23px;height:23px}
.review118.issue550 .issuePanel{border:1px solid var(--k-rule,#e1d9ca);border-radius:var(--k-rSheet,24px);background:var(--k-raised,#fffdf8);color:var(--k-ink,#183551);box-shadow:0 18px 60px rgb(21 46 82/.22)}
.review118.issue550 .issuePanel h2,.review118.issue550 .issuePanel h3{color:var(--k-ink,#183551)}
.review118.issue550 .issuePanel h3{font-family:var(--k-serif,Serif,Georgia,serif);font-size:1.5rem}
.review118.issue550 .issuePanel label,.review118.issue550 .issuePanel p,.review118.issue550 .issuePanel small{color:var(--k-ink,#183551)}
.review118.issue550 .issuePanel small,.review118.issue550 .issueMeta{color:var(--k-dim,#516173)}
.review118.issue550 .issuePanel select,.review118.issue550 .issuePanel input[type="datetime-local"]{min-height:48px;border:1px solid var(--k-edge,#778692);border-radius:var(--k-rCtl,10px);background:var(--k-field,#fffdf7);color:var(--k-ink,#183551);font:400 1rem/1.35 var(--k-sans,"Segoe UI",system-ui,sans-serif)}
.review118.issue550 .issuePanel .btn{min-height:48px;border-radius:var(--k-rBtn,14px);font:400 1rem/1.2 var(--k-serif,Serif,Georgia,serif)}
.review118.issue550 .issuePanel .btn:not(.light){background:var(--k-fill,#183551);border-color:transparent;color:var(--k-fillInk,#fffef9)}
.review118.issue550 .issuePanel .btn.light{background:transparent;border-color:var(--k-edge,#778692);color:var(--k-link,#204766)}
.review118.issue550 .issuePanel .btn.danger{background:#9b2c2c;border-color:#9b2c2c;color:#fff}
.review118.issue550 .issuePanel .link{color:var(--k-link,#204766)}
.review118.issue550 .reviewNotice{background:var(--k-selBg,#f5ebd5);color:#5f4300;border-radius:10px}
.review118.issue550 .reviewNotice .link{color:var(--k-ink,#183551)}
html.night .review118.review550{--review-ink:#f2e6d2;--review-line:#3b4f5c;background-color:var(--k-bg,#16232d);color:#f2e6d2}
html.night .review118 .reviewHead h1{color:#f2e6d2}
html.night .review118 .back{color:#c8dfee}
html.night .review118 .reviewCount{color:#a9d8b7}
html.night .review118 .k23-caja{border-color:#5b7a69;background:linear-gradient(180deg,#263d34 0%,#20342c 58%,#1b2e27 100%);box-shadow:inset 0 1px 0 rgb(255 255 255/.08),0 14px 30px -22px #000000a6;color:#e8f1e6}
html.night .review118 .k23-clip{border-color:#9fb3a7;box-shadow:0 2px 3px #00000066,inset 0 0 0 1px rgb(255 255 255/.12)}
html.night .review118 .k23-clip::after{background:linear-gradient(180deg,#355247,#263e35)}
html.night .review118 .k23-todo-t{color:#e8f1e6}
html.night .review118 .k23-todo-s,html.night .review118 .reviewList>p,html.night .review118 .reviewRowText small{color:#cdc6b8}
html.night .review118 .reviewRow,html.night .review118 .reviewRowText strong{color:#f2e6d2}
html.night .review118 .reviewRow{border-color:#3b5b4c}
html.night .review118 .reviewRow:hover{background:rgb(255 255 255/.05)}
html.night .review118 .reviewWallet{color:#a9d8b7}
html.night .review118 .k23-todo .btn{color:#e8f1e6;border-color:#9fb3a7}
html.night .review118.issue550 .issuePanel{background:#20323f;border-color:#3b4f5c;color:#f2e6d2}
html.night .review118.issue550 .issuePanel h2,html.night .review118.issue550 .issuePanel h3,html.night .review118.issue550 .issuePanel label,html.night .review118.issue550 .issuePanel p,html.night .review118.issue550 .issuePanel small{color:#f2e6d2}
html.night .review118.issue550 .issuePanel small,html.night .review118.issue550 .issueMeta{color:#cdc6b8}
html.night .review118.issue550 .issuePanel select,html.night .review118.issue550 .issuePanel input[type="datetime-local"]{background:#1c2c38;border-color:#90a2aa;color:#f2e6d2}
html.night .review118.issue550 .issuePanel .btn.light{color:#c8dfee;border-color:#90a2aa}
html.night .review118.issue550 .issuePanel .link{color:#c8dfee}
html.night .review118 .k23-todo .btn:focus-visible,html.night .review118 .reviewRow:focus-visible,html.night .review118 button:focus-visible{outline-color:#c8dfee}
@media (max-width:520px){
  .review118 .wrap{padding:20px 16px 28px}
  .review118 .k23-caja{padding:24px 14px 18px;border-radius:16px}
  .review118 .k23-clip{right:18px}
  .review118 .reviewRow{align-items:flex-start}
}
@media (prefers-reduced-motion:reduce){
  .review118 *,.review118 *::before,.review118 *::after{animation:none!important;transition:none!important;transform:none!important}
}
html.still .review118 *,html.still .review118 *::before,html.still .review118 *::after{animation:none!important;transition:none!important;transform:none!important}
`;
