// Consulta pública de folio v1.18 (#655, P-134 / D-064): tema de la landing y canon de folio.
// Se agrega después del CSS base de seguimiento para conservar el contrato y reforzar el tema previsto.
export const trackV118Style: string = `
.track560pub{--t-bg:#f5f1ea;--t-paper:#fffdf9;--t-ink:#2e4a63;--t-text:#4a4a4a;--t-dim:#5e6873;--t-line:#d9dad7;--t-edge:#7d8a96;--t-field:#fffdf9;--t-gold:#755b00;--t-gold-bg:#fbf2d3;--t-green:#2f6b4f;--t-green-bg:#edf2e9;--t-danger:#9b2c2c;--t-danger-bg:#fbeeee;--t-serif:"Libre Caslon Text",Caslon,Georgia,serif;--t-sans:"Libre Franklin","Segoe UI",system-ui,sans-serif;min-height:100vh;background:radial-gradient(ellipse 72% 30rem at 8% 0,#dbeaf2c0,transparent 90%),radial-gradient(ellipse 64% 26rem at 96% 0,#f2dcb980,transparent 88%),linear-gradient(180deg,#fffdf9 0,#f5f1ea 68%,#f0e9dd 100%);color:var(--t-ink);font:15px/1.5 var(--t-sans);overflow-wrap:anywhere;color-scheme:light}
.track560pub *{box-sizing:border-box}
.track560pub .wrap,main.track560pub .wrap{width:100%;max-width:1040px;margin:0 auto;padding:24px 20px 44px;display:flex;flex-direction:column;gap:16px;min-width:0}
.track560pub header{max-width:1040px;margin:0 auto;padding:24px 20px 0;text-align:center}
.track560pub .brand{display:inline-flex;align-items:center;justify-content:center;min-width:98px;height:44px;padding:0 18px;border:1px solid var(--t-edge);border-radius:999px;background:var(--t-paper);color:var(--t-ink);font:600 .86rem/1 var(--t-sans);letter-spacing:.14em;text-transform:uppercase;box-shadow:0 2px 8px rgb(46 74 99/.08)}
.track560pub .eyebrow{margin:6px auto 0;color:var(--t-gold);font:600 .78rem/1.3 var(--t-sans);letter-spacing:.12em;text-align:center;text-transform:uppercase}
.track560pub h1,.track560pub h2{font-family:var(--t-serif);font-weight:400;color:var(--t-ink);text-wrap:balance;overflow-wrap:anywhere}
.track560pub h1{margin:0 auto;max-width:22ch;font-size:clamp(2rem,7vw,2.75rem);line-height:1.12;text-align:center}
.track560pub .panel{display:flex;flex-direction:column;gap:12px;width:100%;max-width:34rem;margin:0 auto;padding:20px;border:1px solid var(--t-line);border-radius:18px;background:var(--t-paper);box-shadow:0 2px 4px rgb(46 74 99/.05),0 14px 30px -24px rgb(46 74 99/.45)}
.track560pub form{display:grid;gap:12px;color:var(--t-ink)}
.track560pub form.panel{color:var(--t-ink)}
.track560pub label{display:block;color:var(--t-ink);font:600 .92rem/1.35 var(--t-sans)}
.track560pub input{display:block;width:100%;min-height:50px;margin-top:6px;padding:12px 14px;border:1.5px solid var(--t-edge);border-radius:10px;background:var(--t-field);color:var(--t-ink);font:400 1rem/1.3 var(--t-sans);letter-spacing:.04em;text-transform:uppercase;appearance:none}
.track560pub input::placeholder{color:var(--t-dim);opacity:1}
.track560pub input:focus-visible,.track560pub button:focus-visible,.track560pub a:focus-visible{outline:3px solid #155eef;outline-offset:2px}
.track560pub small{display:block;color:var(--t-dim);font:400 .86rem/1.45 var(--t-sans)}
.track560pub .btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;width:100%;min-height:54px;padding:13px 20px;border:1px solid transparent;border-radius:14px;background:var(--t-ink);color:var(--t-paper);font:400 1.08rem/1.25 var(--t-serif);letter-spacing:.01em;text-decoration:none;box-shadow:0 2px 4px rgb(23 54 85/.16),0 8px 16px -10px rgb(23 54 85/.35);cursor:pointer;touch-action:manipulation}
.track560pub .btn:disabled{background:#b8c0c5;color:#fff;box-shadow:none;cursor:default}
.track560pub .btn.light{width:auto;min-height:48px;margin:0 auto;padding:8px 10px;border:0;border-radius:8px;background:none;color:var(--t-ink);font:600 .92rem/1.35 var(--t-sans);text-decoration:underline;text-underline-offset:4px;text-decoration-color:var(--t-edge);box-shadow:none}
.track560pub button{cursor:pointer;touch-action:manipulation}
.track560pub .msg{margin:0;padding:11px 13px;border-left:3px solid var(--t-danger);background:var(--t-danger-bg);color:var(--t-danger);font:600 .9rem/1.45 var(--t-sans);overflow-wrap:anywhere}
.track560pub #result{display:flex;flex-direction:column;gap:16px;width:100%;max-width:52rem;margin:4px auto 0;padding:20px;border:1px solid var(--t-line);border-radius:18px;background:var(--t-paper);box-shadow:0 2px 4px rgb(46 74 99/.05),0 18px 34px -28px rgb(46 74 99/.5);color:var(--t-ink)}
.track560pub .brandLine{margin:0;color:var(--t-dim);font:600 .78rem/1.3 var(--t-sans);letter-spacing:.1em;text-align:center;text-transform:uppercase}
.track560pub #orderNo{margin:0;color:var(--t-ink);font:400 clamp(1.1rem,3vw,1.3rem)/1.3 var(--t-serif);letter-spacing:.02em;text-align:center;outline:none}
.track560pub .desc{margin:0;color:var(--t-ink);font:400 clamp(1.24rem,4vw,1.5rem)/1.3 var(--t-serif);text-align:center;overflow-wrap:anywhere}
.track560pub .facts{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 14px;margin:2px 0;padding:12px 0;border-top:1px solid var(--t-line);border-bottom:1px solid var(--t-line);color:var(--t-ink);font:400 .94rem/1.4 var(--t-sans)}
.track560pub .facts dt{color:var(--t-dim);font-weight:600}
.track560pub .facts dd{margin:0;font-weight:600;overflow-wrap:anywhere}
.track560pub #portrait{position:relative;display:grid;place-items:center;width:min(68%,240px);margin:0 auto;padding:4px 0 10px}
.track560pub #portrait img{display:block;width:100%;height:auto;aspect-ratio:1.03;object-fit:cover;border:1px solid var(--t-line);border-radius:48% 48% 14px 14px;background:var(--t-photo,#efe5d8);box-shadow:0 14px 22px -18px rgb(46 74 99/.55)}
.track560pub #portrait .spray{position:absolute;right:-12%;bottom:0;width:48%;pointer-events:none;filter:drop-shadow(0 3px 2px rgb(102 64 35/.12))}
.track560pub .spray svg,.track560pub .fallback svg{display:block;width:100%;height:auto}
.track560pub .fallback{width:min(160px,82%);margin:auto;color:var(--t-ink)}
.track560pub #live{display:flex;align-items:center;justify-content:center;gap:8px;margin:0;color:var(--t-green);font:600 .84rem/1.3 var(--t-sans)}
.track560pub #live::before{content:"";width:7px;height:7px;flex:none;border-radius:50%;background:currentColor}
.track560pub #live.off{color:var(--t-gold)}
.track560pub #steps{list-style:none;display:flex;flex-direction:column;gap:0;max-width:24rem;margin:0;padding:0}
.track560pub #steps li{position:relative;display:grid;grid-template-columns:28px minmax(0,1fr);gap:12px;align-items:center;min-height:50px;padding:7px 0;color:var(--t-dim);font:400 .96rem/1.35 var(--t-sans)}
.track560pub #steps li:not(:last-child)::after{content:"";position:absolute;left:13px;top:calc(50% + 12px);width:1px;height:calc(100% - 24px);background:#c9c3b5}
.track560pub #steps li.past::after{background:var(--t-green)}
.track560pub #steps .node{display:grid;place-items:center;place-self:center;width:14px;height:14px;border:1.5px solid var(--t-edge);border-radius:50%;background:var(--t-paper);color:transparent}
.track560pub #steps .past .node{width:20px;height:20px;border:0;border-radius:50%;background:var(--t-green);color:var(--t-paper)}
.track560pub #steps .past .node::before{content:"";width:8px;height:4px;border:solid currentColor;border-width:0 0 1.8px 1.8px;transform:translateY(-1px) rotate(-45deg)}
.track560pub #steps li[aria-current]{color:var(--t-ink);padding-block:9px}
.track560pub #steps li[aria-current] .node{width:26px;height:28px;border:0;border-radius:0;background:transparent;color:var(--t-gold)}
.track560pub #steps li[aria-current] .node svg{width:25px;height:28px}
.track560pub #steps li small{display:block;margin:0;color:var(--t-gold);font:600 .78rem/1.35 var(--t-sans);letter-spacing:.04em;text-transform:uppercase}
.track560pub #steps li strong{display:block;color:currentColor;font:400 1.28rem/1.3 var(--t-serif)}
.track560pub #result[data-cancelled="true"] #live{color:var(--t-dim)}
.track560pub #result[data-cancelled="true"] #live::before{background:var(--t-dim)}
.track560pub #result[data-cancelled="true"] #steps li[aria-current]{color:var(--t-danger)}
.track560pub #result[data-cancelled="true"] #steps li[aria-current] .node{color:var(--t-danger)}
.track560pub #result[data-cancelled="true"] #steps li[aria-current] small{color:var(--t-danger)}
.track560pub #another{display:block;margin:2px auto 0;color:var(--t-ink);font:600 .92rem/1.35 var(--t-sans);text-align:center}
.track560pub .sr{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
.track560pub .track118-note{margin:0 auto;max-width:34rem;color:var(--t-dim);font:400 .86rem/1.45 var(--t-sans);text-align:center}
@media (max-width:420px){
  .track560pub .wrap,main.track560pub .wrap{padding:18px 16px 34px}
  .track560pub header{padding:18px 16px 0}
  .track560pub .panel{padding:18px 16px}
  .track560pub #result{padding:18px 16px}
  .track560pub #steps li strong{font-size:1.16rem}
}
@media (min-width:840px){
  .track560pub header{padding-top:34px}
  .track560pub .eyebrow{margin-top:10px}
  .track560pub #result{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:clamp(24px,5vw,64px);align-items:center;margin-top:16px;padding:30px}
  .track560pub #result #portrait{width:min(100%,350px);grid-row:1 / span 2}
  .track560pub #result .brandLine,.track560pub #result #orderNo,.track560pub #result .desc{text-align:left}
  .track560pub #result #orderNo{font-size:1.35rem}
  .track560pub #result #live{justify-content:flex-start}
  .track560pub #result #steps{max-width:none;margin-top:4px}
}
@media (prefers-reduced-motion:no-preference){
  .track560pub #result,.track560pub form.panel{animation:track560enter .32s ease-out}
  .track560pub #steps li[aria-current] strong{animation:track560enter .28s ease-out}
  .track560pub #steps li[aria-current] .node svg{animation:track560open .4s cubic-bezier(.2,.8,.34,1.2)}
}
@media (prefers-reduced-motion:reduce){
  .track560pub *,.track560pub *::before,.track560pub *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important;transform:none!important}
}
html.still .track560pub *,html.still .track560pub *::before,html.still .track560pub *::after{animation:none!important;transition:none!important;transform:none!important}
@media (forced-colors:active){
  .track560pub .brand,.track560pub #steps .past .node{background:CanvasText;color:Canvas}
  .track560pub #steps .past .node::before{color:Canvas}
}
.track560pub.night,.track560pub[data-theme="night"],html.night .track560pub{--t-bg:#16232d;--t-paper:#263946;--t-ink:#f2e6d2;--t-text:#e7dfd2;--t-dim:#c6c0b4;--t-line:#3b4f5c;--t-edge:#90a2aa;--t-field:#1c2c38;--t-gold:#efc17b;--t-gold-bg:#38302b;--t-green:#a9d8b7;--t-green-bg:#1f352c;--t-danger:#ffb5a8;--t-danger-bg:#3c2428;--t-photo:#2b3b46;color-scheme:dark;background:radial-gradient(ellipse 70% 30rem at 0 0,#243e4e,transparent 90%),radial-gradient(ellipse 58% 28rem at 100% 0,#372e2a,transparent 88%),#16232d;color:var(--t-ink)}
.track560pub.night .brand,.track560pub[data-theme="night"] .brand,html.night .track560pub .brand{background:#1c2c38;color:var(--t-ink);border-color:var(--t-edge);box-shadow:none}
.track560pub.night .panel,.track560pub[data-theme="night"] .panel,html.night .track560pub .panel,
.track560pub.night #result,.track560pub[data-theme="night"] #result,html.night .track560pub #result{background:var(--t-paper);border-color:var(--t-line);box-shadow:none}
.track560pub.night input,.track560pub[data-theme="night"] input,html.night .track560pub input{background:var(--t-field);color:var(--t-ink);border-color:var(--t-edge)}
.track560pub.night input::placeholder,.track560pub[data-theme="night"] input::placeholder,html.night .track560pub input::placeholder{color:var(--t-dim)}
.track560pub.night .btn,.track560pub[data-theme="night"] .btn,html.night .track560pub .btn{background:var(--t-ink);color:#16232d;box-shadow:none}
.track560pub.night .btn:disabled,.track560pub[data-theme="night"] .btn:disabled,html.night .track560pub .btn:disabled{background:#41515b;color:#c8c8c8}
.track560pub.night .btn.light,.track560pub[data-theme="night"] .btn.light,html.night .track560pub .btn.light{background:none;color:var(--t-ink)}
.track560pub.night .msg,.track560pub[data-theme="night"] .msg,html.night .track560pub .msg{background:var(--t-danger-bg);color:var(--t-danger)}
.track560pub.night #portrait img,.track560pub[data-theme="night"] #portrait img,html.night .track560pub #portrait img{border-color:var(--t-line);background:var(--t-photo)}
.track560pub.night #steps li,.track560pub[data-theme="night"] #steps li,html.night .track560pub #steps li{color:var(--t-dim)}
.track560pub.night #steps li[aria-current],.track560pub[data-theme="night"] #steps li[aria-current],html.night .track560pub #steps li[aria-current]{color:var(--t-ink)}
.track560pub.night #steps .node,.track560pub[data-theme="night"] #steps .node,html.night .track560pub #steps .node{background:var(--t-paper);border-color:var(--t-edge)}
.track560pub.night #steps .past .node,.track560pub[data-theme="night"] #steps .past .node,html.night .track560pub #steps .past .node{background:var(--t-green);color:#16232d}
.track560pub.night #steps li:not(:last-child)::after,.track560pub[data-theme="night"] #steps li:not(:last-child)::after,html.night .track560pub #steps li:not(:last-child)::after{background:#53646d}
.track560pub.night #steps li.past::after,.track560pub[data-theme="night"] #steps li.past::after,html.night .track560pub #steps li.past::after{background:var(--t-green)}
.track560pub.night #steps li[aria-current] small,.track560pub[data-theme="night"] #steps li[aria-current] small,html.night .track560pub #steps li[aria-current] small{background:var(--t-gold-bg)}
.track560pub.night #result[data-cancelled="true"] #steps li[aria-current],.track560pub[data-theme="night"] #result[data-cancelled="true"] #steps li[aria-current],html.night .track560pub #result[data-cancelled="true"] #steps li[aria-current]{color:var(--t-danger)}
`;
