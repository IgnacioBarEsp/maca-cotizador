// Consulta pública de folio v1.18 (#655, P-134 / D-064): tema de la landing y canon de folio.
// Se agrega después del CSS base de seguimiento para conservar el contrato y reforzar el tema previsto.
export const trackV118Style: string = `
.track560pub{--t-bg:#F5F1EA;--t-paper:#FFFDF9;--t-ink:#2E4A63;--t-text:#4A4A4A;--t-dim:#5B6B78;--t-line:rgba(46,74,99,.14);--t-edge:rgba(74,109,140,.34);--t-field:#FFFFFF;--t-gold:#755B00;--t-gold-bg:#FBF2D3;--t-gold-solid:#C9A227;--t-gold-ink:#2A2105;--t-green:#4F5E45;--t-green-bg:#EDF2E9;--t-danger:#8A3227;--t-danger-bg:#FBEEEE;--t-photo:#EFE5D8;--t-logo:#7998B5;--t-blue:#4A6D8C;--t-sage:#7A8B6F;--t-sage-text:#4F5E45;--t-serif:"Libre Caslon Text",Caslon,Georgia,serif;--t-sans:"Libre Franklin","Segoe UI",system-ui,sans-serif;--t-card:0 1px 2px rgba(46,74,99,.08),0 6px 16px rgba(46,74,99,.08),inset 0 1px 0 rgba(255,255,255,.78);--t-btn:0 2px 4px rgba(42,33,5,.14),0 6px 16px rgba(42,33,5,.16),inset 0 1px 0 rgba(255,253,249,.45);--t-ease:cubic-bezier(.23,1,.32,1);min-height:100vh;background:var(--t-bg);color:var(--t-ink);font:15px/1.5 var(--t-sans);overflow-wrap:anywhere;color-scheme:light}
.track560pub *{box-sizing:border-box}
.track560pub header{max-width:none;margin:0;padding:calc(16px + env(safe-area-inset-top)) 20px 16px;background:var(--t-logo);text-align:center}
.track560pub .brand{display:inline-flex;align-items:center;justify-content:center;min-width:132px;height:44px;padding:0 18px;border:0;border-radius:999px;background:#FFFDF9;color:var(--t-ink);font:700 .9rem/1 var(--t-sans);letter-spacing:.14em;text-transform:uppercase;box-shadow:none}
.track560pub .wrap,main.track560pub .wrap{width:100%;max-width:1040px;margin:0 auto;padding:clamp(20px,5vh,56px) 20px 40px;display:flex;flex-direction:column;gap:16px;min-width:0}
.track560pub .eyebrow{display:block;width:max-content;max-width:100%;margin:0 auto 14px;padding:4px 12px;border-radius:999px;background:var(--t-gold-bg);color:var(--t-gold);font:600 .82rem/1.35 var(--t-sans);letter-spacing:.02em;text-align:center}
.track560pub h1,.track560pub h2,.track560pub h3,.track560pub p,.track560pub figure,.track560pub ol,.track560pub dl,.track560pub dd,.track560pub dt{margin:0}
.track560pub h1,.track560pub h2{font-family:var(--t-serif);font-weight:400;color:var(--t-ink);text-wrap:balance;overflow-wrap:anywhere}
.track560pub h1{margin:0 auto;max-width:22ch;font-size:clamp(2rem,7vw,2.75rem);line-height:1.12;text-align:center}
.track560pub .panel{display:flex;flex-direction:column;gap:12px;width:100%;max-width:26rem;margin:0 auto;padding:clamp(22px,5vw,34px) clamp(18px,5vw,34px) clamp(22px,4vw,30px);border:1px solid var(--t-line);border-radius:18px;background:var(--t-paper);box-shadow:var(--t-card)}
.track560pub form{display:grid;gap:12px;color:var(--t-ink)}
.track560pub form.panel{color:var(--t-ink)}
.track560pub label{display:block;color:var(--t-ink);font:600 .92rem/1.35 var(--t-sans)}
.track560pub input{display:block;width:100%;min-height:54px;margin-top:6px;padding:14px 16px;border:1px solid var(--t-edge);border-radius:12px;background:var(--t-field);color:var(--t-ink);font:400 1rem/1.3 var(--t-sans);letter-spacing:.02em;text-transform:uppercase;appearance:none;transition:border-color 180ms var(--t-ease),box-shadow 180ms var(--t-ease)}
.track560pub input::placeholder{color:#7b8a96;opacity:1}
.track560pub input:focus-visible{outline:0;border-color:var(--t-gold-solid);box-shadow:0 0 0 3px rgba(201,162,39,.28)}
.track560pub button:focus-visible,.track560pub a:focus-visible{outline:3px solid var(--t-blue);outline-offset:3px}
.track560pub small{display:block;color:var(--t-dim);font:400 .86rem/1.45 var(--t-sans)}
.track560pub .btn{position:relative;overflow:hidden;appearance:none;display:inline-flex;align-items:center;justify-content:center;width:100%;min-height:54px;padding:13px 22px;border:0;border-radius:999px;background:var(--t-gold-solid);color:var(--t-gold-ink);font:700 1rem/1.25 var(--t-sans);letter-spacing:0;text-decoration:none;box-shadow:var(--t-btn);cursor:pointer;touch-action:manipulation;transition:transform 95ms var(--t-ease),background-color 180ms ease}
.track560pub .btn::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 28%,rgba(255,253,249,.34) 48%,transparent 68%);transform:translate3d(-120%,0,0);pointer-events:none}
.track560pub .btn:active{transform:scale(.97)}
.track560pub .btn:disabled{background:#9aa3a8;color:#fff;box-shadow:none;cursor:default}
.track560pub .btn.light,.track560pub #another{display:flex;align-items:center;justify-content:center;width:100%;min-height:48px;margin:18px auto 0;padding:12px 22px;border:1px solid var(--t-edge);border-radius:999px;background:var(--t-paper);color:var(--t-ink);font:600 .95rem/1.3 var(--t-sans);text-decoration:none;box-shadow:none;transition:transform 95ms var(--t-ease),background-color 180ms ease}
.track560pub .btn.light::after{content:none}
.track560pub button{cursor:pointer;touch-action:manipulation}
.track560pub .msg{margin:0;padding:0;border:0;background:none;color:var(--t-danger);font:600 .9rem/1.45 var(--t-sans);overflow-wrap:anywhere}
.track560pub #result{display:flex;flex-direction:column;gap:16px;width:100%;max-width:900px;margin:0 auto;padding:clamp(22px,5vw,34px) clamp(18px,5vw,34px) clamp(22px,4vw,30px);border:1px solid var(--t-line);border-radius:18px;background:var(--t-paper);box-shadow:var(--t-card);color:var(--t-ink)}
.track560pub .brandLine{margin:0;color:var(--t-dim);font:600 .78rem/1.3 var(--t-sans);letter-spacing:.1em;text-align:center;text-transform:uppercase}
.track560pub #orderNo{display:block;width:max-content;max-width:100%;margin:0 auto;padding:4px 14px;border-radius:999px;background:#EAF2F7;color:var(--t-blue);font:700 .95rem/1.5 var(--t-sans);letter-spacing:.05em;text-align:center;outline:none;overflow-wrap:anywhere}
.track560pub .desc{margin:0;color:var(--t-ink);font:400 clamp(1.22rem,4vw,1.5rem)/1.3 var(--t-serif);text-align:center;overflow-wrap:anywhere}
.track560pub .facts{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;margin:0;padding:12px 0;border-top:1px solid var(--t-line);border-bottom:1px solid var(--t-line);color:var(--t-ink);font:400 .94rem/1.4 var(--t-sans)}
.track560pub .facts dt{color:var(--t-dim);font-weight:600}
.track560pub .facts dd{margin:0;font-weight:600;overflow-wrap:anywhere}
.track560pub #portrait{position:relative;display:grid;place-items:center;width:min(66%,240px);margin:0 auto;padding:10px;border-radius:18px;background:var(--t-photo)}
.track560pub #portrait img{display:block;width:100%;height:auto;aspect-ratio:4/5;object-fit:cover;border:0;border-radius:14px;background:var(--t-photo);box-shadow:0 12px 16px -6px rgba(46,74,99,.22)}
.track560pub #portrait .spray{position:absolute;right:-12%;bottom:0;width:48%;pointer-events:none;filter:drop-shadow(0 3px 2px rgba(102,64,35,.12))}
.track560pub .spray svg,.track560pub .fallback svg{display:block;width:100%;height:auto}
.track560pub .fallback{width:min(160px,82%);margin:auto;color:var(--t-ink)}
.track560pub #live{display:flex;align-items:center;justify-content:center;gap:8px;margin:0;color:var(--t-sage-text);font:600 .84rem/1.3 var(--t-sans)}
.track560pub #live::before{content:"";width:7px;height:7px;flex:none;border-radius:50%;background:currentColor}
.track560pub #live.off{color:var(--t-gold)}
.track560pub #steps{list-style:none;display:flex;flex-direction:column;gap:0;width:100%;max-width:24rem;margin:0 auto;padding:0}
.track560pub #steps li{position:relative;display:grid;grid-template-columns:28px minmax(0,1fr);gap:12px;align-items:center;min-height:50px;padding:7px 0;color:#5b6b78;font:400 .96rem/1.35 var(--t-sans)}
.track560pub #steps li:not(:last-child)::after{content:"";position:absolute;left:13px;top:calc(50% + 12px);width:1px;height:calc(100% - 24px);background:var(--t-line)}
.track560pub #steps li.past::after{background:var(--t-sage)}
.track560pub #steps .node{display:grid;place-items:center;place-self:center;width:14px;height:14px;border:1.5px solid var(--t-edge);border-radius:50%;background:var(--t-paper);color:transparent}
.track560pub #steps .past .node{width:20px;height:20px;border:0;border-radius:50%;background:var(--t-sage);color:#fff}
.track560pub #steps .past .node::before{content:"";width:8px;height:4px;border:solid currentColor;border-width:0 0 1.8px 1.8px;transform:translateY(-1px) rotate(-45deg)}
.track560pub #steps li[aria-current]{color:var(--t-ink);padding-block:9px}
.track560pub #steps li[aria-current] .node{width:26px;height:28px;border:0;border-radius:0;background:transparent;color:var(--t-gold)}
.track560pub #steps li[aria-current] .node svg{width:25px;height:28px}
.track560pub #steps li small,.track560pub #steps li .now{display:block;margin:0;padding:0;border:0;border-radius:0;background:none;color:var(--t-gold);font:600 .78rem/1.35 var(--t-sans);letter-spacing:.04em;text-transform:uppercase}
.track560pub #steps li strong{display:block;color:var(--t-ink);font:400 1.28rem/1.3 var(--t-serif)}
.track560pub #result[data-cancelled="true"] #live{color:var(--t-dim)}
.track560pub #result[data-cancelled="true"] #live::before{background:var(--t-dim)}
.track560pub #result[data-cancelled="true"] #steps li[aria-current]{color:var(--t-danger)}
.track560pub #result[data-cancelled="true"] #steps li[aria-current] .node{color:var(--t-danger)}
.track560pub #result[data-cancelled="true"] #steps li[aria-current] small{color:var(--t-danger)}
.track560pub .track118-note{margin:0 auto;max-width:34rem;color:var(--t-dim);font:400 .86rem/1.45 var(--t-sans);text-align:center}
.track560pub .track118-access{display:grid;gap:2px;margin:0;padding:10px 13px;border-left:3px solid var(--t-gold-solid);border-radius:4px;background:var(--t-gold-bg);color:var(--t-ink);font:400 .9rem/1.45 var(--t-sans)}
.track560pub .track118-access p{margin:0}
.track560pub .track118-access a{display:inline-flex;align-items:center;min-height:48px;max-width:100%;color:var(--t-ink);font-weight:600;text-underline-offset:4px;overflow-wrap:anywhere}
.track560pub .sr{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
@media (max-width:420px){
  .track560pub .wrap,main.track560pub .wrap{padding:18px 16px 34px}
  .track560pub header{padding:calc(16px + env(safe-area-inset-top)) 16px 16px}
  .track560pub .panel,.track560pub #result{padding:18px 16px}
  .track560pub #steps li strong{font-size:1.16rem}
}
@media (min-width:840px){
  .track560pub header{padding-top:calc(18px + env(safe-area-inset-top))}
  .track560pub .brand{min-width:158px;width:158px;height:52px}
  .track560pub #result{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:clamp(30px,7vw,70px);align-items:center;margin-top:clamp(20px,6vh,70px);padding:clamp(22px,4vw,34px)}
  .track560pub #result #portrait{width:min(100%,350px);grid-row:1 / span 2}
  .track560pub #result .brandLine,.track560pub #result #orderNo,.track560pub #result .desc{text-align:left}
  .track560pub #result #orderNo{margin-inline:0}
  .track560pub #result #live{justify-content:flex-start}
  .track560pub #result #steps{max-width:none;margin:24px 0}
  .track560pub #another{width:auto;display:inline-flex}
}
@media (prefers-reduced-motion:no-preference){
  .track560pub .btn::after{animation:track118Sheen 5.5s ease-in-out 1.4s infinite}
  @keyframes track118Sheen{0%,72%{transform:translate3d(-120%,0,0)}100%{transform:translate3d(120%,0,0)}}
}
@media (prefers-reduced-motion:reduce){
  .track560pub *,.track560pub *::before,.track560pub *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;transform:none!important}
}
html.still .track560pub *,html.still .track560pub *::before,html.still .track560pub *::after{animation:none!important;transition:none!important;transform:none!important}
@media (forced-colors:active){
  .track560pub .panel,.track560pub #result{border:1px solid CanvasText}
  .track560pub .brand,.track560pub #steps .past .node{background:CanvasText;color:Canvas}
  .track560pub #steps .past .node::before{color:Canvas}
}
.track560pub.night,.track560pub[data-theme="night"],html.night .track560pub{--t-bg:#243A4E;--t-paper:rgba(255,253,249,.08);--t-ink:#FFFDF9;--t-text:#FFFDF9;--t-dim:#DCE6EE;--t-line:rgba(255,253,249,.14);--t-edge:rgba(255,253,249,.34);--t-field:#1C2E3F;--t-gold:#F3D27A;--t-gold-bg:rgba(243,210,122,.16);--t-gold-solid:#F3D27A;--t-gold-ink:#2A2105;--t-green:#B9CDAE;--t-green-bg:rgba(185,205,174,.12);--t-danger:#FFB5A8;--t-danger-bg:rgba(255,181,168,.12);--t-photo:rgba(255,253,249,.1);--t-logo:#1C2E3F;--t-blue:#FFFDF9;--t-sage:#B9CDAE;--t-sage-text:#B9CDAE;color-scheme:dark;background:#243A4E;color:var(--t-ink)}
.track560pub.night header,.track560pub[data-theme="night"] header,html.night .track560pub header{background:#1C2E3F}
.track560pub.night .brand,.track560pub[data-theme="night"] .brand,html.night .track560pub .brand{background:#FFFDF9;color:#2E4A63;border:0;box-shadow:none}
.track560pub.night .panel,.track560pub[data-theme="night"] .panel,html.night .track560pub .panel,
.track560pub.night #result,.track560pub[data-theme="night"] #result,html.night .track560pub #result{background:rgba(255,253,249,.08);border:0;box-shadow:inset 0 0 0 1px rgba(255,253,249,.14)}
.track560pub.night input,.track560pub[data-theme="night"] input,html.night .track560pub input{background:#1C2E3F;color:#FFFDF9;border-color:rgba(255,253,249,.3)}
.track560pub.night input::placeholder,.track560pub[data-theme="night"] input::placeholder,html.night .track560pub input::placeholder{color:#AFC0CD}
.track560pub.night input:focus-visible,.track560pub[data-theme="night"] input:focus-visible,html.night .track560pub input:focus-visible{border-color:#F3D27A;box-shadow:0 0 0 3px rgba(243,210,122,.28)}
.track560pub.night button:focus-visible,.track560pub[data-theme="night"] button:focus-visible,html.night .track560pub button:focus-visible,
.track560pub.night a:focus-visible,.track560pub[data-theme="night"] a:focus-visible,html.night .track560pub a:focus-visible{outline-color:#FFFDF9}
.track560pub.night .btn,.track560pub[data-theme="night"] .btn,html.night .track560pub .btn{background:#F3D27A;color:#2A2105;box-shadow:none}
.track560pub.night .btn:disabled,.track560pub[data-theme="night"] .btn:disabled,html.night .track560pub .btn:disabled{background:#41515b;color:#DCE6EE}
.track560pub.night .btn.light,.track560pub[data-theme="night"] .btn.light,html.night .track560pub .btn.light,
.track560pub.night #another,.track560pub[data-theme="night"] #another,html.night .track560pub #another{background:transparent;color:#FFFDF9;border-color:rgba(255,253,249,.34)}
.track560pub.night .msg,.track560pub[data-theme="night"] .msg,html.night .track560pub .msg{background:none;color:#FFB5A8}
.track560pub.night .eyebrow,.track560pub[data-theme="night"] .eyebrow,html.night .track560pub .eyebrow{background:rgba(243,210,122,.16);color:#F3D27A}
.track560pub.night #portrait,.track560pub[data-theme="night"] #portrait,html.night .track560pub #portrait{background:rgba(255,253,249,.1)}
.track560pub.night #portrait img,.track560pub[data-theme="night"] #portrait img,html.night .track560pub #portrait img{border:0;background:rgba(255,253,249,.1);box-shadow:none}
.track560pub.night #orderNo,.track560pub[data-theme="night"] #orderNo,html.night .track560pub #orderNo{background:rgba(255,253,249,.12);color:#FFFDF9}
.track560pub.night #live,.track560pub[data-theme="night"] #live,html.night .track560pub #live{color:#B9CDAE}
.track560pub.night #live.off,.track560pub[data-theme="night"] #live.off,html.night .track560pub #live.off{color:#F3D27A}
.track560pub.night #steps li,.track560pub[data-theme="night"] #steps li,html.night .track560pub #steps li{color:#DCE6EE}
.track560pub.night #steps li[aria-current],.track560pub[data-theme="night"] #steps li[aria-current],html.night .track560pub #steps li[aria-current],
.track560pub.night #steps li[aria-current] strong,.track560pub[data-theme="night"] #steps li[aria-current] strong,html.night .track560pub #steps li[aria-current] strong{color:#FFFDF9}
.track560pub.night #steps .node,.track560pub[data-theme="night"] #steps .node,html.night .track560pub #steps .node{background:#1C2E3F;border-color:rgba(255,253,249,.4)}
.track560pub.night #steps .past .node,.track560pub[data-theme="night"] #steps .past .node,html.night .track560pub #steps .past .node{background:#B9CDAE;color:#1C2E3F}
.track560pub.night #steps li:not(:last-child)::after,.track560pub[data-theme="night"] #steps li:not(:last-child)::after,html.night .track560pub #steps li:not(:last-child)::after{background:rgba(255,253,249,.2)}
.track560pub.night #steps li.past::after,.track560pub[data-theme="night"] #steps li.past::after,html.night .track560pub #steps li.past::after{background:#B9CDAE}
.track560pub.night #steps li small,.track560pub[data-theme="night"] #steps li small,html.night .track560pub #steps li small,
.track560pub.night #steps li .now,.track560pub[data-theme="night"] #steps li .now,html.night .track560pub #steps li .now{background:none;color:#F3D27A}
.track560pub.night #result[data-cancelled="true"] #steps li[aria-current],.track560pub[data-theme="night"] #result[data-cancelled="true"] #steps li[aria-current],html.night .track560pub #result[data-cancelled="true"] #steps li[aria-current],
.track560pub.night #result[data-cancelled="true"] #steps li[aria-current] .node,.track560pub[data-theme="night"] #result[data-cancelled="true"] #steps li[aria-current] .node,html.night .track560pub #result[data-cancelled="true"] #steps li[aria-current] .node{color:#FFB5A8}
.track560pub.night #result[data-cancelled="true"] #steps li[aria-current] small,.track560pub[data-theme="night"] #result[data-cancelled="true"] #steps li[aria-current] small,html.night .track560pub #result[data-cancelled="true"] #steps li[aria-current] small{color:#FFB5A8}
.track560pub.night .track118-access,.track560pub[data-theme="night"] .track118-access,html.night .track560pub .track118-access{background:rgba(243,210,122,.16);border-left-color:#F3D27A;color:#FFFDF9}
.track560pub.night .track118-access a,.track560pub[data-theme="night"] .track118-access a,html.night .track560pub .track118-access a{color:#FFFDF9}
`;
