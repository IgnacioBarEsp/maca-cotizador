// Marco web v1.18 (P-134). CSS scoped bajo .m118-frame para no tocar otras pantallas.
// Valores copiados del canon privado (proto-fotos.html y taller-v1.18.html).

export type Frame118FontUrls = {
  caslon: string;
  franklin400: string;
  franklin600: string;
};

export function frame118FontCss(urls: Frame118FontUrls): string {
  const f = (family: string, weight: string, url: string) =>
    `@font-face{font-family:"${family}";src:url("${url}") format("woff2");font-weight:${weight};font-style:normal;font-display:swap}`;
  return [
    f('MCaslon', '400', urls.caslon),
    f('MFranklin', '400', urls.franklin400),
    f('MFranklin', '600', urls.franklin600),
    // Alias del taller exterior: misma tipografía real que el canon.
    f('Serif', '400', urls.caslon),
    f('Agenda Caslon', '400', urls.caslon),
    f('Sans', '400', urls.franklin400),
    f('Sans', '600', urls.franklin600),
    f('Sans', '700', urls.franklin600),
    f('Agenda Jakarta', '400', urls.franklin400),
    f('Agenda Jakarta', '500', urls.franklin400),
    f('Agenda Jakarta', '600', urls.franklin600),
    f('Agenda Jakarta', '700', urls.franklin600),
  ].join('\n');
}

const GRAIN_DAY = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .33 0 0 0 0 .27 0 0 0 0 .2 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const GRAIN_NIGHT = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";
const SPRIG_DAY = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 18'%3E%3Cg fill='none' stroke='%23a67c3c' stroke-width='1.25' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 16C7 12 10 8 15 3'/%3E%3Cpath d='M8.5 10.5c-.5-3 1-5.2 3.6-5.8.4 2.7-1 5-3.6 5.8Z' fill='%23c49b5f' fill-opacity='.34'/%3E%3Cpath d='M6 13c-2.6-.6-4-2.5-3.9-5 2.6.4 4.1 2.4 3.9 5Z' fill='%23c49b5f' fill-opacity='.34'/%3E%3C/g%3E%3C/svg%3E\")";
const SPRIG_NIGHT = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 18'%3E%3Cg fill='none' stroke='%23efc17b' stroke-width='1.25' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M3 16C7 12 10 8 15 3'/%3E%3Cpath d='M8.5 10.5c-.5-3 1-5.2 3.6-5.8.4 2.7-1 5-3.6 5.8Z' fill='%23efc17b' fill-opacity='.34'/%3E%3Cpath d='M6 13c-2.6-.6-4-2.5-3.9-5 2.6.4 4.1 2.4 3.9 5Z' fill='%23efc17b' fill-opacity='.34'/%3E%3C/g%3E%3C/svg%3E\")";

export const frame118Style: string = `
.m118-frame{
  --m118-serif:"MCaslon",Georgia,serif;
  --m118-sans:"MFranklin","Segoe UI",system-ui,sans-serif;
  --m118-serif-alias:"Serif","MCaslon",Georgia,serif;
  --m118-sans-alias:"Sans","MFranklin","Segoe UI",system-ui,sans-serif;
  --m118-t:1;--m118-td:1;
  --m118-rCtl:10px;--m118-rBtn:14px;--m118-rCard:18px;--m118-rSheet:24px;
  --m118-bg:#fbf8f1;
  --m118-bgimg:radial-gradient(43% 30rem at 21% 0,#f2dcb980,#f2dcb900 94%),radial-gradient(58% 30rem at 89% 0,#dbeaf2c0,#dbeaf200 90%),linear-gradient(180deg,#fffcf6,#f7f2e8 70rem);
  --m118-grain:${GRAIN_DAY};
  --m118-ink:#183551;--m118-dim:#516173;--m118-rule:#e1d9ca;--m118-rule2:#8e8474;--m118-edge:#778692;--m118-field:#fffdf7;
  --m118-fill:linear-gradient(155deg,#2c5475,#173654 78%);--m118-fillInk:#fffef9;
  --m118-fillShadow:0 2px 4px #17365529,0 7px 14px -9px #1736556b;
  --m118-link:#204766;--m118-focus:#204766;--m118-gold:#805110;--m118-green:#286048;--m118-red:#972e31;
  --m118-selBg:#f5ebd5;--m118-sel:#95652a;--m118-hover:#f3ede2;
  --m118-raised:#fffdf8;--m118-raisedImg:linear-gradient(108deg,#fff5df,#fffdf8 38%,#fffefa 65%,#edf4f7);
  --m118-scrim:#18283a6b;--m118-sheetShadow:0 -12px 32px -10px #18355155;
  --m118-toast:#183551;--m118-toastInk:#fffef9;--m118-toastLink:#f6dca8;
  --m118-chrome:#faf5ea;--m118-gLine:#cfbca0;--m118-gSoft:#dbcfbb;--m118-nav:#45586a;--m118-navOn:#153854;
  --m118-tabOn:linear-gradient(180deg,#f6ead0 0%,#efe0be 100%);
  --m118-sprig:${SPRIG_DAY};
  --m118-paper:#fffdf9;--m118-paperInk:#2e4a63;--m118-paperMuted:#5e6873;--m118-paperGold:#755b00;--m118-paperLine:#e4dccd;
  --m118-photo:#efe5d8;--m118-photoEdge:#c9b59a;--m118-figure:#1c2630;
  /* Nombres del canon para las vistas que copien CSS v1.18 dentro del marco. */
  --t:1;--td:1;--dock:4.25rem;--barH:0px;
  --ink:#183551;--dim:#516173;--rule:#e1d9ca;--rule2:#8e8474;--edge:#778692;--field:#fffdf7;
  --fill:linear-gradient(155deg,#2c5475,#173654 78%);--fillInk:#fffef9;
  --fillShadow:0 2px 4px #17365529,0 7px 14px -9px #1736556b;
  --link:#204766;--focus:#204766;--gold:#805110;--green:#286048;--red:#972e31;
  --selBg:#f5ebd5;--sel:#95652a;--selMark:#95652a;--hover:#f3ede2;
  --raised:#fffdf8;--raisedImg:linear-gradient(108deg,#fff5df,#fffdf8 38%,#fffefa 65%,#edf4f7);
  --scrim:#18283a6b;--sheetShadow:0 -12px 32px -10px #18355155;
  --toast:#183551;--toastInk:#fffef9;--toastLink:#f6dca8;
  --fTitle:"MCaslon",Georgia,serif;--wTitle:400;--fBody:"MFranklin","Segoe UI",system-ui,sans-serif;
  --fMoney:"MCaslon",Georgia,serif;--wMoney:400;--fName:"MCaslon",Georgia,serif;--wName:400;
  --paper:#fffdf9;--paperInk:#2e4a63;--paperMuted:#5e6873;--paperGold:#755b00;--paperLine:#e4dccd;
  --photo:#efe5d8;--photoEdge:#c9b59a;--figure:#1c2630;
  --rCtl:10px;--rBtn:14px;--rCard:18px;--rSheet:24px;--rFill:10px;
  position:fixed;inset:0;z-index:1;display:flex;flex-direction:column;overflow:hidden;
  background-color:var(--m118-bg);
  background-image:var(--m118-grain),var(--m118-bgimg);
  background-size:180px 180px,auto,auto,auto;
  background-repeat:repeat,no-repeat,no-repeat,no-repeat;
  background-attachment:scroll;
  color:var(--m118-ink);
  font:400 16px/1.5 var(--m118-sans);
  -webkit-text-size-adjust:100%;overflow-wrap:break-word;
}
.m118-frame.m118-night{
  --m118-bg:#16232d;
  --m118-bgimg:radial-gradient(70% 32rem at 0 0,#243e4e,#16232d00),radial-gradient(57% 32rem at 100% 0,#372e2a,#16232d00);
  --m118-grain:${GRAIN_NIGHT};
  --m118-ink:#f2e6d2;--m118-dim:#cdc6b8;--m118-rule:#3b4f5c;--m118-rule2:#8e8474;--m118-edge:#90a2aa;--m118-field:#1c2c38;
  --m118-fill:linear-gradient(150deg,#f3e6d2,#e6d3b3);--m118-fillInk:#16232d;--m118-fillShadow:none;
  --m118-link:#c8dfee;--m118-focus:#c8dfee;--m118-gold:#efc17b;--m118-green:#a9d8b7;--m118-red:#ffb5a8;
  --m118-selBg:#38302b;--m118-sel:#efc17b;--m118-hover:#20323f;
  --m118-raised:#263946;--m118-raisedImg:linear-gradient(115deg,#263946,#202e39 66%,#302f31);
  --m118-scrim:#05090dcc;--m118-sheetShadow:0 -12px 32px -10px #000000a6;
  --m118-toast:#0b141b;--m118-toastInk:#f2e6d2;--m118-toastLink:#c8dfee;
  --m118-chrome:#1a2934;--m118-gLine:#7a6c51;--m118-gSoft:#534f43;--m118-nav:#cdc6b8;--m118-navOn:#efc17b;
  --m118-tabOn:linear-gradient(180deg,#3b3229 0%,#2f2822 100%);
  --m118-sprig:${SPRIG_NIGHT};
  --m118-paper:#e9e1d3;--m118-paperLine:#cfc5b3;
  --ink:#f2e6d2;--dim:#cdc6b8;--rule:#3b4f5c;--edge:#90a2aa;--field:#1c2c38;
  --fill:linear-gradient(150deg,#f3e6d2,#e6d3b3);--fillInk:#16232d;--fillShadow:none;
  --link:#c8dfee;--focus:#c8dfee;--gold:#efc17b;--green:#a9d8b7;--red:#ffb5a8;
  --selBg:#38302b;--sel:#efc17b;--selMark:#efc17b;--hover:#20323f;
  --raised:#263946;--raisedImg:linear-gradient(115deg,#263946,#202e39 66%,#302f31);
  --scrim:#05090dcc;--sheetShadow:0 -12px 32px -10px #000000a6;
  --toast:#0b141b;--toastInk:#f2e6d2;--toastLink:#c8dfee;
  --paper:#e9e1d3;--paperLine:#cfc5b3;
}
.m118-frame *,.m118-frame *::before,.m118-frame *::after{box-sizing:border-box}
.m118-frame button{font:inherit;color:inherit;cursor:pointer}
.m118-frame a{color:inherit}
.m118-frame :focus-visible{outline:2px solid var(--m118-focus);outline-offset:2px}
.m118-frame h1,.m118-frame h2,.m118-frame h3,.m118-frame p{margin:0}
.m118-frame h1,.m118-frame h2,.m118-frame h3{font-weight:400;text-wrap:balance}
.m118-frame h1{font:var(--wTitle) calc(var(--h1,2rem)*var(--td))/1.12 var(--fTitle);letter-spacing:var(--trackT,0)}
.m118-frame .h2{font:400 calc(1.375rem*var(--td))/1.25 var(--fTitle)}
.m118-frame .h3{font:400 calc(1.125rem*var(--td))/1.3 var(--fName)}
.m118-frame .small{font-size:calc(.8125rem*var(--t));line-height:1.45;color:var(--dim)}
.m118-frame .strong{font-weight:600}
.m118-frame .money{font-family:var(--fMoney);font-weight:var(--wMoney);font-variant-numeric:tabular-nums lining-nums;color:var(--ink)}
.m118-frame .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.m118-frame .m118-viewport{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;position:relative;scrollbar-width:none;-ms-overflow-style:none}
.m118-frame .m118-viewport::-webkit-scrollbar{display:none;width:0;height:0}
.m118-frame .m118-top{
  flex:none;height:85px;position:relative;z-index:30;
  background:linear-gradient(108deg,#fff5df 0%,#fffdf8 32%,#fffefa 62%,#edf4f7 100%);
  border-bottom:1px solid #dfd5c3;
  box-shadow:none;
  color:#183551;font:15.36px/1.5 "Sans","MFranklin","Segoe UI",system-ui,sans-serif;
}
.m118-frame .m118-bar{width:min(91%,1240px);margin:auto;min-height:84px;display:flex;align-items:center;gap:12px;justify-content:space-between}
.m118-frame .m118-brand{
  display:flex;align-items:center;justify-content:center;gap:9px;
  width:154px;height:calc(154px * .333);min-height:48px;flex-shrink:0;
  border:0;border-radius:4px;padding:0;background:none;color:#183551;
  font:400 32px/1 serif;letter-spacing:normal;
}
.m118-frame .m118-wordmark{
  display:block;width:100%;height:calc(154px * .332);
  background:linear-gradient(130deg,#173653 12%,#365875 49%,#183754 83%);
  -webkit-mask:var(--m118-logo) center top / 100% auto no-repeat;
  mask:var(--m118-logo) center top / 100% auto no-repeat;
}
.m118-frame .m118-top .m118-nav{
  display:flex;align-items:center;align-self:stretch;height:84px;gap:clamp(12px,2.4vw,42px);
  font-family:"Agenda Jakarta","Sans",Arial,sans-serif;
  --metal:#966829;--active:#153854;
}
.m118-frame .m118-top .m118-tab{
  position:relative;display:flex;align-items:center;justify-content:center;gap:9px;
  height:100%;min-height:48px;min-width:48px;padding:0 3px;border:0;border-radius:0;background:none;
  font:500 calc(.94rem*var(--m118-t))/1.35 "Agenda Jakarta","Sans",Arial,sans-serif;color:#45586a;
  white-space:nowrap;
}
.m118-frame .m118-top .m118-tab.on{font-weight:700;color:var(--active)}
.m118-frame .m118-top .m118-tab>svg:not(.m118-sepal){width:25px;height:25px;flex:none;border-radius:0;background:none;padding:0;display:block}
.m118-frame .m118-top .m118-tab.on .m118-ink{fill:#f4d089}
.m118-frame .m118-top .m118-tab.on .m118-cover{fill:var(--active)}
.m118-frame .m118-top .m118-tab.on .m118-page{stroke:#fff9e9;stroke-width:1.3}
.m118-frame .m118-top .m118-tab.on .m118-wire{stroke:var(--metal);stroke-width:2.3}
.m118-frame .m118-top .m118-tab.on .m118-petals{fill:#f4d089;stroke:#f4d089;stroke-width:.8}
.m118-frame .m118-sepal{
  position:absolute;bottom:6px;left:50%;transform:translateX(-50%);
  width:100%;max-width:102px;height:15px;pointer-events:none;color:var(--metal);display:block;
}
.m118-frame .m118-top .m118-tab:focus-visible{outline:2px solid var(--metal);outline-offset:-3px;border-radius:4px}
.m118-frame .m118-top .m118-actions{display:flex;align-items:center;gap:6px;flex-wrap:nowrap}
.m118-frame .m118-top .m118-icon{
  position:relative;display:flex;align-items:center;justify-content:center;
  width:48px;height:48px;min-width:48px;border:0;border-radius:50%;background:none;padding:0;color:#193a56;
  font:700 15.36px/1.3 "Sans","MFranklin","Segoe UI",system-ui,sans-serif;
}
.m118-frame .m118-top .m118-icon svg{width:24px;height:24px;flex:none;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;display:block}
.m118-frame .m118-top .m118-overdue{
  position:absolute;top:1px;right:0;min-width:19px;padding:1px 4px;text-align:center;
  font:600 12px/1.4 "Sans","MFranklin","Segoe UI",system-ui,sans-serif;border-radius:20px;
  color:#fff6e9;background:#893923;letter-spacing:0;
}
.m118-frame .m118-top .m118-dot{position:absolute;top:7px;right:9px;width:10px;height:10px;border-radius:100%;background:#a1641d;border:1.5px solid #fffcf6}
.m118-frame .m118-top .m118-person{
  position:relative;display:grid;place-items:center;width:48px;height:48px;min-width:48px;flex:none;
  border:0;border-radius:50%;padding:0;overflow:visible;
  background:#fffdf8;color:#173653;
  font:400 18.24px/1 "Agenda Caslon",serif,serif;
}
.m118-frame .m118-top .m118-person>img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.m118-frame .m118-top .m118-person svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;display:block}
.m118-frame .m118-top .m118-person .m118-ring{position:absolute;inset:-4px;width:calc(100% + 8px);height:calc(100% + 8px);pointer-events:none;overflow:visible}
.m118-frame .m118-top .m118-person .m118-ring path{fill:none;stroke:#8e8474;stroke-width:1.3;stroke-linecap:round;vector-effect:non-scaling-stroke}
.m118-frame .m118-appbar{padding:.25rem .5rem 0 .75rem}
.m118-frame .m118-appbar .m118-in{display:flex;align-items:center;justify-content:space-between;gap:.5rem;min-height:3.75rem;width:100%;margin:0 auto}
.m118-frame .m118-back{
  display:inline-flex;align-items:center;gap:.4rem;min-height:3rem;min-width:3rem;
  padding:0 .5rem 0 .25rem;border:0;border-radius:var(--rCtl,10px);background:none;
  color:var(--link,var(--m118-link));font-family:var(--fBody,var(--m118-sans));font-size:calc(.9375rem*var(--t,1));font-weight:600;line-height:1.5;
  text-align:left;
}
.m118-frame .m118-back svg{width:1.25rem;height:1.25rem;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;display:block}
.m118-frame .m118-kebab{width:3rem;height:3rem;min-width:3rem;min-height:3rem;display:grid;place-items:center;border:0;border-radius:var(--rCtl,10px);background:none;color:var(--ink);padding:0}
.m118-frame .m118-kebab svg{width:1.25rem;height:1.25rem;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.m118-frame .m118-main{position:relative;padding:0 1.25rem 24px}
.m118-frame .m118-main.m118-main-home{padding:24px 1.25rem calc(4.25rem + 24px)}
.m118-frame .m118-wrap{width:100%;max-width:45rem;margin:0 auto}
.m118-frame .m118-wrap.m118-wide{max-width:70rem}
.m118-frame .m118-sent-scene .m118-sent-top{margin-left:-.5rem}
.m118-frame .m118-wrap.m118-has-corner{position:relative}
.m118-frame .m118-wrap.m118-has-corner>h1:first-of-type,.m118-frame .m118-h1-corner{padding-right:6.1rem}
.m118-frame .m118-dock{
  display:grid;grid-template-columns:repeat(4,1fr);position:absolute;z-index:20;left:0;right:0;bottom:0;height:4.25rem;
  padding:0 .55rem .4rem;
  background-color:var(--m118-chrome);background-image:var(--m118-grain);
  border:1px solid var(--m118-gSoft);border-top:3px double var(--m118-gLine);border-bottom:0;
  border-radius:18px 18px 0 0;
  box-shadow:0 -6px 18px -10px rgb(60 45 25 / .24);
  touch-action:pan-y;
}
.m118-frame.m118-night .m118-dock{box-shadow:none}
.m118-frame .m118-dock .m118-dtab{
  position:relative;display:grid;place-items:center;align-content:center;gap:.15rem;
  margin:0 .2rem;padding:.35rem 0 0;min-height:3rem;border:0;border-radius:0 0 14px 14px;background:none;
  font-family:var(--m118-sans);font-size:calc(.75rem*var(--t,1));font-weight:400;line-height:1.5;color:var(--m118-nav);
  white-space:nowrap;
}
.m118-frame .m118-dock .m118-dtab svg.m118-di{width:1.25rem;height:1.25rem;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;display:block}
.m118-frame .m118-dock .m118-dtab[aria-current]{color:var(--m118-ink);font-weight:600;margin-top:-1px;border:1px solid var(--m118-gSoft);border-top:0;background-color:var(--m118-chrome);background-image:var(--m118-grain),var(--m118-tabOn);box-shadow:inset 0 -2px 0 var(--m118-sel),0 3px 6px -3px rgb(60 45 25 / .22)}
.m118-frame.m118-night .m118-dock .m118-dtab[aria-current]{box-shadow:inset 0 -2px 0 var(--m118-sel)}
.m118-frame .m118-dock .m118-dtab[aria-current]::after{content:"";position:absolute;top:3px;right:3px;width:15px;height:15px;background:var(--m118-sprig) center/contain no-repeat;pointer-events:none}
.m118-frame .m118-dock.m118-dk-va{touch-action:none;-webkit-user-select:none;user-select:none}
.m118-frame .m118-dock .m118-dk-raya{position:absolute;z-index:3;top:-1px;left:0;width:3.2rem;height:3px;margin-left:-1.6rem;border-radius:3px;background:var(--m118-sel);box-shadow:0 0 10px 1px color-mix(in srgb,var(--m118-sel) 55%,transparent);pointer-events:none;opacity:0;transition:opacity 160ms ease}
.m118-frame .m118-dock.m118-dk-va .m118-dk-raya{opacity:1}
.m118-frame .m118-dock.m118-dk-va .m118-dtab{position:relative;z-index:1}
.m118-frame .m118-dock.m118-dk-va .m118-dtab svg{transition:transform 180ms cubic-bezier(.23,1,.32,1)}
.m118-frame .m118-dock.m118-dk-va .m118-dtab.m118-dk-cerca{color:var(--m118-ink)}
.m118-frame .m118-dock.m118-dk-va .m118-dtab.m118-dk-cerca svg{transform:translateY(-2px) scale(1.08)}
.m118-frame .m118-dock .m118-dk-sel{position:absolute;z-index:0;top:0;left:0;box-sizing:border-box;border-radius:0 0 14px 14px;background:var(--m118-grain),var(--m118-tabOn);border:1px solid var(--m118-gSoft);border-top:0;box-shadow:inset 0 -2px 0 var(--m118-sel),0 3px 6px -3px rgb(60 45 25 / .22);pointer-events:none;opacity:0}
.m118-frame.m118-night .m118-dock .m118-dk-sel{box-shadow:inset 0 -2px 0 var(--m118-sel)}
.m118-frame .m118-dock.m118-dk-va .m118-dk-sel{opacity:1}
.m118-frame .m118-esq{position:absolute;z-index:5;right:-.35rem;top:0;display:none;gap:.15rem;align-items:center}
.m118-frame .m118-esq-b{position:relative;display:grid;place-items:center;width:2.75rem;height:2.75rem;min-width:2.75rem;padding:0;border:0;border-radius:50%;background:none;color:var(--ink);cursor:pointer;transition:transform 140ms cubic-bezier(.23,1,.32,1)}
.m118-frame .m118-esq-b:active{transform:scale(.94)}
.m118-frame .m118-esq-b:focus-visible{outline:2px solid var(--selEdge,#b8892f);outline-offset:1px}
.m118-frame .m118-esq-b svg{width:1.4rem;height:1.4rem;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;display:block}
.m118-frame .m118-esq-cara .m118-esq-f{display:grid;place-items:center;width:2rem;height:2rem;border-radius:50%;overflow:hidden;background:var(--raised);box-shadow:inset 0 0 0 1.5px rgb(110 85 50 / .35);font:italic 600 1rem/1 var(--fTitle,Georgia,serif)}
.m118-frame .m118-esq-cara .m118-esq-f img{width:100%;height:100%;object-fit:cover;display:block}
.m118-frame .m118-esq-cara .m118-esq-f svg{width:1.2rem;height:1.2rem}
.m118-frame .m118-esq-dot{position:absolute;top:.6rem;right:.65rem;width:.5rem;height:.5rem;border-radius:50%;background:var(--red,#c0533a);box-shadow:0 0 0 2px var(--bg,#f7f3ec)}
.m118-frame .m118-esq-num{position:absolute;top:.3rem;right:.2rem;min-width:1.1rem;height:1.1rem;padding:0 .25rem;border-radius:.55rem;background:var(--red,#c0533a);color:#fff;font:700 .68rem/1.1rem var(--fBody,system-ui);text-align:center;box-shadow:0 0 0 2px var(--bg,#f7f3ec)}
.m118-frame.m118-night .m118-esq-num{color:#16232d}
.m118-frame .m118-sr-action{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip-path:inset(50%)!important;white-space:nowrap!important;pointer-events:none}
.m118-frame .m118-toast{position:absolute;left:50%;transform:translateX(-50%);bottom:5rem;z-index:40;background:var(--m118-toast);color:var(--m118-toastInk);border-radius:12px;padding:10px 16px;font:600 14px/20px var(--m118-sans);max-width:calc(100% - 32px);text-align:center;pointer-events:none}
@media (max-width:850px){
  .m118-frame .m118-top{display:none}
  .m118-frame .m118-esq{display:flex}
  .m118-frame[data-detail="true"] .m118-dock{display:none}
}
@media (min-width:851px){
  .m118-frame .m118-dock{display:none}
  .m118-frame .m118-appbar{padding:1rem 2rem 0 2rem}
  .m118-frame .m118-appbar .m118-in{max-width:70rem;min-height:3.75rem;margin:0 auto}
  .m118-frame .m118-main{padding:0 2rem 2.5rem}
  .m118-frame .m118-main.m118-main-home{padding:1.5rem 2rem 2.5rem}
  .m118-frame .m118-sent-scene .m118-sent-top{margin-left:0}
  .m118-frame .m118-brand{width:154px;height:calc(154px * .333)}
  .m118-frame .m118-wordmark{height:calc(154px * .332)}
}
@media (min-width:851px) and (max-width:1050px){
  .m118-frame .m118-brand{width:128px;height:calc(128px * .333)}
  .m118-frame .m118-wordmark{height:calc(128px * .332)}
  .m118-frame .m118-top .m118-nav{gap:10px}
  .m118-frame .m118-top .m118-tab{gap:6px;font-size:calc(.89rem*var(--m118-t))}
}
@media (max-width:850px) and (max-width:21em){
  .m118-frame .m118-dock .m118-dtab{font-size:calc(.75rem*var(--t,1))}
}
@media (prefers-reduced-motion:reduce){
  .m118-frame .m118-esq-b,.m118-frame .m118-dock .m118-dk-raya{transition:none}
  .m118-frame .m118-dock.m118-dk-va .m118-dtab svg{transition:none;transform:none!important}
}
.m118-menu-layer{position:fixed;inset:0;z-index:60;pointer-events:none}
.m118-menu-layer .m118-menu-backdrop{position:absolute;inset:0;border:0;padding:0;margin:0;background:transparent;pointer-events:auto;cursor:default}
.m118-menu-layer .m118-menu{position:fixed;z-index:31;min-width:16rem;width:max-content;max-width:calc(100vw - 2.5rem);padding:.4rem;border-radius:var(--rCard,18px);background:var(--raised,#fffdf8);border:1px solid var(--rule,#e1d9ca);box-shadow:0 14px 30px -12px #18355166;pointer-events:auto;color:var(--ink,#183551);font-family:var(--fBody,"MFranklin","Segoe UI",system-ui,sans-serif)}
.m118-menu-layer[data-night="true"] .m118-menu{border-color:#556976;box-shadow:none}
.m118-menu-layer .m118-menu button{display:flex;align-items:center;gap:.6rem;width:100%;min-height:3rem;padding:0 .75rem;border:0;border-radius:var(--rCtl,10px);background:none;text-align:left;font-family:inherit;font-weight:400;font-size:calc(1.0625rem*var(--t,1));line-height:1.5;color:var(--ink,#183551);cursor:pointer}
.m118-menu-layer .m118-menu button:hover,.m118-menu-layer .m118-menu button:active{background:var(--hover,#f3ede2)}
.m118-menu-layer .m118-menu button:focus-visible{outline:2px solid var(--focus,#204766);outline-offset:-2px}
.m118-menu-layer .m118-menu button:disabled{opacity:.5;cursor:not-allowed}
.m118-menu-layer .m118-menu svg.i{width:calc(1.25rem*min(var(--t,1),1.5));height:calc(1.25rem*min(var(--t,1),1.5));flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.m118-menu-layer .m118-menu .m118-menu-sep{height:1px;margin:.3rem .25rem;background:var(--rule,#e1d9ca)}
.m118-menu-layer[data-night="true"] .m118-menu .m118-menu-sep{background:#3b4f5c}
.m118-menu-layer .m118-menu .m118-sr-only{position:absolute!important;width:1px!important;height:1px!important;min-height:0!important;padding:0!important;margin:0!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;white-space:nowrap!important;border:0!important}
`;
