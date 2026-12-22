// Estilos acotados de Ajustes único v1.18 (#651, P-134). Prefijo .settings118.
export const settingsStyle118 = `
.settings118 .wrap { max-width: 860px; gap: 18px; }
.settings118 .settingsHead118 { border-bottom: 0; padding-bottom: 0; }
.settings118 .js-section118 { padding: 18px 20px; border: 1px solid #dfd5c3; border-radius: 18px; background: #fffdf8; box-shadow: 0 2px 8px #1835510f; gap: 12px; }
.settings118[data-theme="night"] .js-section118 { background: #20323f; border-color: #556976; box-shadow: none; }
.settings118 .js-section118 > h2 { font-size: 1.45rem; }
.settings118 .js-copy118 { display: grid; gap: 2px; }
.settings118 .js-copy118 h3 { font-size: 1rem; font-weight: 600; }
.settings118 .js-row118 { display: grid; grid-template-columns: repeat(auto-fit, minmax(7.25rem, 1fr)); gap: 10px; }
.settings118 .js-row-two118 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.settings118 .js-row-three118 { grid-template-columns: repeat(auto-fit, minmax(min(100%, 6.5rem), 1fr)); }
.settings118 .js-tile118 { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 6px; min-height: 84px; padding: 10px 8px; border: 1px solid #c9bfae; border-radius: 14px; background: #fffaf0; color: var(--ink); font: 600 .86rem/1.25 var(--ag-sans); text-align: center; cursor: pointer; overflow-wrap: normal; word-break: keep-all; hyphens: none; }
.settings118 .js-tile118[aria-pressed="true"], .settings118 .js-tile118[aria-checked="true"] { border-color: #95652a; box-shadow: inset 0 0 0 2px #95652a; background: #fff6e4; }
.settings118 .js-tile118:disabled { opacity: .55; cursor: not-allowed; }
.settings118 .js-tile118:focus-visible, .settings118 .js-style118:focus-visible, .settings118 .js-preview118:focus-visible, .settings118 .js-sound-sample118:focus-visible { outline: 3px solid #155eef; outline-offset: 2px; }
.settings118 .js-tile-wide118 { min-height: 76px; }
.settings118 .js-tile118 small { font-weight: 400; font-size: .74rem; line-height: 1.25; color: var(--muted); overflow-wrap: normal; word-break: keep-all; hyphens: none; }
.settings118 .js-style-row118 { display: grid; grid-template-columns: repeat(6, minmax(2.85rem, 1fr)); gap: 8px; overflow-x: auto; padding: 2px 2px 6px; scrollbar-width: thin; }
.settings118 .js-style118 { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 4px; min-width: 2.85rem; min-height: 74px; padding: 6px 2px; border: 1px solid transparent; border-radius: 12px; background: transparent; color: var(--ink); font: 600 .74rem/1.15 var(--ag-sans); cursor: pointer; overflow-wrap: normal; word-break: keep-all; hyphens: none; }
.settings118 .js-style118 > span { white-space: nowrap; }
.settings118 .js-style118[aria-checked="true"], .settings118 .js-style118[aria-pressed="true"] { border-color: #95652a; box-shadow: inset 0 0 0 2px #95652a; background: #fff6e4; }
.settings118 .agenda-sample118 { width: 100%; max-width: 82px; height: auto; border-radius: 6px; box-shadow: 0 0 0 1px #e1d9ca, 0 2px 6px #18355114; }
.settings118 .js-note118 { margin: 0; font-size: .86rem; line-height: 1.4; color: var(--muted); overflow-wrap: anywhere; }
.settings118 .js-cleanup118 { display: grid; gap: 10px; min-width: 0; }
.settings118 .js-cleanup118 .prefs548-confirm { display: grid; gap: 10px; }
.settings118 .js-cleanup118 .prefs548-confirmActions { display: flex; gap: 8px; flex-wrap: wrap; }
.settings118 .js-cleanup118 button { max-width: 100%; white-space: normal; }
.settings118 .js-previews118 { display: flex; flex-wrap: wrap; gap: 10px; padding-top: 2px; }
.settings118 .js-preview118 { display: inline-flex; align-items: center; gap: 8px; min-height: 52px; padding: 8px 14px 8px 8px; border: 1px solid #c9bfae; border-radius: 14px; background: #fffaf0; color: var(--ink); font: 600 .9rem/1.2 var(--ag-sans); cursor: pointer; }
.settings118 .js-tag-draw118, .settings118 .js-bell-draw118, .settings118 .js-shelf-draw118, .settings118 .js-lock-draw118, .settings118 .js-phone-draw118, .settings118 .js-motion-draw118, .settings118 .js-sound-draw118, .settings118 .js-postit-draw118, .settings118 .js-theme-draw118, .settings118 .js-letter118 { display: inline-grid; place-items: center; width: 44px; height: 34px; border-radius: 6px; background: #fbf7ee; border: 1px solid #e1d9ca; }
.settings118 .js-tag-draw118::before { content: ''; width: 18px; height: 22px; background: #d9bb8e; clip-path: polygon(20% 0,80% 0,100% 18%,100% 100%,0 100%,0 18%); }
.settings118 .js-bell-draw118::before { content: ''; width: 16px; height: 18px; border-radius: 8px 8px 3px 3px; background: #e9c27a; border: 1.5px solid #183551; }
.settings118 .js-shelf-draw118::before { content: ''; width: 20px; height: 14px; border-radius: 3px; background: #d9bb8e; border: 1.5px solid #8a6a3e; }
.settings118 .js-lock-draw118::before { content: ''; width: 16px; height: 13px; border-radius: 3px; background: #e9dfcd; border: 1.5px solid #183551; }
.settings118 .js-lock-draw118.closed::before { background: #e9c27a; }
.settings118 .js-phone-draw118::before { content: ''; width: 12px; height: 22px; border-radius: 3px; background: #fffdf8; border: 1.5px solid #183551; }
.settings118 .js-motion-draw118::before { content: ''; width: 24px; height: 3px; border-radius: 2px; background: #d9877f; box-shadow: 0 6px 0 #e9b965, 0 -6px 0 #b79ad6; }
.settings118 .js-motion-draw118.reduced::before { box-shadow: none; }
.settings118 .js-sound-draw118::before { content: ''; width: 16px; height: 16px; border-radius: 50%; background: #e9c27a; border: 1.5px solid #183551; }
.settings118 .js-sound-draw118.off::before { background: #ebe6dc; }
.settings118 .js-postit-draw118::before { content: ''; width: 17px; height: 17px; background: #fbe6a0; border: 1px solid #b89466; transform: rotate(-4deg); }
.settings118 .js-postit-draw118[data-change="colorea"]::before { background: linear-gradient(135deg,#fbe6a0 50%,#d3e3f7 50%); }
.settings118 .js-postit-draw118[data-change="encima"]::before { box-shadow: 4px 4px 0 -1px #d3e3f7, 8px 8px 0 -2px #d0ebd4; }
.settings118 .js-theme-day { background: #fff8e8; }
.settings118 .js-theme-night { background: #20323f; }
.settings118 .js-theme-system { background: linear-gradient(90deg,#fff8e8 50%,#20323f 50%); }
.settings118 .js-theme-day::before, .settings118 .js-theme-night::before, .settings118 .js-theme-system::before { content: ''; width: 14px; height: 14px; border-radius: 50%; border: 2px solid #183551; background: #fbe6a0; }
.settings118 .js-theme-night::before { background: #f2e6d2; }
.settings118 .js-theme-system::before { background: #d9bb8e; }
.settings118 .js-letter118 { font-family: var(--ag-serif); background: transparent; border: 0; width: auto; height: 34px; }
.settings118 .js-previews118 .js-tag-draw118 { width: 38px; height: 30px; }
.settings118 .js-credits118 { padding: 4px 0 12px; }
.settings118 .js-credits118 summary { min-height: 48px; display: flex; align-items: center; font-weight: 600; cursor: pointer; }
.settings118 .hold118 { display: flex; flex-wrap: wrap; gap: 10px; }
.settings118.prefs-confirm, .settings118 .prefs548-confirm { border: 1px solid #dcd6c9; border-radius: 12px; padding: 12px; background: #fffaf0; }
.settings118 .pref-contact118 { align-self: flex-start; }
.settings118 .js-modal-backdrop118 { position: fixed; inset: 0; z-index: 80; display: grid; place-items: center; padding: 20px; background: #0d141bb8; overflow: auto; }
.settings118 .js-modal118 { width: min(460px, 100%); max-height: calc(100dvh - 40px); overflow: auto; display: flex; flex-direction: column; gap: 12px; padding: 22px 20px; border: 1px solid #c9bfae; border-radius: 24px; background: #fffdf8; color: var(--ink); box-shadow: 0 18px 50px #18355133; }
.settings118[data-theme="night"] .js-modal118 { background: #20323f; border-color: #556976; }
.settings118 .js-modal-copy118 { margin: 0; font-size: .92rem; line-height: 1.4; color: var(--muted); }
.settings118 .js-delivery-scene118 { display: grid; place-items: center; padding: 14px 0 4px; }
.settings118 .js-kraft-tag118 { position: relative; display: grid; justify-items: center; gap: 4px; min-width: 150px; padding: 24px 16px 14px; background: #d9bb8e; color: #3b2a14; clip-path: polygon(22% 0,78% 0,100% 16%,100% 100%,0 100%,0 16%); transform: rotate(2deg); }
.settings118 .js-kraft-cord118 { position: absolute; top: -14px; left: 50%; width: 18px; height: 22px; margin-left: -9px; border-left: 2px solid #8a6a3e; border-right: 2px solid #8a6a3e; border-radius: 50%; }
.settings118 .js-kraft-hole118 { position: absolute; top: 7px; left: 50%; width: 8px; height: 8px; margin-left: -4px; border-radius: 50%; background: #fffdf8; box-shadow: inset 0 1px 1px #0000004d; }
.settings118 .js-kraft-name118 { font: 600 .82rem/1.2 var(--ag-sans); }
.settings118 .js-kraft-seal118 { display: inline-block; padding: 3px 8px; border: 2px solid #1f4d39; border-radius: 6px; color: #1f4d39; font: 700 .72rem/1.1 var(--ag-sans); letter-spacing: .06em; text-transform: uppercase; transform: rotate(-5deg); }
.settings118 .js-kraft-tag118.delivered .js-kraft-seal118 { border-color: #805110; color: #805110; }
.settings118 .js-kraft-ramo118 { font: 400 .78rem/1.2 var(--ag-sans); color: #5b4426; }
.settings118 .js-primary118 { width: 100%; min-height: 52px; border-radius: 14px; font-family: var(--ag-serif); font-size: 1.12rem; }
.settings118 .js-close118 { align-self: flex-start; }
.settings118 .js-sounds-board118 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.settings118 .js-sound-sample118 { display: grid; justify-items: start; gap: 3px; min-height: 84px; padding: 10px; border: 1px solid #c9bfae; border-radius: 12px; background: #fffaf0; color: var(--ink); text-align: left; cursor: pointer; }
.settings118 .js-sound-sample118 b { font: 600 .86rem/1.2 var(--ag-sans); }
.settings118 .js-sound-sample118 small { font-size: .74rem; line-height: 1.25; color: var(--muted); }
.settings118 .js-sound-wave118 { width: 36px; height: 26px; border-radius: 6px; background: repeating-linear-gradient(90deg,#e9c27a 0 3px,transparent 3px 6px); border: 1px solid #e1d9ca; }
.settings118[data-theme="night"] .js-tile118, .settings118[data-theme="night"] .js-preview118, .settings118[data-theme="night"] .js-sound-sample118 { background: #263946; border-color: #556976; color: #f2e6d2; }
.settings118[data-theme="night"] .js-tile118[aria-pressed="true"], .settings118[data-theme="night"] .js-style118[aria-pressed="true"] { background: #38302b; border-color: #efc17b; box-shadow: inset 0 0 0 2px #efc17b; }
.settings118[data-theme="night"] .agenda-sample118 { box-shadow: 0 0 0 1px #556976; }
.settings118[data-reduce-motion="true"] *, .settings118[data-reduce-motion="true"] *::before, .settings118[data-reduce-motion="true"] *::after { transition: none !important; animation: none !important; }
@media (max-width: 520px) {
  .settings118 .js-section118 { padding: 16px 14px; }
  .settings118 .js-style-row118 { grid-template-columns: repeat(6, minmax(2.85rem, 1fr)); gap: 3px; }
  .settings118 .js-row-three118 { grid-template-columns: repeat(auto-fit, minmax(min(100%, 6.5rem), 1fr)); }
  .settings118 .js-row118 { gap: 6px; }
  .settings118 .js-tile118 { padding: 8px 4px; }
  .settings118 .js-sounds-board118 { grid-template-columns: 1fr; }
}
@media (max-width: 340px) {
  .settings118 .js-row-three118 { grid-template-columns: 1fr; }
}
`;
