// Estilos de Ajustes del taller y Personas del taller v1.17 (#557). Prefijos .settings557 y .people557.
export const settingsStyle117: string = `
.buy117.settings557,
.buy117.people557 {
  --paper: #fbfaf6;
  --ink: #152e52;
  --muted: #576576;
  --line: #dcd6c9;
  --blue: #183e76;
  --red: #a3322a;
  --danger: #9b2c2c;
  --field: #fffefb;
  --focus: #155eef;
  --ag-sans: "Plus Jakarta Sans", Jakarta, "Segoe UI", system-ui, -apple-system, sans-serif;
  --ag-serif: Caslon, "Caslon 540", "Libre Caslon Text", Georgia, serif;
  box-sizing: border-box;
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  min-width: 0;
  overflow: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  background: var(--paper);
  color: var(--ink);
  font-family: var(--ag-sans);
  font-weight: 400;
  font-size: 1rem;
  line-height: 1.5;
  text-align: left;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
  overflow-wrap: anywhere;
}
.buy117.settings557 *,
.buy117.settings557 *::before,
.buy117.settings557 *::after,
.buy117.people557 *,
.buy117.people557 *::before,
.buy117.people557 *::after {
  box-sizing: border-box;
}
.settings557 button,
.settings557 input,
.settings557 select,
.settings557 textarea,
.people557 button,
.people557 input,
.people557 select,
.people557 textarea {
  font: inherit;
  color: inherit;
}
.settings557 button,
.people557 button {
  cursor: pointer;
}
.settings557 :is(button, a, input, select, textarea, dialog):focus-visible,
.people557 :is(button, a, input, select, textarea, dialog):focus-visible {
  outline:3px solid #155eef;outline-offset:2px;
}
.settings557 h1,
.settings557 h2,
.settings557 h3,
.settings557 p,
.people557 h1,
.people557 h2,
.people557 h3,
.people557 p {
  margin: 0;
  max-width: 100%;
}
.settings557 h1,
.people557 h1 {
  margin: 0;
  font-family: var(--ag-serif);
  font-weight: 400;
  font-size:clamp(1.9rem,4vw,2.72rem);
  line-height: 1.08;
  letter-spacing: 0.01em;
  color: var(--ink);
  overflow-wrap: anywhere;
}
.settings557 h2,
.people557 h2 {
  margin: 0;
  font-family: var(--ag-serif);
  font-weight: 400;
  font-size:1.55rem;
  line-height: 1.15;
  color: var(--ink);
  overflow-wrap: anywhere;
}
.settings557 small,
.people557 small {
  display: block;
  margin: 0;
  color: var(--muted);
  font-size: 0.82rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.settings557 .wrap,
.people557 .wrap {
  width: 100%;
  max-width: 820px;
  min-width: 0;
  margin: 0 auto;
  padding: 10px 20px 32px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  flex: 1 0 auto;
}
.settings557 .head,
.people557 .head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  min-width: 0;
  padding: 0 0 12px;
  border: 0;
  border-bottom:1px solid #dcd6c9;
}
.settings557 .back,
.people557 .back {
  display:inline-flex;
  align-items:center;
  min-height:48px;
  min-width: 48px;
  padding: 0 6px;
  margin-left: -6px;
  border: 0;
  background: transparent;
  color: var(--blue);
  font: 600 0.95rem/1.2 var(--ag-sans);
  text-decoration: underline;
  text-underline-offset: 5px;
  cursor: pointer;
}
.settings557 .back:hover,
.people557 .back:hover {
  color: var(--ink);
}
.settings557 .stack,
.people557 .stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.settings557 .stack > *,
.people557 .stack > * {
  min-width: 0;
  max-width: 100%;
}
.settings557 section,
.people557 section {
  margin: 0;
  padding: 18px 0;
  border: 0;
  border-top:1px solid #dcd6c9;
  border-radius: 0;
  background: transparent;
  min-width: 0;
}
.settings557 .panel,
.people557 .panel {
  padding: 18px 0;
  border: 0;
  border-top:1px solid #dcd6c9;
  border-radius: 0;
  background: transparent;
}
.settings557 .field,
.people557 .field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
  font-weight: 600;
}
.settings557 .field > span,
.people557 .field > span {
  font: 600 0.92rem/1.3 var(--ag-sans);
}
.settings557 input:not([type="checkbox"]),
.settings557 select,
.settings557 textarea,
.people557 input:not([type="checkbox"]),
.people557 select,
.people557 textarea {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  min-height:52px;
  padding: 10px 12px;
  border: 1px solid #6f7f8f;
  border-radius: 6px;
  background: var(--field);
  color: var(--ink);
  font: inherit;
}
.settings557 select,
.people557 select {
  cursor: pointer;
}
.settings557 input:disabled,
.settings557 select:disabled,
.settings557 input:disabled + span,
.people557 input:disabled,
.people557 select:disabled,
.people557 button:disabled {
  cursor: not-allowed;
  opacity: 0.72;
}
.settings557 .switchRow,
.people557 .switchRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height:52px;
  padding: 8px 0;
  cursor: pointer;
}
.settings557 .switchRow > span,
.people557 .switchRow > span {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  font-weight: 600;
}
.settings557 .switchRow small,
.people557 .switchRow small {
  font-weight: 400;
}
.settings557 .switchRow input[type="checkbox"],
.people557 .switchRow input[type="checkbox"] {
  flex: 0 0 24px;
  width: 24px;
  height: 24px;
  min-width: 24px;
  min-height: 24px;
  margin: 0;
  accent-color: var(--blue);
}
.settings557 .rowButton,
.people557 .rowButton {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
  min-height: 56px;
  padding: 12px 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  color: var(--ink);
  text-align: left;
}
.settings557 .rowButton + .rowButton,
.people557 .rowButton + .rowButton {
  border-top: 1px solid #e8e3d8;
}
.settings557 .rowButton:hover,
.people557 .rowButton:hover {
  background: #314e6909;
}
.settings557 .rowCopy,
.people557 .rowCopy {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}
.settings557 .rowCopy strong,
.people557 .rowCopy strong {
  font: 600 1rem/1.35 var(--ag-sans);
  overflow-wrap: anywhere;
}
.settings557 .rowCopy small,
.people557 .rowCopy small {
  font-weight: 400;
}
.settings557 .next,
.people557 .next {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  min-width: 24px;
  color: var(--muted);
  font-size: 1.25rem;
  line-height: 1;
}
.settings557 .btn,
.people557 .btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: auto;
  min-height:48px;
  min-width: 48px;
  padding: 10px 16px;
  border: 1px solid var(--blue);
  border-radius: 4px;
  background: var(--blue);
  color: #fff;
  font: 600 0.95rem/1.2 var(--ag-sans);
  text-decoration: none;
  appearance: none;
}
.settings557 .btn.light,
.people557 .btn.light {
  background: #fff;
  color: var(--blue);
}
.settings557 .btn.danger,
.people557 .btn.danger {
  border-color: var(--danger);
  background: var(--danger);
  color: #fff;
}
.settings557 .link,
.people557 .link {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  min-height:48px;
  min-width: 48px;
  padding: 0 2px;
  border: 0;
  background: transparent;
  color: var(--blue);
  font: 600 0.95rem/1.2 var(--ag-sans);
  text-decoration: underline;
  text-underline-offset: 4px;
  cursor: pointer;
  appearance: none;
}
.settings557 .link.red,
.people557 .link.red {
  color: var(--red);
}
.settings557 .warn,
.people557 .warn {
  margin: 0;
  padding: 12px;
  border-left: 5px solid #895d22;
  background: #fff3d6;
  color: var(--ink);
  font: 500 0.92rem/1.45 var(--ag-sans);
}
.settings557 .notice,
.people557 .notice {
  margin: 0;
  padding: 12px;
  border-left: 5px solid var(--blue);
  background: #eef3f9;
  color: var(--ink);
  font: 600 0.92rem/1.45 var(--ag-sans);
}
.settings557 .muted,
.people557 .muted {
  color: var(--muted);
}
.settings557 details,
.people557 details {
  min-width: 0;
  padding: 4px 0;
}
.settings557 details > summary,
.people557 details > summary {
  display: flex;
  align-items: center;
  min-height: 48px;
  cursor: pointer;
  font-weight: 600;
}
.settings557 details > p,
.people557 details > p {
  margin: 4px 0 0;
  color: var(--muted);
}
.settings557 .actionsStack,
.people557 .actionsStack {
  gap: 10px;
  margin-top: 4px;
}
.settings557 .listActions,
.people557 .listActions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.settings557 dialog,
.people557 dialog {
  box-sizing: border-box;
  width: min(560px, calc(100vw - 40px));
  max-height: calc(100dvh - 40px);
  margin: auto;
  padding: 22px;
  border: 1px solid #6f7f8f;
  border-radius: 24px;
  background: #fffaf0;
  color: var(--ink);
  overflow: auto;
  font-family: var(--ag-sans);
  font-size: 1rem;
  line-height: 1.5;
}
.settings557 dialog::backdrop,
.people557 dialog::backdrop {
  background: rgba(24, 53, 81, 0.48);
}
.settings557 dialog[open],
.people557 dialog[open] {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.settings557 dialog .dialogActions,
.people557 dialog .dialogActions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
}
.settings557 dialog .btn,
.people557 dialog .btn {
  border-radius: 4px;
}
.settings557 dialog .btn.primary,
.settings557 dialog .btn.danger,
.people557 dialog .btn.primary,
.people557 dialog .btn.danger {
  width:100%;
  min-height:52px;
  border-radius:4px;
  font-family:var(--ag-serif);
  font-size: 1.15rem;
  font-weight: 400;
  line-height: 1.15;
}
.settings557 .sheetCopy,
.people557 .sheetCopy {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
}
@media (max-width: 620px) {
  .settings557 .wrap,
  .people557 .wrap {
    padding: 8px 20px 28px;
  }
  .settings557 section,
  .people557 section,
  .settings557 .panel,
  .people557 .panel {
    padding: 16px 0;
  }
  .settings557 dialog,
  .people557 dialog {
    width: calc(100vw - 24px);
    padding: 18px;
  }
}
`;
