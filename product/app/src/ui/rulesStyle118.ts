// Piel de libreta de Reglas y precios v1.18 (#651, P-134). Solo presentación: datos, validaciones y guardas son rules117.
export const rulesStyle118 = `
.buy117.rules118 { --rules-paper:#fbf7ee; }
.buy117.rules118, .buy117.rules118 *, .buy117.rules118 *::before, .buy117.rules118 *::after { box-sizing: border-box; }
.buy117.rules118 > .wrap { max-width: 860px; gap: 18px; }
.buy117.rules118 .rules-sub118 { margin: 2px 0 0; color: #516173; font: 400 .96rem/1.45 var(--ag-sans); max-width: 60ch; }
.buy117.rules118 .panel, .buy117.rules118 section.rulesSection { position: relative; margin: 0; padding: 20px 22px 18px 30px; border: 1px solid #d9cdb8; border-radius: 4px 14px 14px 4px; background: repeating-linear-gradient(180deg,transparent 0 29px,#dbe4ef 29px 30px),linear-gradient(90deg,transparent 0 17px,#e7a9a0 17px 18.5px,transparent 18.5px),#fffdf8; box-shadow: 0 2px 8px #18355112; }
.buy117.rules118 .panel::before, .buy117.rules118 section.rulesSection::before { content: ''; position: absolute; left: 6px; top: 18px; width: 5px; height: 5px; border-radius: 50%; background: #b89466; box-shadow: 0 18px 0 #b89466, 0 36px 0 #b89466, 0 54px 0 #b89466, 0 72px 0 #b89466; }
.buy117.rules118 h2 { font-size: 1.5rem; }
.buy117.rules118 h3 { display: flex; align-items: center; gap: 8px; font-family: var(--ag-serif); font-size: 1.12rem; font-weight: 400; }
.buy117.rules118 h3::before { content: ''; width: 26px; height: 26px; flex: 0 0 26px; border-radius: 50%; border: 1.5px solid #b89466; background: radial-gradient(circle at 50% 45%,#d9bb8e 0 35%,transparent 37%); }
.buy117.rules118 .rules-stepper118 { display: grid; grid-template-columns: 48px minmax(0,1fr) 48px; gap: 6px; align-items: center; }
.buy117.rules118 .rules-stepper118 input { text-align: center; font: 600 1.35rem/1 var(--ag-serif); }
.buy117.rules118 .rules-step118 { min-height: 48px; min-width: 48px; border: 1px solid #b89466; border-radius: 10px; background: #fff8e8; color: var(--ink); font: 600 1.4rem/1 var(--ag-sans); cursor: pointer; }
.buy117.rules118 .rules-step118:disabled { opacity: .5; cursor: not-allowed; }
.buy117.rules118 .rules-choice118 { display: grid; gap: 8px; }
.buy117.rules118 .rules-choice-row118 { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 8px; }
.buy117.rules118 .rules-choice118-btn { min-height: 52px; padding: 8px 10px; border: 1px solid #c9bfae; border-radius: 10px; background: #fffaf0; color: var(--ink); font: 600 .9rem/1.25 var(--ag-sans); cursor: pointer; }
.buy117.rules118 .rules-choice118-btn[aria-pressed="true"] { border-color: #95652a; box-shadow: inset 0 0 0 2px #95652a; background: #fff6e4; }
.buy117.rules118 .rules-choice118-btn:disabled { opacity: .55; cursor: not-allowed; }
.buy117.rules118 .priceRow { margin: 0; padding: 14px 12px 12px; border: 1px solid #e1d9ca; border-radius: 12px; background: #fffdf8; }
.buy117.rules118 .priceRow + .priceRow { margin-top: 8px; }
.buy117.rules118 .labelRow { padding: 10px 0; border-bottom: 1px dashed #d9cdb8; }
.buy117.rules118 .field input, .buy117.rules118 .field select { background: #fffdf8; }
.buy117.rules118 .actions { position: sticky; bottom: 0; z-index: 3; margin: 0 -4px; padding: 12px 4px calc(12px + env(safe-area-inset-bottom)); background: linear-gradient(180deg,transparent,#fbf7ee 18%); }
.buy117.rules118 .btn { min-height: 52px; border-radius: 14px; }
.buy117.rules118 .btn:not(.light):not(.tint) { border-color: #204766; background: #204766; color: #fffef9; font-family: var(--ag-serif); font-size: 1.08rem; font-weight: 400; }
.buy117.rules118 .btn.light, .buy117.rules118 .btn.tint { border-color: transparent; background: transparent; color: #204766; text-decoration: underline; text-underline-offset: 4px; border-radius: 10px; }
.buy117.rules118 .priceItem { border: 1px solid #dfd5c3; border-radius: 14px; background: #fffdf8; padding: 10px 14px; }
html.night .buy117.rules118 { --rules-paper:#16232d; }
html.night .buy117.rules118 .panel, html.night .buy117.rules118 section.rulesSection { background: repeating-linear-gradient(180deg,transparent 0 29px,#3b4f5c 29px 30px),linear-gradient(90deg,transparent 0 17px,#8f4f4f 17px 18.5px,transparent 18.5px),#20323f; border-color:#556976; box-shadow:none; }
html.night .buy117.rules118 .priceRow, html.night .buy117.rules118 .priceItem, html.night .buy117.rules118 .rules-choice118-btn, html.night .buy117.rules118 .rules-step118 { background:#263946; border-color:#556976; color:#f2e6d2; }
html.night .buy117.rules118 .rules-choice118-btn[aria-pressed="true"] { border-color:#efc17b; box-shadow: inset 0 0 0 2px #efc17b; background:#38302b; }
html.night .buy117.rules118 .actions { background:linear-gradient(180deg,transparent,#16232d 18%); }
@media (max-width: 520px) {
  .buy117.rules118 .panel, .buy117.rules118 section.rulesSection { padding: 16px 14px 14px 25px; }
  .buy117.rules118 .rules-choice-row118 { grid-template-columns: 1fr; }
}
html.still .buy117.rules118 * { animation: none !important; transition: none !important; }
`;
