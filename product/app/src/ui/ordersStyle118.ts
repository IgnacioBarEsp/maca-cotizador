// Estilos v1.18 de las superficies de pedidos (#648): Apartar, Agenda de teléfono y comanda.
// Toma los tokens exactos de #643 por superficie y usa el tema real (html.night / html.still / html.amplio).
import { KIT_DAY_TOKENS, KIT_NIGHT_TOKENS } from '../ui/kit118Tokens';

function declarations(tokens: Record<string, string>): string {
  return Object.entries(tokens).map(([name, value]) => `${name}:${value};`).join('');
}

const DAY = declarations(KIT_DAY_TOKENS as unknown as Record<string, string>);
const NIGHT = declarations(KIT_NIGHT_TOKENS as unknown as Record<string, string>);

export const ordersStyle118: string = `
.orders118{${DAY}width:100%;max-width:100%;--k-cork:#d6b88d;--k-cork-ink:#3a2814;--k-state-ap:#fbe6a0;--k-state-ap-ink:#5b4207;--k-state-arm:#d3e3f7;--k-state-arm-ink:#1e4468;--k-state-listo:#d0ebd4;--k-state-listo-ink:#1c5134;--k-state-cam:#e4d9f5;--k-state-cam-ink:#4b3574;--k-state-ent:#ebe5d6;--k-state-ent-ink:#4b463b;--k-state-cx:#e3e0db;--k-state-cx-ink:#6d2a2a;--k-paper:#fffdf7;--k-paper-line:#e8e0d1;--k-kraft-0:#dcbf98;--k-kraft-1:#cfae84;--k-kraft-ink:#3a2814;--k-kraft-dim:#5a4128;--k-kraft-line:rgb(58 40 20 / .2);--k-kraft-red:#a3402a;--k-kraft-sel:#6e4510;font-family:var(--k-sans);color:var(--k-ink);background:var(--k-bg);}
html.night body .orders118.orders118{${NIGHT}--k-cork:#4a3c2a;--k-cork-ink:#f3e4c7;--k-state-ap:#6d5b2b;--k-state-ap-ink:#fff3c4;--k-state-arm:#2e4d6d;--k-state-arm-ink:#e3f1ff;--k-state-listo:#2e5d42;--k-state-listo-ink:#e4f7e9;--k-state-cam:#4b3b6d;--k-state-cam-ink:#f0e6ff;--k-state-ent:#4a463d;--k-state-ent-ink:#f4efe2;--k-state-cx:#5a3535;--k-state-cx-ink:#ffe5df;--k-paper:#1b2833;--k-paper-line:#3b4f5c;--k-kraft-0:#4d3d29;--k-kraft-1:#433422;--k-kraft-ink:#f3e4c7;--k-kraft-dim:#d8c3a0;--k-kraft-line:rgb(243 228 199 / .2);--k-kraft-red:#ef9a80;--k-kraft-sel:#f0c27a;color:var(--k-ink)!important;background:var(--k-bg)!important;}
.orders118 *,.orders118 *::before,.orders118 *::after{box-sizing:border-box}
.orders118 button,.orders118 input,.orders118 select,.orders118 textarea{font:inherit;color:inherit}
.orders118 button{min-height:48px;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.orders118 :focus-visible{outline:2px solid var(--k-link)!important;outline-offset:3px;border-radius:8px}
.orders118 small{display:block;color:var(--k-dim);font-size:var(--fs-foot);line-height:1.4;overflow-wrap:anywhere}
.orders118 h1,.orders118 h2,.orders118 h3{margin:0;color:var(--k-ink);font-family:var(--k-serif);font-weight:400;line-height:1.12;letter-spacing:0;overflow-wrap:anywhere}
.orders118 h1{font-size:var(--fs-title)}.orders118 h2{font-size:var(--fs-sect)}.orders118 h3{font-size:var(--fs-head)}
.orders118 p{margin:0;line-height:1.5;overflow-wrap:anywhere}
.orders118 .b118-wrap,.orders118 .ag118-wrap,.orders118 .cmd118-wrap{width:100%;max-width:1180px;margin-inline:auto;padding:20px 20px 96px;min-width:0}
.orders118 .b118-top,.orders118 .ag118-head,.orders118 .cmd118-top{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;min-width:0}
.orders118 .b118-back,.orders118 .cmd118-back,.orders118 .ag118-link{display:inline-flex;align-items:center;min-height:48px;padding:0;border:0;background:none;color:var(--k-link);font-weight:600;text-decoration:underline;text-underline-offset:3px}
.orders118 .b118-sub{color:var(--k-dim);font-size:var(--fs-sub);margin-top:4px}
.orders118 .b118-paper,.orders118 .cmd118-hoja{background:var(--k-paper);border:1px solid var(--k-rule);border-radius:var(--k-rCard)}
.orders118 .b118-sec{display:grid;gap:12px;min-width:0;padding:16px 0;border-bottom:1px dashed var(--k-rule)}
.orders118 .b118-sec:last-child{border-bottom:0}
.orders118 .b118-lbl{font-size:var(--fs-foot);font-weight:600;color:var(--k-dim);letter-spacing:.02em}
.orders118 .b118-val{font-size:var(--fs-body);color:var(--k-ink);overflow-wrap:anywhere}
.orders118 .b118-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;align-items:center;width:100%;min-height:56px;padding:10px 12px;border:1px solid var(--k-rule);border-radius:var(--k-rCtl);background:var(--k-raised);text-align:left;color:var(--k-ink)}
.orders118 .b118-row strong{font-weight:600}
.orders118 .b118-row small{grid-column:1/-1}
.orders118 .b118-chev{color:var(--k-dim);font-size:1.2rem}
.orders118 .b118-para{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 12px;border:1px dashed var(--k-rule2);border-radius:var(--k-rCtl);background:var(--k-raised);min-width:0}
.orders118 .b118-para b{font-family:var(--k-serif);font-size:var(--fs-t3);font-weight:400}
.orders118 .b118-para button{min-height:48px;padding:0 8px;border:0;background:none;color:var(--k-link);font-weight:600;text-decoration:underline;text-underline-offset:3px}
.orders118 .b118-cal{position:relative;margin:8px 0 4px;padding:26px 12px 14px;border-radius:10px 10px var(--k-rBtn) var(--k-rBtn);color:var(--k-kraft-ink);background:radial-gradient(circle at 23% 37%,rgb(84 56 28 / .16) 0 .6px,transparent 1.2px) 0 0/37px 29px,radial-gradient(circle at 71% 64%,rgb(255 246 226 / .38) 0 .8px,transparent 1.4px) 5px 9px/23px 31px,repeating-linear-gradient(63deg,transparent 0 29px,rgb(90 60 30 / .05) 29px 30px,transparent 30px 71px),linear-gradient(170deg,var(--k-kraft-0),var(--k-kraft-1));box-shadow:inset 0 1px 0 rgb(255 255 255 / .35),0 1px 2px rgb(60 40 20 / .2),0 12px 20px -14px rgb(60 40 20 / .55);overflow:hidden}
html.night .orders118 .b118-cal{box-shadow:none!important;border:1px solid var(--k-kraft-line)!important}
.orders118 .b118-cal::before{content:"";position:absolute;left:8px;right:8px;top:-1px;height:22px;background:radial-gradient(circle,#4a3520 0 2px,transparent 2.4px) 0 0/18px 26px repeat-x;opacity:.9;pointer-events:none}
html.night .orders118 .b118-cal::before{background:radial-gradient(circle,#15100a 0 2px,transparent 2.4px) 0 0/18px 26px repeat-x}
.orders118 .b118-cal-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 4px 8px;border-bottom:1px dashed var(--k-kraft-line)}
.orders118 .b118-cal-head h3{margin:0;color:var(--k-kraft-ink);font-style:italic;font-size:var(--fs-t3);transform:rotate(-1deg)}
html.night .orders118 .b118-cal-head h3{color:var(--k-kraft-ink)!important}
.orders118 .b118-cal-head button{min-width:48px;min-height:48px;border:0;background:none;color:var(--k-kraft-ink);font-size:1.25rem;border-radius:10px}
html.night .orders118 .b118-cal-head button{color:var(--k-kraft-ink)!important}
.orders118 .b118-cal-head button[aria-disabled="true"]{opacity:.42}
.orders118 .b118-cal-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;text-align:center;margin-top:6px}
.orders118 .b118-cal-wd{color:var(--k-kraft-dim);font-size:var(--fs-cap);font-weight:600;padding:4px 0}
.orders118 .b118-cal-day{position:relative;min-width:48px;min-height:48px;display:grid;place-items:center;border:0;background:none;color:var(--k-kraft-ink);font-variant-numeric:tabular-nums;border-radius:10px}
html.night .orders118 .b118-cal-day{color:var(--k-kraft-ink)!important}
.orders118 .b118-cal-day.today span{box-shadow:inset 0 0 0 1.6px var(--k-kraft-red);border-radius:50% 46% 52% 48%;width:34px;height:34px;display:grid;place-items:center;font-weight:600}
.orders118 .b118-cal-day[aria-pressed="true"]{font-weight:700}
.orders118 .b118-cal-day[aria-pressed="true"]::after{content:"";position:absolute;left:22%;right:22%;bottom:6px;height:2px;border-radius:2px;background:var(--k-kraft-sel)}
.orders118 .b118-cal-day[aria-disabled="true"],.orders118 .b118-cal-day:disabled{opacity:.42;background:none!important;border:0!important;color:var(--k-kraft-ink)!important}
html.night .orders118 .b118-cal-day:disabled{background:none!important;color:var(--k-kraft-ink)!important}
.orders118 .b118-cal-day .dots{position:absolute;bottom:2px;left:50%;transform:translateX(-50%);display:flex;gap:2px}
.orders118 .b118-cal-day .dots i{width:4px;height:4px;border-radius:50%;background:var(--k-kraft-dim)}
.orders118 .b118-cal-empty{min-height:48px}
.orders118 .b118-fields{display:grid;gap:12px;min-width:0}
.orders118 .b118-field{display:grid;gap:6px;min-width:0}
.orders118 .b118-field label{font-size:var(--fs-foot);font-weight:600;color:var(--k-dim)}
.orders118 .b118-field input,.orders118 .b118-field select,.orders118 .b118-field textarea{width:100%;min-width:0;min-height:48px;padding:10px 12px;border:1px solid var(--k-edge);border-radius:var(--k-rCtl);background:var(--k-field);color:var(--k-ink);font-size:16px}
.orders118 .b118-field textarea{min-height:88px;resize:vertical}
.orders118 .b118-field input[aria-invalid="true"],.orders118 .b118-field textarea[aria-invalid="true"]{border-color:var(--k-red)}
.orders118 .b118-err{color:var(--k-red);font-size:var(--fs-foot);font-weight:600}
html.night .orders118 .b118-err{color:var(--k-red)!important}
.orders118 .b118-choices{display:flex;flex-wrap:wrap;gap:8px}
.orders118 .b118-choice{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:8px 14px;border:1px solid var(--k-rule2);border-radius:var(--k-rCtl);background:var(--k-raised);color:var(--k-ink);font-weight:600}
.orders118 .b118-choice[aria-pressed="true"]{border-color:var(--k-sel);background:var(--k-selBg);color:var(--k-ink);box-shadow:inset 0 0 0 1px var(--k-sel)}
html.night .orders118 .b118-choice[aria-pressed="true"]{background:var(--k-selBg)!important;color:var(--k-ink)!important}
.orders118 .b118-foot{position:sticky;bottom:0;z-index:5;display:grid;gap:8px;margin-top:16px;padding:12px 20px calc(12px + env(safe-area-inset-bottom,0px));background:var(--k-bg);border-top:1px solid var(--k-rule)}
.orders118 .b118-foot-inner{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px;max-width:1180px;margin-inline:auto;width:100%}
.orders118 .b118-primary,.orders118 .cmd118-primary{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:56px;padding:12px 18px;border:0;border-radius:var(--k-rBtn);background:var(--k-fill);color:var(--k-fillInk);font-family:var(--k-serif);font-size:17px;font-weight:400;box-shadow:var(--k-fillShadow)}
.orders118 .b118-primary:disabled{opacity:.55;cursor:default}
.orders118 .b118-secondary,.orders118 .cmd118-secondary{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:8px 12px;border:0;background:none;color:var(--k-link);font-weight:600;text-decoration:underline;text-underline-offset:3px}
.orders118 .b118-summary{display:grid;gap:4px;min-width:0}
.orders118 .b118-summary .row{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 16px}
.orders118 .b118-saved{display:grid;gap:12px;padding:18px;border:1px solid var(--k-rule);border-radius:var(--k-rCard);background:var(--k-raised)}
.orders118 .b118-dialog{width:min(520px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:0;border:0;border-radius:var(--k-rSheet);background:var(--k-paper);color:var(--k-ink);box-shadow:var(--k-sheetShadow);overflow:auto}
.orders118 .b118-dialog::backdrop{background:var(--k-scrim)}
.orders118 .b118-dialog-body{display:grid;gap:14px;padding:20px}
.orders118 .b118-dialog-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.orders118 .b118-close{min-width:48px;min-height:48px;border:0;background:none;color:var(--k-link);font-weight:600;text-decoration:underline}
.orders118 .b118-client-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:56px;padding:10px 12px;border:1px solid var(--k-rule);border-radius:var(--k-rCtl);background:var(--k-raised);text-align:left;color:var(--k-ink)}
.orders118 .b118-client-row[aria-pressed="true"]{border-color:var(--k-sel);background:var(--k-selBg)}
.orders118 .b118-client-list{display:grid;gap:8px;max-height:300px;overflow:auto}
.orders118 .b118-ok{color:var(--k-green);font-weight:600}
html.night .orders118 .b118-ok{color:var(--k-green)!important}
/* Agenda Corcho v1.18 */
.orders118 .ag118{display:grid;gap:14px;min-width:0}
.orders118 .ag118-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px}
.orders118 .ag118-menu-btn{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:8px 12px;border:1px solid var(--k-rule2);border-radius:var(--k-rCtl);background:var(--k-raised);color:var(--k-ink);font-weight:600}
.orders118 .ag118-menu{display:grid;gap:12px;padding:14px;border:1px solid var(--k-rule);border-radius:var(--k-rCard);background:var(--k-raised)}
.orders118 .ag118-menu[hidden]{display:none}
.orders118 .ag118-menu-row{display:grid;gap:6px;min-width:0}
.orders118 .ag118-menu-row label{font-size:var(--fs-foot);font-weight:600;color:var(--k-dim)}
.orders118 .ag118-menu-row input,.orders118 .ag118-menu-row select{min-height:48px;width:100%;padding:10px 12px;border:1px solid var(--k-edge);border-radius:var(--k-rCtl);background:var(--k-field);color:var(--k-ink);font-size:16px}
.orders118 .ag118-legend{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:var(--fs-foot);color:var(--k-dim)}
.orders118 .ag118-legend i{display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid var(--k-rule2);margin-right:4px;vertical-align:-2px}
.orders118 .ag118-cork{display:grid;gap:10px;padding:12px;border-radius:var(--k-rCard);background:radial-gradient(circle at 20% 30%,rgb(90 60 30 / .14) 0 1px,transparent 1.4px) 0 0/19px 23px,radial-gradient(circle at 70% 70%,rgb(255 245 225 / .28) 0 1px,transparent 1.4px) 7px 5px/27px 31px,linear-gradient(170deg,var(--k-cork),color-mix(in srgb,var(--k-cork) 82%,#000));border:1px solid var(--k-rule2);min-width:0}
html.night .orders118 .ag118-cork{background:radial-gradient(circle at 20% 30%,rgb(0 0 0 / .2) 0 1px,transparent 1.4px) 0 0/19px 23px,linear-gradient(170deg,var(--k-cork),#3b2f21)!important;border-color:var(--k-rule)!important}
.orders118 .ag118-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:center;width:100%;min-height:72px;padding:12px 14px;border:1px solid rgb(60 40 20 / .22);border-radius:4px;background:var(--state-bg,var(--k-paper));color:var(--state-ink,var(--k-ink));text-align:left;box-shadow:0 1px 0 rgb(0 0 0 / .06),0 5px 10px -8px rgb(60 40 20 / .5);rotate:var(--tilt,0deg)}
.orders118 .ag118-row:hover{rotate:0deg}
.orders118 .ag118-row .ag118-who{font-family:var(--k-serif);font-size:var(--fs-t3);font-weight:400;overflow-wrap:anywhere}
.orders118 .ag118-row .ag118-ramo,.orders118 .ag118-row .ag118-meta{font-size:var(--fs-foot);color:inherit;opacity:.86}
.orders118 .ag118-row .ag118-side{display:grid;justify-items:end;gap:2px;text-align:right}
.orders118 .ag118-row .ag118-time{font-family:var(--k-serif);font-size:var(--fs-head);font-variant-numeric:tabular-nums}
.orders118 .ag118-row .ag118-state{font-size:var(--fs-foot);font-weight:600}
.orders118 .ag118-row .ag118-money{font-size:var(--fs-foot);font-weight:600;font-variant-numeric:tabular-nums}
.orders118 .ag118-st0{--state-bg:var(--k-state-ap);--state-ink:var(--k-state-ap-ink)}
.orders118 .ag118-st1{--state-bg:var(--k-state-arm);--state-ink:var(--k-state-arm-ink)}
.orders118 .ag118-st2{--state-bg:var(--k-state-listo);--state-ink:var(--k-state-listo-ink)}
.orders118 .ag118-st3{--state-bg:var(--k-state-cam);--state-ink:var(--k-state-cam-ink)}
.orders118 .ag118-st4{--state-bg:var(--k-state-ent);--state-ink:var(--k-state-ent-ink)}
.orders118 .ag118-st5{--state-bg:var(--k-state-cx);--state-ink:var(--k-state-cx-ink)}
.orders118 .ag118-row.ag118-st5{border:1px dashed rgb(60 40 20 / .35)}
.orders118 .ag118-empty{padding:24px 12px;text-align:center;color:var(--k-dim)}
.orders118 .ag118-daygroup{display:grid;gap:8px;min-width:0}
.orders118 .ag118-daytitle{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;color:var(--k-cork-ink);font-family:var(--k-serif);font-size:var(--fs-t3);padding:4px 2px}
html.night .orders118 .ag118-daytitle{color:var(--k-cork-ink)!important}
.orders118 .ag118-summary{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;font-size:var(--fs-foot);color:var(--k-dim)}
/* Comanda v1.18 */
.orders118 .cmd118{display:grid;gap:14px;min-width:0}
.orders118 .cmd118-tabla{position:relative;padding:22px 10px 12px;border-radius:var(--k-rCard);background:radial-gradient(circle at 23% 37%,rgb(84 56 28 / .16) 0 .6px,transparent 1.2px) 0 0/37px 29px,radial-gradient(circle at 71% 64%,rgb(255 246 226 / .3) 0 .8px,transparent 1.4px) 5px 9px/23px 31px,linear-gradient(172deg,#cba36c,#b98f59);box-shadow:inset 0 1px 0 rgb(255 255 255 / .28),0 16px 28px -20px rgb(40 25 10 / .6)}
html.night .orders118 .cmd118-tabla{background:radial-gradient(circle at 23% 37%,rgb(0 0 0 / .18) 0 .6px,transparent 1.2px) 0 0/37px 29px,linear-gradient(172deg,#6f5636,#5b4529)!important;box-shadow:none!important}
.orders118 .cmd118-clip{position:absolute;z-index:3;left:50%;top:-8px;width:112px;height:30px;margin-left:-56px;border-radius:8px 8px 14px 14px;background:linear-gradient(180deg,#e2e5e8,#a7aeb5 55%,#80878e);box-shadow:inset 0 1px 0 #fff,0 4px 6px -2px rgb(0 0 0 / .35)}
.orders118 .cmd118-hoja{display:flex;border-radius:4px 4px 8px 8px;background:repeating-linear-gradient(180deg,transparent 0 31px,rgb(40 70 120 / .07) 31px 32px) 0 10px/100% 100% no-repeat,var(--cmd-paper,#fffdf7);box-shadow:0 1px 1px rgb(0 0 0 / .12),0 8px 14px -10px rgb(0 0 0 / .4);overflow:hidden}
.orders118 .cmd118-hoja.st0{--cmd-paper:#fdf6df}.orders118 .cmd118-hoja.st1{--cmd-paper:#eef5fc}.orders118 .cmd118-hoja.st2{--cmd-paper:#eef8f0}.orders118 .cmd118-hoja.st3{--cmd-paper:#f4f0fb}.orders118 .cmd118-hoja.st4{--cmd-paper:#f4f0e6}.orders118 .cmd118-hoja.st5{--cmd-paper:#efedea}
html.night .orders118 .cmd118-hoja{--cmd-paper:#1e2b36!important;color:var(--k-ink)!important}
.orders118 .cmd118-talon{flex:none;width:42px;margin:0;padding:16px 0;writing-mode:vertical-rl;transform:rotate(180deg);display:flex;align-items:center;justify-content:flex-end;gap:6px;border-left:2px dotted rgb(60 40 20 / .32);font:700 1rem/1 ui-monospace,Consolas,monospace;letter-spacing:.14em;color:#b3261e}
html.night .orders118 .cmd118-talon{color:#ff9b8a!important;border-left-color:rgb(255 255 255 / .22)!important}
.orders118 .cmd118-cuerpo{flex:1;min-width:0;padding:10px 14px 16px}
.orders118 .cmd118-head{display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:8px 12px;min-width:0}
.orders118 .cmd118-folio{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;margin-top:6px}
.orders118 .cmd118-folio b{display:inline-flex;align-items:baseline;gap:6px;padding:2px 8px;border:1px dashed rgb(150 60 40 / .45);border-radius:4px;background:rgb(255 252 244 / .7);color:#9a3324;font:700 .95rem/1.3 ui-monospace,Consolas,monospace;letter-spacing:.04em}
html.night .orders118 .cmd118-folio b{background:rgb(255 255 255 / .06)!important;color:#ff9b8a!important;border-color:rgb(255 155 138 / .45)!important}
.orders118 .cmd118-folio button{display:inline-flex;align-items:center;gap:4px;min-height:48px;padding:0 8px;border:0;background:none;color:var(--k-link);font-weight:600;text-decoration:underline;text-underline-offset:3px}
.orders118 .cmd118-state{display:inline-flex;align-items:center;gap:6px;padding:4px 8px;border-radius:8px;background:var(--state-bg,var(--k-raised));color:var(--state-ink,var(--k-ink));font-size:var(--fs-foot);font-weight:600;border:1px solid var(--k-rule2)}
.orders118 .cmd118-grid{display:grid;gap:14px;min-width:0;margin-top:12px}
.orders118 .cmd118-sec{display:grid;gap:8px;min-width:0;padding-top:10px;border-top:1px dashed rgb(80 60 35 / .24)}
.orders118 .cmd118-sec h2{font-size:var(--fs-t3)}
.orders118 .cmd118-row{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px;min-width:0}
.orders118 .cmd118-row b,.orders118 .cmd118-row strong{font-weight:600;overflow-wrap:anywhere}
.orders118 .cmd118-money{font-family:var(--k-serif);font-size:var(--fs-head);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.orders118 .cmd118-pay{display:grid;gap:8px}
.orders118 .cmd118-payline{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px}
.orders118 .cmd118-payline strong{color:var(--k-gold);font-weight:600}
html.night .orders118 .cmd118-payline strong{color:var(--k-gold)!important}
.orders118 .cmd118-actions{position:sticky;bottom:0;z-index:5;display:grid;gap:8px;padding:10px 20px calc(10px + env(safe-area-inset-bottom,0px));background:var(--k-bg);border-top:1px solid var(--k-rule)}
.orders118 .cmd118-actions-inner{display:grid;gap:8px;max-width:1180px;margin-inline:auto;width:100%}
.orders118 .cmd118-linkrow{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center}
.orders118 .cmd118-linkbtn{display:inline-flex;align-items:center;gap:6px;min-height:48px;padding:0;border:0;background:none;color:var(--k-link);font-weight:600;text-decoration:underline;text-underline-offset:3px}
.orders118 .cmd118-danger{color:var(--k-red)!important}
.orders118 .cmd118-dialog{width:min(560px,calc(100vw - 24px));max-height:calc(100dvh - 24px);padding:0;border:0;border-radius:var(--k-rSheet);background:var(--k-paper);color:var(--k-ink);box-shadow:var(--k-sheetShadow);overflow:auto}
.orders118 .cmd118-dialog::backdrop{background:var(--k-scrim)}
.orders118 .cmd118-dialog-body{display:grid;gap:12px;padding:20px}
.orders118 .cmd118-quote-lines{display:grid;gap:6px;margin:0;padding:0;list-style:none}
.orders118 .cmd118-quote-lines li{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px 12px;padding:6px 0;border-bottom:1px solid var(--k-rule)}
.orders118 .b118-wrap .panel,.orders118 .b118-wrap .panel.stack{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}
.orders118 .b118-wrap .msg.warn,.orders118 .b118-wrap .msg{background:var(--k-raised);border:1px solid var(--k-rule2);border-radius:var(--k-rCtl);padding:8px 10px;color:var(--k-ink)}
.orders118 .b118-hint{color:var(--k-dim);font-size:var(--fs-foot);line-height:1.4;overflow-wrap:anywhere}
.orders118 .b118-check{display:flex;align-items:center;gap:10px;min-height:48px;color:var(--k-ink);font-size:var(--fs-body)}
.orders118 .b118-check input{width:22px;height:22px;min-width:22px;accent-color:var(--k-link)}
.orders118 .b118-dialog[open]{display:block;position:fixed;inset:0;margin:auto;z-index:40;overflow:auto}
.orders118 .b118-dialog::backdrop{background:var(--k-scrim)}
.orders118 .b118-choices .b118-choice{flex:1 1 auto}
.orders118 .b118-wrap .split{display:grid;gap:16px;min-width:0}
.orders118 .ag118{display:grid;gap:14px;min-width:0}
.orders118 .ag118-layout{display:grid;gap:16px;min-width:0}
.orders118 .ag118-aside{display:none;min-width:0}
.orders118 .ag118-cal-open .ag118-aside{display:block}
.orders118 .ag118-bloom{display:none}
.orders118 .ag118-cal{display:grid;gap:8px;padding:14px;border:1px solid var(--k-rule);border-radius:var(--k-rCard);background:var(--k-raised);min-width:0}
.orders118 .ag118-cal .agMonth{display:flex;align-items:center;justify-content:space-between;gap:8px}
.orders118 .ag118-cal .agMonth h2{margin:0;font-size:var(--fs-t3)}
.orders118 .ag118-cal .agMonth button{min-width:48px;min-height:48px;border:0;background:none;color:var(--k-link);font-size:1.2rem}
.orders118 .ag118-cal .agDates{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;text-align:center}
.orders118 .ag118-cal .agDates>span{font-size:var(--fs-cap);font-weight:600;color:var(--k-dim);padding:4px 0}
.orders118 .ag118-cal-day{position:relative;min-width:48px;min-height:48px;border:0;border-radius:10px;background:none;color:var(--k-ink);font-variant-numeric:tabular-nums}
.orders118 .ag118-cal-day[aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--k-sel);font-weight:700}
.orders118 .ag118-cal-day.isToday span{box-shadow:inset 0 0 0 1.5px var(--k-red);border-radius:50%;width:32px;height:32px;display:grid;place-items:center}
.orders118 .ag118-count{position:absolute;right:3px;top:3px;min-width:16px;height:16px;padding:0 3px;border-radius:8px;background:var(--k-sel);color:var(--k-fillInk);font-size:10px;line-height:16px;font-weight:700}
.orders118 .ag118-cal .agKey{display:flex;align-items:center;gap:8px;font-size:var(--fs-foot);color:var(--k-dim)}
.orders118 .ag118-cal .agKey i{width:8px;height:8px;border-radius:50%;background:var(--k-sel)}
.orders118 .ag118-menu{display:none;gap:12px;padding:14px;border:1px solid var(--k-rule);border-radius:var(--k-rCard);background:var(--k-raised);min-width:0}
.orders118 .ag118-menu-open{display:grid}
.orders118 .ag118-menu .agControls{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.orders118 .ag118-menu .agTabs{display:flex;flex-wrap:wrap;gap:6px}
.orders118 .ag118-menu .agTab{min-height:48px;padding:6px 10px;border:0;background:none;color:var(--k-ink);font-weight:600}
.orders118 .ag118-menu .agTab[aria-pressed="true"]{box-shadow:inset 0 -3px 0 var(--k-sel)}
.orders118 .ag118-menu .agDate{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:48px;color:var(--k-ink);font-weight:600}
.orders118 .ag118-menu #agField{display:none}
.orders118 .ag118-menu #agField.agOpen{display:flex;align-items:center;gap:8px;min-height:48px;border:1px solid var(--k-edge);border-radius:var(--k-rCtl);padding:0 10px;background:var(--k-field)}
.orders118 .ag118-menu #agField input{flex:1;min-width:0;min-height:48px;border:0;background:transparent;color:var(--k-ink);font-size:16px}
.orders118 .ag118-menu .agLens{min-width:48px;min-height:48px;border:0;background:none;color:var(--k-link)}
.orders118 .ag118-menu .deliveryFilter label{display:grid;gap:6px;color:var(--k-dim);font-size:var(--fs-foot)}
.orders118 .ag118-menu .deliveryFilter select{min-height:48px;border:1px solid var(--k-edge);border-radius:var(--k-rCtl);background:var(--k-field);color:var(--k-ink);font-size:16px;padding:8px}
.orders118 .ag118-legend-item{display:inline-flex;align-items:center;gap:4px}
.orders118 .ag118-legend-item i{display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid var(--k-rule2)}
.orders118 .ag118-legend-item.ag118-st0 i{background:var(--k-state-ap)}
.orders118 .ag118-legend-item.ag118-st1 i{background:var(--k-state-arm)}
.orders118 .ag118-legend-item.ag118-st2 i{background:var(--k-state-listo)}
.orders118 .ag118-legend-item.ag118-st3 i{background:var(--k-state-cam)}
.orders118 .ag118-legend-item.ag118-st4 i{background:var(--k-state-ent)}
.orders118 .ag118-legend-item.ag118-st5 i{background:var(--k-state-cx)}
.orders118 .ag118-row{display:grid;grid-template-columns:44px minmax(0,1fr) minmax(0,auto);grid-template-areas:"photo who side" "photo ramo side" "photo meta side";gap:4px 10px;align-items:center;width:100%;min-height:72px;padding:12px 14px;border:1px solid rgb(60 40 20 / .22);border-radius:6px;background:var(--state-bg,var(--k-paper));color:var(--state-ink,var(--k-ink));text-align:left;box-shadow:0 1px 0 rgb(0 0 0 / .06),0 5px 10px -8px rgb(60 40 20 / .5);rotate:var(--tilt,0deg)}
.orders118 .ag118-row .agPhoto{grid-area:photo;width:44px;height:52px;margin:0;border-radius:22px 22px 4px 4px;overflow:hidden}
.orders118 .ag118-row .agPhoto img{width:100%;height:100%;object-fit:cover}
.orders118 .ag118-row .ag118-who{grid-area:who;font-family:var(--k-serif);font-size:var(--fs-t3);overflow-wrap:anywhere}
.orders118 .ag118-row .ag118-ramo{grid-area:ramo;font-size:var(--fs-foot);color:inherit;opacity:.86;overflow-wrap:anywhere}
.orders118 .ag118-row .ag118-meta{grid-area:meta;font-size:var(--fs-foot);color:inherit;opacity:.86;overflow-wrap:anywhere}
.orders118 .ag118-row .ag118-side{grid-area:side;display:grid;justify-items:end;gap:2px;text-align:right;max-width:44%;min-width:0}
.orders118 .ag118-row .ag118-time{font-family:var(--k-serif);font-size:var(--fs-head);font-variant-numeric:tabular-nums}
.orders118 .ag118-row .ag118-state{display:inline-flex;align-items:center;gap:4px;font-size:var(--fs-foot);font-weight:600}
.orders118 .ag118-row .ag118-state svg{width:14px;height:14px}
.orders118 .ag118-row .ag118-money{font-size:var(--fs-foot);font-weight:600;font-variant-numeric:tabular-nums}
.orders118 .ag118-row .ag118-money b{font-weight:700}
.orders118 .ag118-row .ag118-money.paid{color:var(--k-green)}
.orders118 .ag118-st0{--state-bg:var(--k-state-ap);--state-ink:var(--k-state-ap-ink)}
.orders118 .ag118-st1{--state-bg:var(--k-state-arm);--state-ink:var(--k-state-arm-ink)}
.orders118 .ag118-st2{--state-bg:var(--k-state-listo);--state-ink:var(--k-state-listo-ink)}
.orders118 .ag118-st3{--state-bg:var(--k-state-cam);--state-ink:var(--k-state-cam-ink)}
.orders118 .ag118-st4{--state-bg:var(--k-state-ent);--state-ink:var(--k-state-ent-ink)}
.orders118 .ag118-st5{--state-bg:var(--k-state-cx);--state-ink:var(--k-state-cx-ink)}
.orders118 .ag118-row.ag118-st5{border:1px dashed rgb(60 40 20 / .35)}
.orders118 .ag118-cork{display:grid;gap:10px;padding:12px;border-radius:var(--k-rCard);background:radial-gradient(circle at 20% 30%,rgb(90 60 30 / .14) 0 1px,transparent 1.4px) 0 0/19px 23px,radial-gradient(circle at 70% 70%,rgb(255 245 225 / .28) 0 1px,transparent 1.4px) 7px 5px/27px 31px,linear-gradient(170deg,var(--k-cork),color-mix(in srgb,var(--k-cork) 82%,#000));border:1px solid var(--k-rule2);min-width:0}
.orders118 .ag118-daygroup{display:grid;gap:8px;min-width:0}
.orders118 .ag118-daytitle{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;color:var(--k-cork-ink);font-family:var(--k-serif);font-size:var(--fs-t3);padding:4px 2px}
.orders118 .ag118-empty{padding:24px 12px;text-align:center;color:var(--k-dim)}
.orders118 .ag118-summary{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;font-size:var(--fs-foot);color:var(--k-dim)}
.orders118 .ag118-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 12px}
.orders118 .ag118-top h1{margin:0;font-family:var(--k-serif);font-size:var(--fs-title);font-weight:400}
.orders118 .ag118-menu-btn{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:8px 12px;border:1px solid var(--k-rule2);border-radius:var(--k-rCtl);background:var(--k-raised);color:var(--k-ink);font-weight:600}
.orders118 .ag118-legend{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;font-size:var(--fs-foot);color:var(--k-dim)}
.orders118 .cmd118 .panel,.orders118 .cmd118 .panel.stack{background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important}
.orders118 .cmd118-wrap{max-width:1180px;margin-inline:auto;padding:20px 20px 96px;min-width:0}
.orders118 .cmd118-actions{display:grid;gap:4px;padding:8px 20px calc(8px + env(safe-area-inset-bottom,0px))}
.orders118 .cmd118-actions .cmd118-primary,.orders118 .cmd118-actions .cmd118-secondary{width:100%}
.orders118 .cmd118-hoja{color:var(--k-ink)}
.orders118 .cmd118-talon{color:#b3261e;font:700 .9rem/1 ui-monospace,Consolas,monospace;letter-spacing:.12em;writing-mode:vertical-rl;transform:rotate(180deg);display:flex;align-items:center;justify-content:flex-end;gap:6px;padding:12px 6px;margin:0;border-left:2px dotted rgb(60 40 20 / .32);width:40px;flex:none}
.orders118 .cmd118-cuerpo{flex:1;min-width:0;padding:10px 14px 16px}
.orders118 .cmd118-state{background:var(--k-raised);color:var(--k-ink)}
@media (min-width:851px){
 .orders118 .ag118-layout{grid-template-columns:280px minmax(0,1fr);align-items:start}
 .orders118 .ag118-aside{display:block}
 .orders118 .ag118-menu{display:grid}
 .orders118 .ag118-cork{background:none;border:0;padding:0;gap:0}
 .orders118 .ag118-row{grid-template-columns:minmax(0,1.2fr) minmax(0,1.2fr) minmax(0,1fr) auto;grid-template-areas:"who ramo meta side";border-radius:0;border:0;border-bottom:1px solid var(--k-rule);box-shadow:none;rotate:0deg;background:transparent;color:var(--k-ink);min-height:64px;padding:12px 4px}
 .orders118 .ag118-row .agPhoto{display:none}
 .orders118 .ag118-row .ag118-side{grid-template-columns:auto auto auto;align-items:center;gap:12px;max-width:none}
 .orders118 .b118-wrap .split{grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr)}
}
@media (min-width:851px){
 .orders118 .ag118-cork{grid-template-columns:1fr;gap:0;padding:0}
 .orders118 .cmd118-cuerpo{padding:14px 22px 22px}
 .orders118 .cmd118-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
 .orders118 .cmd118-sec{border-top-style:dotted}
}
@media (prefers-reduced-motion:reduce){
 .orders118 *,.orders118 *::before,.orders118 *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
}
html.still .orders118 *,html.still .orders118 *::before,html.still .orders118 *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
/* F4 Apartar v1.18: tablita de cuatro papeles, hojas y talón con CTA visible */
.orders118 .b118-wrap{display:flex;flex-direction:column;align-items:stretch;width:100%;max-width:760px;margin-inline:auto;gap:8px;min-height:calc(100dvh - 108px);padding-top:0;padding-bottom:0}
.orders118 .b118-head,.orders118 .b118-tabla{width:100%}
.orders118 .b118-head{display:grid;gap:2px;min-width:0}
.orders118 .b118-h1{position:relative;display:inline-block;justify-self:start;padding-bottom:7px;font-family:var(--k-serif);font-size:var(--fs-title);line-height:1.05;color:var(--k-ink)}
.orders118 .b118-h1::after{content:"";position:absolute;left:0;right:10%;bottom:0;height:5px;background:linear-gradient(90deg,#b8892f,#d8b25a 55%,#b8892f);clip-path:polygon(0 48%,100% 18%,100% 72%,0 100%);opacity:.9}
.orders118 .b118-ramo{font-family:var(--k-serif);font-style:italic;font-size:var(--fs-sub);color:var(--k-dim)}
.orders118 .b118-picked{font-size:var(--fs-foot);color:var(--k-dim)}
.orders118 .b118-para{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;width:100%;max-width:480px;margin:6px 0 0;padding:6px 12px 6px 32px;border:0;border-radius:0 6px 6px 0;background:linear-gradient(180deg,#ecd9b6,#dfc79e);color:#2e2213;clip-path:polygon(16px 0,100% 0,100% 100%,16px 100%,0 50%);box-shadow:0 2px 6px -3px rgb(60 40 20 / .35);rotate:-.5deg}
.orders118 .b118-para::before{content:"";position:absolute;left:12px;top:50%;width:9px;height:9px;margin-top:-4.5px;border-radius:50%;background:var(--k-bg);box-shadow:0 0 0 1.5px #8a6a3e}
.orders118 .b118-para-label{font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#6b5236}
.orders118 .b118-para b{font-family:var(--k-serif);font-size:var(--fs-t3);font-weight:400;font-style:italic;color:#2e2213;overflow-wrap:anywhere}
.orders118 .b118-para small{display:inline;margin:0;color:#5a4128;font-size:var(--fs-foot)}
.orders118 .b118-para button{min-height:48px;margin-left:4px;padding:0 8px;border:0;border-left:1.5px dashed rgb(70 50 25 / .35);border-radius:0;background:none;color:#5a3b12;font-weight:600;text-decoration:none}
.orders118 .b118-para select{min-height:48px;max-width:132px;padding:4px 6px;border:1px solid rgb(90 60 30 / .3);border-radius:6px;background:rgb(255 255 255 / .5);color:#3a2814;font:inherit;font-size:var(--fs-foot)}
html.night .orders118 .b118-para{background:linear-gradient(180deg,#5d4a31,#4d3d29)!important;color:#f3e4c7!important}
html.night .orders118 .b118-para b{color:#f3e4c7!important}
html.night .orders118 .b118-para :is(.b118-para-label,.b118-para small,.b118-para button){color:#e0c49a!important}
.orders118 .b118-tabla{position:relative;margin:16px 0 0;padding:24px 10px 10px;border-radius:16px;background:radial-gradient(circle at 23% 37%,rgb(84 56 28 / .16) 0 .6px,transparent 1.2px) 0 0/37px 29px,radial-gradient(circle at 71% 64%,rgb(255 246 226 / .3) 0 .8px,transparent 1.4px) 5px 9px/23px 31px,repeating-linear-gradient(88deg,transparent 0 23px,rgb(90 60 30 / .06) 23px 24px,transparent 24px 61px),linear-gradient(172deg,#cba36c,#b98f59);box-shadow:inset 0 1px 0 rgb(255 255 255 / .28),inset 0 -2px 0 rgb(60 35 10 / .22),0 16px 28px -20px rgb(40 25 10 / .6)}
html.night .orders118 .b118-tabla{background:radial-gradient(circle at 23% 37%,rgb(0 0 0 / .18) 0 .6px,transparent 1.2px) 0 0/37px 29px,linear-gradient(172deg,#6f5636,#5b4529)!important;box-shadow:none!important}
.orders118 .b118-clip{position:absolute;z-index:3;left:50%;top:-12px;width:112px;height:28px;margin-left:-56px;border-radius:8px 8px 14px 14px;background:linear-gradient(180deg,#e2e5e8,#a7aeb5 55%,#80878e);box-shadow:inset 0 1px 0 #fff,0 4px 6px -2px rgb(0 0 0 / .35)}
.orders118 .b118-clip::before{content:"";position:absolute;left:50%;top:-10px;width:48px;height:16px;margin-left:-24px;border:3px solid #8b929a;border-bottom:0;border-radius:11px 11px 0 0}
.orders118 .b118-rows{display:grid;gap:8px;min-width:0}
.orders118 .b118-frow{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:4px 12px;align-items:center;width:100%;min-height:56px;padding:8px 12px;border:1px solid rgb(60 40 20 / .12);border-radius:3px;background:var(--row-bg,#fffdf7);color:var(--row-ink,#2e2213);text-align:left;box-shadow:0 1px 0 rgb(0 0 0 / .08),0 6px 12px -10px rgb(60 40 20 / .55);min-width:0}
.orders118 .b118-row-when,.orders118 .b118-row-pay{--row-bg:#fffdf7;--row-ink:#183551}
.orders118 .b118-row-delivery{--row-bg:#e6cfa8;--row-ink:#2e2213}
.orders118 .b118-row-card{--row-bg:#f7e2df;--row-ink:#3b2530}
html.night .orders118 .b118-row-when,html.night .orders118 .b118-row-pay{--row-bg:#1f2e3a!important;--row-ink:#f2e6d2!important}
html.night .orders118 .b118-row-delivery{--row-bg:#4d3d29!important;--row-ink:#f3e4c7!important}
html.night .orders118 .b118-row-card{--row-bg:#3b2a32!important;--row-ink:#f7e6e9!important}
.orders118 .b118-fi{display:grid;place-items:center;width:26px;height:26px;border-radius:6px;background:rgb(255 255 255 / .55);color:inherit;box-shadow:0 0 0 1px rgb(60 40 20 / .1)}
html.night .orders118 .b118-fi{background:rgb(255 255 255 / .1)!important}
.orders118 .b118-fgrow{display:grid;gap:1px;min-width:0}
.orders118 .b118-flbl{font-size:var(--fs-foot);font-weight:600;color:inherit;opacity:.8}
.orders118 .b118-fval{font-size:var(--fs-body);line-height:1.3;color:inherit;overflow-wrap:anywhere}
.orders118 .b118-row-err{font-size:var(--fs-foot);font-weight:600;color:var(--k-red)}
html.night .orders118 .b118-row-err{color:var(--k-red)!important}
.orders118 .b118-chev{font-size:1.4rem;line-height:1;opacity:.7}
.orders118 .b118-foot{position:sticky;bottom:0;z-index:20;margin:10px -20px 0;padding:10px 20px calc(10px + env(safe-area-inset-bottom,0px));background:var(--k-paper);border-top:1.5px dashed rgb(80 60 35 / .3);box-shadow:0 -12px 24px -18px rgb(60 40 20 / .55)}
.orders118 .b118-foot-inner{display:grid;gap:6px;max-width:1180px;margin-inline:auto;width:100%}
.orders118 .b118-foot .b118-summary{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 16px}
.orders118 .b118-foot .b118-summary>span:first-child{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--k-dim)}
.orders118 .b118-foot .b118-summary b{font-family:var(--k-serif);font-size:var(--fs-money);font-weight:400;font-variant-numeric:tabular-nums;color:var(--k-ink)}
.orders118 .b118-foot .b118-summary small{flex:1 0 100%;display:block;color:var(--k-dim);font-size:var(--fs-foot)}
.orders118 .b118-primary{color:var(--k-fillInk)!important;background:var(--k-fill)!important;border:1.5px solid transparent!important;box-shadow:var(--k-fillShadow)!important}
.orders118 .b118-pending{background:transparent!important;color:var(--k-ink)!important;border-color:var(--k-rule2)!important;box-shadow:none!important}
.orders118 .b118-dialog.b118-sheet[open]{width:min(560px,100vw);max-height:calc(100dvh - 16px);margin:auto auto 0;border-radius:24px 24px 0 0;background:var(--k-paper);color:var(--k-ink);box-shadow:var(--k-sheetShadow)}
@media (min-width:851px){.orders118 .b118-dialog.b118-sheet[open]{margin:auto;border-radius:24px}}
.orders118 .b118-sheet-body{display:grid;gap:14px;padding:16px 18px calc(16px + env(safe-area-inset-bottom,0px))}
.orders118 .b118-sheet-head{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0}
.orders118 .b118-sheet-head h2{margin:0;font-family:var(--k-serif);font-size:var(--fs-sect);font-weight:400}
.orders118 .b118-sheet-foot{position:sticky;bottom:0;display:grid;gap:8px;margin:2px -18px -16px;padding:10px 18px calc(14px + env(safe-area-inset-bottom,0px));background:var(--k-paper);border-top:1.5px dashed rgb(80 60 35 / .25)}
.orders118 .b118-sheet .b118-cal{margin:0}
.orders118 .b118-sheet .b118-fields{gap:10px}
.orders118 .b118-more{display:grid;gap:10px;border:1px solid var(--k-rule);border-radius:var(--k-rCtl);padding:10px 12px;background:var(--k-raised)}
.orders118 .b118-more>summary{min-height:48px;display:flex;align-items:center;font-weight:600;cursor:pointer}
.orders118 .b118-rules .panel{background:transparent!important;border:0!important;padding:0!important}
.orders118 .b118-rules #err:empty{display:none}
/* F6 Agenda Corcho: lista vertical por día, cinta de fecha y post-its con tachuela */
.orders118 .ag118-cork{display:grid;gap:18px;padding:16px 12px 20px;border-radius:10px;background:radial-gradient(circle at 20% 30%,rgb(90 60 30 / .16) 0 1px,transparent 1.4px) 0 0/19px 23px,radial-gradient(circle at 70% 70%,rgb(255 245 225 / .28) 0 1px,transparent 1.4px) 7px 5px/27px 31px,linear-gradient(170deg,var(--k-cork),color-mix(in srgb,var(--k-cork) 82%,#000));border:2px solid rgb(90 60 30 / .35);box-shadow:inset 0 1px 0 rgb(255 255 255 / .25),0 10px 22px -16px rgb(40 25 10 / .6);min-width:0}
html.night .orders118 .ag118-cork{background:radial-gradient(circle at 20% 30%,rgb(0 0 0 / .2) 0 1px,transparent 1.4px) 0 0/19px 23px,linear-gradient(170deg,var(--k-cork),#3b2f21)!important;border-color:var(--k-rule)!important;box-shadow:none!important}
.orders118 .ag118-rowwrap{display:grid;gap:4px;min-width:0}
.orders118 .ag118-quick{display:flex;justify-content:flex-end;gap:8px}
.orders118 .ag118-quickbtn{min-height:40px;padding:4px 10px;border:1px dashed var(--k-rule2);border-radius:8px;background:var(--k-raised);color:var(--k-ink);font-size:var(--fs-foot);font-weight:600}
.orders118 .ag118-quickcancel{color:var(--k-red)}
html.night .orders118 .ag118-quickcancel{color:var(--k-red)!important}
@media (min-width:851px){.orders118 .ag118-rowwrap{grid-template-columns:minmax(0,1fr) auto;align-items:center}.orders118 .ag118-quick{justify-content:flex-start}}
.orders118 .ag118-daygroup{display:grid;gap:12px;min-width:0}
.orders118 .ag118-tape{display:inline-flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;justify-self:start;max-width:100%;padding:4px 14px 3px;background:linear-gradient(180deg,#ecd9b6,#d7bd92);color:#3a2814;border:1px solid rgb(90 60 30 / .2);box-shadow:0 2px 4px rgb(60 40 20 / .2);rotate:-.8deg;clip-path:polygon(7px 0,calc(100% - 7px) 0,100% 50%,calc(100% - 7px) 100%,7px 100%,0 50%);font-family:var(--k-serif);font-size:var(--fs-t3);line-height:1.15}
.orders118 .ag118-tape small{display:inline;color:#5a4128;font-family:var(--k-sans);font-size:var(--fs-foot)}
html.night .orders118 .ag118-tape{background:linear-gradient(180deg,#5d4a31,#4d3d29)!important;color:#f3e4c7!important}
html.night .orders118 .ag118-tape small{color:#d8c3a0!important}
.orders118 .ag118-row{position:relative;display:grid;grid-template-columns:36px minmax(0,1fr) max-content;grid-template-areas:"photo who side" "photo ramo side" "photo meta side";gap:3px 10px;align-items:center;width:100%;min-height:68px;padding:14px 12px 12px;border:0;border-radius:2px 2px 5px 5px;background:var(--state-bg,var(--k-paper));color:var(--state-ink,var(--k-ink));text-align:left;box-shadow:0 1px 0 rgb(0 0 0 / .08),0 8px 14px -10px rgb(60 40 10 / .5);rotate:var(--tilt,0deg);overflow:visible}
.orders118 .ag118-tilt-a{--tilt:-.6deg}
.orders118 .ag118-tilt-b{--tilt:.7deg}
.orders118 .ag118-row::before{content:"";position:absolute;z-index:2;left:50%;top:-6px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffe0d8 0 18%,#c94c3f 46%,#7d241e 100%);box-shadow:0 2px 2px rgb(0 0 0 / .35),inset 0 0 0 1px rgb(60 20 10 / .35)}
.orders118 .ag118-row:hover{rotate:0deg}
.orders118 .ag118-row .agPhoto{grid-area:photo;width:36px;height:44px;margin:0;border-radius:18px 18px 4px 4px;overflow:hidden}
.orders118 .ag118-row .agPhoto img{width:100%;height:100%;object-fit:cover}
.orders118 .ag118-row .ag118-who{grid-area:who;font-family:var(--k-serif);font-size:var(--fs-t3);line-height:1.15;overflow-wrap:anywhere}
.orders118 .ag118-row .ag118-ramo{grid-area:ramo;font-size:var(--fs-foot);line-height:1.3;color:inherit;opacity:.9;overflow-wrap:anywhere}
.orders118 .ag118-row .ag118-meta{grid-area:meta;display:flex;flex-wrap:wrap;gap:0 6px;font-size:var(--fs-foot);line-height:1.3;color:inherit;opacity:.85;overflow-wrap:anywhere}
.orders118 .ag118-row .ag118-meta>span{min-width:0;overflow-wrap:anywhere}
.orders118 .ag118-row .ag118-meta>span:last-child{white-space:nowrap}
.orders118 .ag118-row .ag118-side{grid-area:side;display:grid;justify-items:end;gap:2px;text-align:right;max-width:none;min-width:max-content;white-space:nowrap}
.orders118 .ag118-row .ag118-time{font-family:var(--k-serif);font-size:var(--fs-head);font-variant-numeric:tabular-nums;white-space:nowrap;overflow-wrap:normal;word-break:keep-all}
.orders118 .ag118-row .ag118-state{display:inline-flex;align-items:center;gap:4px;font-size:var(--fs-foot);font-weight:600;white-space:nowrap;overflow-wrap:normal;word-break:keep-all}
.orders118 .ag118-row .ag118-state svg{width:14px;height:14px;flex:none}
.orders118 .ag118-row .ag118-money{font-size:var(--fs-foot);font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap;overflow-wrap:normal;word-break:keep-all}
.orders118 .ag118-row .ag118-money b{font-weight:700}
.orders118 .ag118-row .ag118-money.paid{color:var(--k-green)}
@media (min-width:851px){
 .orders118 .ag118-cork{background:none!important;border:0!important;box-shadow:none!important;padding:0!important;gap:14px}
 .orders118 .ag118-tape{clip-path:none;rotate:0deg;box-shadow:none;padding:2px 8px;background:var(--k-selBg);color:var(--k-ink);border:0}
 html.night .orders118 .ag118-tape{background:var(--k-selBg)!important;color:var(--k-ink)!important}
 .orders118 .ag118-row{grid-template-columns:minmax(0,1.2fr) minmax(0,1.2fr) minmax(0,1fr) auto;grid-template-areas:"who ramo meta side";border-radius:0;border:0;border-bottom:1px solid var(--k-rule);box-shadow:none;rotate:0deg;background:transparent;color:var(--k-ink);min-height:64px;padding:12px 4px}
 .orders118 .ag118-row::before{display:none}
 .orders118 .ag118-row .agPhoto{display:none}
 .orders118 .ag118-row .ag118-side{grid-template-columns:auto auto auto;align-items:center;gap:12px;max-width:none}
}
/* F8 Comanda v1.18: talón, etiqueta de estado, entrega de calendario y billetitos */
.orders118 .cmd118-primary{color:var(--k-fillInk)!important;background:var(--k-fill)!important;border:1.5px solid transparent!important}
.orders118 .cmd118-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px 12px;flex-wrap:wrap}
.orders118 .cmd118-ramo{font-family:var(--k-serif);font-style:italic;color:var(--k-dim);font-size:var(--fs-sub)}
.orders118 .cmd118-head-main .link.back{justify-self:start;min-height:40px}
.orders118 .cmd118-head-main h1{font-size:var(--fs-title)}
.orders118 .cmd118-col{min-width:0}
.orders118 .cmd118-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;min-width:0}
@media (min-width:851px){.orders118 .cmd118-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:20px}}
.orders118 .cmd118-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:10px 16px}
.orders118 .cmd118-head-main{display:grid;gap:4px;min-width:0;flex:1 1 160px}
.orders118 .cmd118-tag{position:relative;display:grid;gap:3px;min-width:120px;max-width:170px;padding:13px 12px 10px;border-radius:3px;background:linear-gradient(180deg,#e6cfa8,#d6bb90);color:#3a2814;box-shadow:0 2px 0 rgb(60 40 20 / .12),0 8px 14px -10px rgb(40 25 10 / .55);rotate:1.5deg;text-align:center;justify-self:end;flex:none}
.orders118 .cmd118-tag::before{content:"";position:absolute;left:50%;top:-11px;width:2px;height:16px;margin-left:-1px;background:#b3261e;box-shadow:0 1px 1px rgb(0 0 0 / .25);rotate:-10deg}
.orders118 .cmd118-tag-word{display:inline-block;justify-self:center;padding:1px 8px;border:2px solid currentColor;border-radius:4px;font-family:var(--k-sans);font-weight:700;font-size:var(--fs-head);line-height:1.25;letter-spacing:.04em;text-transform:uppercase}
.orders118 .cmd118-tag-dots{display:flex;justify-content:center;gap:4px;margin-top:2px}
.orders118 .cmd118-tag-dots i{width:7px;height:7px;border-radius:50%;border:1px solid currentColor;background:transparent}
.orders118 .cmd118-tag-dots i.on{background:currentColor}
.orders118 .cmd118-tag small{display:block;color:#5a4128;font-size:11px;line-height:1.2;text-align:center}
html.night .orders118 .cmd118-tag{background:linear-gradient(180deg,#5d4a31,#4d3d29)!important;color:#f3e4c7!important}
html.night .orders118 .cmd118-tag small{color:#d8c3a0!important}
.orders118 .cmd118-date{display:grid;justify-items:center;flex:none;width:58px;border-radius:4px;overflow:hidden;background:#fffdf7;color:#1d2b38;border:1px solid rgb(60 40 20 / .2);box-shadow:0 2px 0 rgb(60 40 20 / .1),0 5px 9px -6px rgb(0 0 0 / .35)}
.orders118 .cmd118-date small{display:block;width:100%;padding:2px 0;background:#b3261e;color:#fff;text-align:center;font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:10px}
.orders118 .cmd118-date b{font-family:var(--k-serif);font-size:26px;font-weight:400;line-height:1.1}
.orders118 .cmd118-date span{font-size:11px;color:#4a5560;padding-bottom:2px}
html.night .orders118 .cmd118-date{background:#f4efe4!important;color:#1d2b38!important;border-color:rgb(255 255 255 / .2)!important}
.orders118 .cmd118-when{display:flex;gap:12px;align-items:center;min-width:0}
.orders118 .cmd118-when-main{display:grid;gap:3px;min-width:0}
.orders118 .cmd118-when-main b{font-family:var(--k-serif);font-size:var(--fs-t3);font-weight:400;overflow-wrap:anywhere}
.orders118 .cmd118-bills{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px;margin:6px 0 4px}
.orders118 .cmd118-bills i{height:16px;border-radius:2px;border:1.4px dashed rgb(50 80 65 / .55);background:rgb(255 255 255 / .25)}
.orders118 .cmd118-bills i.on{border:1px solid #2f6b44;background:linear-gradient(90deg,rgb(255 255 255 / .28) 0 18%,transparent 18% 82%,rgb(255 255 255 / .28) 82%),#a9d6b2}
html.night .orders118 .cmd118-bills i{border-color:rgb(200 230 210 / .45)!important;background:rgb(255 255 255 / .04)!important}
html.night .orders118 .cmd118-bills i.on{border-color:#a8dcb7!important;background:linear-gradient(90deg,rgb(255 255 255 / .12) 0 18%,transparent 18% 82%,rgb(255 255 255 / .12) 82%),#3d7a52!important}
.orders118 .cmd118-paidline{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:baseline;font-size:var(--fs-foot);color:var(--k-dim)}
.orders118 .cmd118-rest{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px}
.orders118 .cmd118-rest b{font-family:var(--k-serif);font-size:var(--fs-money);font-weight:400;font-variant-numeric:tabular-nums;color:var(--k-gold)}
.orders118 .cmd118-folio b{font-size:var(--fs-foot)}
.orders118 .cmd118-folio small{display:inline;font-size:10px;letter-spacing:.08em;text-transform:uppercase}
/* F9 Mis pedidos v1.18: entregados, archivados y cancelados con foto y sello */
.orders118.misPedidos118>.wrap{width:100%;max-width:1180px;margin-inline:auto;padding:20px 20px 96px;min-width:0}
.orders118.misPedidos118 .k16-mp{display:grid;gap:12px;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none;min-width:0}
.orders118 .k16-sub{margin:0;color:var(--k-dim);font-size:var(--fs-foot)}
.orders118 .sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;border:0}
.orders118 .k16-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin:2px 0 3px}
.orders118 .k16-seg>button{display:inline-flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:0 6px;min-height:48px;padding:4px 2px;border:0;border-radius:0;background:none;color:var(--k-dim);font-size:var(--fs-sub);font-weight:400;line-height:1.2;white-space:normal;overflow-wrap:anywhere}
.orders118 .k16-seg>button[aria-pressed="true"],.orders118 .k16-seg>button[aria-checked="true"]{background:none;color:var(--k-ink)}
.orders118 .k16-tab-w{position:relative;display:inline-block}
.orders118 .k16-seg>button[aria-pressed="true"] .k16-tab-w::after,.orders118 .k16-seg>button[aria-checked="true"] .k16-tab-w::after{content:"";position:absolute;left:-2px;right:-2px;bottom:-4px;height:2px;border-radius:2px;background:var(--k-gold);rotate:-1deg;pointer-events:none}
.orders118 .k16-n{font-variant-numeric:tabular-nums;color:var(--k-dim);font-weight:500;font-size:.85em}
.orders118 .k16-busca{display:flex;align-items:center;gap:8px;min-height:48px;padding:0 12px;border:1px solid var(--k-rule);border-radius:12px;background:var(--k-raised)}
.orders118 .k16-busca svg{width:18px;height:18px;color:var(--k-dim);flex:none}
.orders118 .k16-busca:focus-within{box-shadow:0 0 0 2px var(--k-sel)}
.orders118 .k16-busca input{flex:1;min-width:0;border:0;background:none;padding:12px 0;font-size:16px}
.orders118 .k16-lista{display:grid;gap:12px;min-width:0}
@media (min-width:851px){.orders118 .k16-lista{grid-template-columns:repeat(auto-fill,minmax(21rem,1fr));gap:14px}}
.orders118 .k16-p{border:1px solid var(--k-rule);border-radius:16px;background:var(--k-paper);padding:10px 12px 9px;min-width:0}
.orders118 .k16-pa{display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:12px;align-items:center;width:100%;min-height:56px;padding:0;border:0;background:none;color:inherit;text-align:left}
.orders118 .k16-foto{display:grid;place-items:center;width:58px;height:68px;border-radius:10px;background:#f2ebdd;border:1px solid #e3d8c3;overflow:hidden;margin:0}
.orders118 .k16-foto img{width:100%;height:100%;object-fit:cover}
.orders118 .k16-foto .k16-ramo{width:78%;height:78%;color:var(--k-dim)}
html.night .orders118 .k16-foto{background:#1f2e3a;border-color:var(--k-rule)}
.orders118 .k16-pt{display:flex;flex-direction:column;gap:2px;min-width:0}
.orders118 .k16-pt b{font-family:var(--k-serif);font-size:var(--fs-t3);font-weight:400;line-height:1.2;overflow-wrap:anywhere}
.orders118 .k16-pt small{color:var(--k-dim);font-size:var(--fs-foot);line-height:1.3}
.orders118 .k16-m{display:flex;flex-direction:column;align-items:flex-end;gap:4px;text-align:right}
.orders118 .k16-din{font-weight:600;font-variant-numeric:tabular-nums}
.orders118 .k16-debe{color:var(--k-red);font-size:var(--fs-foot);font-weight:600}
html.night .orders118 .k16-debe{color:var(--k-red)!important}
.orders118 .k16-sello{display:inline-block;padding:2px 7px 1px;border:2px solid currentColor;border-radius:6px;font-weight:700;font-size:.78rem;line-height:1.15;letter-spacing:.08em;text-transform:uppercase;rotate:-5deg;opacity:.92}
.orders118 .k16-ok{color:var(--k-green)}
.orders118 .k16-arch{color:var(--k-link)}
.orders118 .k16-cx{color:var(--k-red)}
.orders118 .k16-acc{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--k-rule)}
.orders118 .k16-b{display:inline-flex;align-items:center;gap:6px;min-height:48px;padding:8px 12px;border:1.5px solid var(--k-rule2);border-radius:10px;background:transparent;color:var(--k-ink);font-weight:600}
.orders118 .k16-b svg{width:18px;height:18px}
.orders118 .k16-tira{color:var(--k-red)}
html.night .orders118 .k16-tira{color:var(--k-red)!important}
.orders118 .k16-vacio{display:grid;justify-items:center;gap:4px;padding:24px 12px;text-align:center;color:var(--k-dim)}
.orders118 .k16-vacio b{color:var(--k-ink);font-family:var(--k-serif);font-size:var(--fs-sect);font-weight:400}
@media (max-width:420px){.orders118 .k16-pa{grid-template-columns:48px minmax(0,1fr)}.orders118 .k16-m{grid-column:1/-1;flex-direction:row;align-items:center;justify-content:flex-start;text-align:left;flex-wrap:wrap}.orders118 .k16-foto{width:48px;height:58px}}
@media (prefers-reduced-motion:reduce){.orders118 .k16-sello{rotate:0deg}}
`;
