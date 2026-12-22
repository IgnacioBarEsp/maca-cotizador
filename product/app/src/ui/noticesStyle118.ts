// Piel de Avisos v1.18 (#651, P-134): campana, pizarrón, filtros reales y filas con dibujo. Sin cambiar datos ni destinos.
export const noticesStyle118 = `
.notices118 .wrap { max-width: 820px; }
.notices118 .noticesHead { align-items: center; }
.notices118 .noticesHead h1 { flex: 1 1 auto; }
.notices118 .noticesBell118 { position: relative; display: inline-grid; place-items: center; width: 46px; height: 46px; color: var(--ink); }
.notices118 .noticesBell118 svg { width: 38px; height: 38px; }
.notices118 .noticesBell118 b { position: absolute; top: 0; right: 0; min-width: 20px; height: 20px; padding: 0 5px; border-radius: 999px; background: #9b2c2c; color: #fffef9; font: 700 .72rem/20px var(--ag-sans); text-align: center; }
.notices118 .noticesBell118.ringing svg { transform-origin: 50% 10%; animation: noticesRing118 650ms ease-out 2; }
.notices118 .noticesBell118.ringing .noticesBellWave118 { opacity: 1; }
.notices118 .noticesBell118:not(.has) svg { opacity: .72; }
@keyframes noticesRing118 { 0%,100% { transform: rotate(0); } 25% { transform: rotate(-11deg); } 55% { transform: rotate(9deg); } 80% { transform: rotate(-4deg); } }
.notices118 .noticesBoard118 { display: grid; grid-template-columns: repeat(auto-fit, minmax(5.2rem, 1fr)); gap: 8px; margin: 0 20px 14px; padding: 14px 12px; border: 1px solid #d9cdb8; border-radius: 14px; background: #27352e; color: #f2efe6; box-shadow: inset 0 0 0 4px #a98258; }
.notices118 .noticesBoardItem118 { display: grid; justify-items: center; gap: 2px; min-width: 0; text-align: center; }
.notices118 .noticesBoardItem118 b { font: 600 1.15rem/1.1 var(--ag-serif); }
.notices118 .noticesBoardItem118 small { color: #e4e0d4; font: 500 .72rem/1.15 var(--ag-sans); overflow-wrap: anywhere; }
.notices118 .noticesBoardIcon118, .notices118 .noticesGroupIcon118, .notices118 .noticesRowArt118 { display: inline-block; width: 26px; height: 26px; border-radius: 6px; background: #d9e3dc; border: 1.5px solid #f2efe6; }
.notices118 .noticesBoardIcon118.group-cobros, .notices118 .noticesGroupIcon118.group-cobros, .notices118 .noticesRowArt118.group-cobros { background: #e9c27a; border-radius: 50%; }
.notices118 .noticesBoardIcon118.group-cotizaciones, .notices118 .noticesGroupIcon118.group-cotizaciones, .notices118 .noticesRowArt118.group-cotizaciones { background: #efe7d6; transform: rotate(-4deg); }
.notices118 .noticesBoardIcon118.group-fechas, .notices118 .noticesGroupIcon118.group-fechas, .notices118 .noticesRowArt118.group-fechas { background: #e9a3a3; }
.notices118 .noticesBoardIcon118.group-personas, .notices118 .noticesGroupIcon118.group-personas, .notices118 .noticesRowArt118.group-personas { background: #d0ebd4; border-radius: 50%; }
.notices118 .noticesFilters118 { display: flex; flex-wrap: wrap; gap: 2px 16px; margin: 0 20px 12px; border-bottom: 1px solid #d9cdb8; }
.notices118 .noticesFilters118 button { min-height: 48px; padding: 0 2px; border: 0; border-bottom: 3px solid transparent; background: transparent; color: var(--ink); font: 600 .86rem/1.2 var(--ag-sans); cursor: pointer; }
.notices118 .noticesFilters118 button[aria-pressed="true"] { border-bottom-color: #95652a; color: #204766; }
.notices118 .noticesFilters118 button:disabled { opacity: .45; cursor: default; }
.notices118 .noticesPanel { margin: 0 20px 14px; padding: 14px 16px 8px; border: 1px solid #dfd5c3; border-radius: 16px; background: #fffdf8; box-shadow: 0 2px 8px #1835510f; }
.notices118 .noticesPanel > h2 { display: flex; align-items: center; gap: 8px; font-family: var(--ag-serif); font-weight: 400; font-size: 1.15rem; }
.notices118 .noticesGroupIcon118 { width: 22px; height: 22px; border-color: #c9bfae; }
.notices118 .noticesGroupCount118 { margin-left: auto; min-width: 24px; padding: 1px 6px; border-radius: 999px; background: #f3ede2; font: 600 .78rem/1.5 var(--ag-sans); text-align: center; }
.notices118 .noticesRow { align-items: center; gap: 10px; }
.notices118 .noticesRowArt118 { width: 38px; height: 38px; flex: 0 0 38px; border-color: #dfd5c3; }
.notices118 .noticesOpen { min-height: 58px; }
.notices118 .noticesOpen strong { font-family: var(--ag-serif); font-size: 1.02rem; font-weight: 400; }
.notices118 .noticesDismiss { border: 0; background: transparent; }
.notices118 .noticesEmpty { background: #fffdf8; }
.notices118 .noticesUndo { border-radius: 12px; }
html.night .notices118 .noticesPanel, html.night .notices118 .noticesEmpty { background: #20323f; border-color: #556976; box-shadow: none; }
html.night .notices118 .noticesFilters118 { border-bottom-color: #556976; }
html.night .notices118 .noticesFilters118 button { color: #f2e6d2; }
html.night .notices118 .noticesFilters118 button[aria-pressed="true"] { border-bottom-color: #efc17b; color: #efc17b; }
html.night .notices118 .noticesRowArt118 { border-color: #556976; }
html.night .notices118 .noticesGroupCount118 { background: #263946; }
@media (max-width: 520px) { .notices118 .noticesBoard118 { grid-template-columns: repeat(auto-fit, minmax(4.4rem, 1fr)); margin-inline: 16px; } .notices118 .noticesFilters118, .notices118 .noticesPanel { margin-inline: 16px; } }
html.still .notices118 *, html.still .notices118 *::before, html.still .notices118 *::after { animation: none !important; transition: none !important; }
`;
