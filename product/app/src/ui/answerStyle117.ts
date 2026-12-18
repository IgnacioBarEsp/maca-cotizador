export const answerStyle117: string = `
.answer117 {
  --ink: #183551;
  --muted: #5b6b7c;
  --hairline: #dcd6c9;
  --paper: #fffbf2;
  --paper-deep: #f4eddf;
  --saffron: #e9b44c;
  --accent: #895d22;
  --button: #204766;
  --button-ink: #ffffff;
  --focus: #895d22;
  --radius: 6px;
  --control: 48px;
  --serif: "Caslon400", Georgia, serif;
  --sans: "Jakarta400", system-ui, sans-serif;
  --sans-bold: "Jakarta600", system-ui, sans-serif;
  flex: 1 1 auto;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  position: relative;
  isolation: isolate;
  background-color: var(--paper);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 1rem;
  font-weight: 400;
  line-height: 1.5;
  text-align: left;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
  overflow-wrap: anywhere;
  word-break: normal;
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.answer117 *,
.answer117 *::before,
.answer117 *::after {
  box-sizing: border-box;
}
.answer117 button {
  font-family: inherit;
  font-size: inherit;
  color: inherit;
}
.answer117.workshop,
.answer117[data-workshop],
.answer117[data-surface="workshop"],
.answer117[data-mode="workshop"],
.answer117 .workshop {
  background-color: transparent;
}
.answer117 .wrap {
  width: 100%;
  max-width: 980px;
  min-width: 0;
  margin-inline: auto;
  padding: 20px;
}
.answer117 p {
  margin: 0;
  max-width: 70ch;
  line-height: 1.55;
}
.answer117 small {
  display: block;
  color: var(--muted);
  font-size: 0.8rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.answer117 strong,
.answer117 b {
  font-family: var(--sans-bold);
  font-weight: 600;
}
.answer117 h1 {
  margin: 0;
  max-width: 100%;
  min-width: 0;
  color: var(--ink);
  font-family: var(--serif);
  font-size: 1.91rem;
  font-weight: 400;
  line-height: 1.05;
  letter-spacing: -0.015em;
  white-space: normal;
  overflow-wrap: anywhere;
  text-wrap: balance;
}
.answer117 .head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-start;
  gap: 4px 18px;
  min-width: 0;
  margin: 0 0 12px;
}
.answer117 .head > h1 {
  flex: 0 1 auto;
  min-width: 0;
}
.answer117 .head > small {
  flex: 0 1 auto;
  max-width: 100%;
  color: var(--ink);
  font-family: var(--sans);
  font-weight: 400;
}
.answer117 .agreement {
  margin: 0;
  max-width: 76ch;
  padding: 4px 0 16px;
  color: var(--muted);
  font-family: var(--sans);
  font-size: 1.08rem;
  font-weight: 500;
  line-height: 1.5;
}
.answer117 .back {
  margin-bottom: 2px;
}
.answer117 .link,
.answer117 .back {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  min-width: 48px;
  min-height: 48px;
  max-width: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 0;
  background-color: transparent;
  color: var(--ink);
  font-family: var(--sans-bold);
  font-size: 0.92rem;
  font-weight: 600;
  line-height: 1.25;
  text-align: left;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.18em;
  white-space: normal;
  overflow-wrap: anywhere;
  cursor: pointer;
  transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease, opacity 160ms ease;
}
.answer117 .tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: stretch;
  gap: 0 4px;
  min-width: 0;
  margin: 0 0 16px;
  border-bottom: 1px solid var(--hairline);
}
.answer117 .tabs button {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
  min-height: 48px;
  margin: 0 0 -1px;
  padding: 6px 14px;
  border: 0;
  border-bottom: 3px solid transparent;
  border-radius: 6px 6px 0 0;
  background-color: transparent;
  color: var(--ink);
  font-family: var(--sans-bold);
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.25;
  text-align: center;
  white-space: normal;
  overflow-wrap: anywhere;
  cursor: pointer;
  transition: background-color 160ms ease, border-color 160ms ease, color 160ms ease, opacity 160ms ease;
}
.answer117 .tabs button[aria-pressed="true"],
.answer117 .tabs button[aria-selected="true"] {
  border-bottom-color: #895d22;
  background-color: transparent;
  color: var(--ink);
}
.answer117 .split {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  align-items: start;
  min-width: 0;
}
.answer117 .panel.stack,
.answer117 .stack {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
}
.answer117 .panel.stack > *,
.answer117 .stack > * {
  min-width: 0;
}
.answer117 .photo {
  display: block;
  width: 150px;
  max-width: 100%;
  height: auto;
  max-height: 172px;
  aspect-ratio: 150 / 172;
  object-fit: cover;
  overflow: hidden;
  border: 1px solid var(--hairline);
  border-radius: 50% 50% 6px 6px / 43% 43% 6px 6px;
  background-color: var(--paper-deep);
  color: var(--muted);
  font-family: var(--sans);
  font-size: 0.8rem;
  line-height: 1.3;
}
.answer117 .spread {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px 16px;
  min-width: 0;
}
.answer117 .spread > * {
  min-width: 0;
}
.answer117 .spread .price {
  margin-left: auto;
  font-size: 1.26rem;
  text-align: right;
}
.answer117 .price {
  color: var(--ink);
  font-family: var(--serif);
  font-size: 1.91rem;
  font-weight: 400;
  line-height: 1;
  letter-spacing: -0.01em;
  font-variant-numeric: tabular-nums lining-nums;
  overflow-wrap: anywhere;
}
.answer117 .line {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 2px 16px;
  min-width: 0;
  padding: 7px 0;
  border-bottom: 1px solid var(--hairline);
}
.answer117 .line > * {
  min-width: 0;
}
.answer117 .line > :first-child {
  flex: 1 1 auto;
}
.answer117 .line > :not(:first-child):not(small) {
  flex: 0 1 auto;
  max-width: 46%;
  text-align: right;
}
.answer117 .line small {
  margin-top: 2px;
}
.answer117 .line > small {
  flex: 1 0 100%;
  order: 3;
  max-width: 100%;
  margin-top: 0;
  text-align: left;
}
.answer117 .links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 16px;
  min-width: 0;
}
.answer117 .notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 2px 14px;
  min-width: 0;
  margin: 0 0 16px;
  padding: 10px 14px;
  border: 1px solid #dcc690;
  border-left: 4px solid var(--saffron);
  border-radius: 6px;
  background-color: #fff6dd;
  color: var(--ink);
  font-size: 0.9rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.answer117 .notice:empty {
  border: 0;
  margin: 0;
  padding: 0;
  background: none;
}
.answer117 .notice .link {
  flex: 0 0 auto;
  margin-block: -10px;
}
.answer117 .actions {
  position: sticky;
  bottom: 0;
  z-index: 10;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  align-items: center;
  min-width: 0;
  margin-top: 20px;
  padding: 12px 20px calc(12px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--hairline);
  background-color: #fffbf2;
  background-image: linear-gradient(#fffbf2, #fffbf2);
  box-shadow: 0 -10px 24px rgba(24, 53, 81, 0.08);
}
.answer117 .wrap > .actions {
  margin: 20px -20px -20px;
}
.answer117 .actions > * {
  width: 100%;
  min-width: 0;
}
.answer117 .actions .link {
  justify-content: center;
  text-align: center;
}
.answer117 .btn {
  appearance: none;
  -webkit-appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: 0;
  min-height: 48px;
  margin: 0;
  padding: 10px 16px;
  border: 1px solid transparent;
  border-radius: 6px;
  background-color: #204766;
  color: #ffffff;
  font-family: var(--sans-bold);
  font-size: 0.95rem;
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  text-decoration: none;
  white-space: normal;
  overflow-wrap: anywhere;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  transition: border-color 160ms ease, opacity 160ms ease;
}
.answer117 .btn.light {
  background-color: var(--paper);
  color: var(--ink);
  border-color: var(--muted);
}
.answer117 .actions > :only-child {
  grid-column: 1 / -1;
}
.answer117 dialog {
  width: min(94%,530px);
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 32px);
  max-height: calc(100dvh - 32px);
  margin: auto;
  padding: 20px;
  border: 1px solid var(--hairline);
  border-radius: 22px;
  background-color: var(--paper);
  color: var(--ink);
  font-family: var(--sans);
  font-size: 0.95rem;
  font-weight: 400;
  line-height: 1.5;
  text-align: left;
  overflow: auto;
  overscroll-behavior: contain;
  box-shadow: 0 24px 60px rgba(24, 53, 81, 0.24);
  overflow-wrap: anywhere;
}
.answer117 dialog::backdrop {
  background-color: rgba(24, 53, 81, 0.48);
  -webkit-backdrop-filter: blur(2px);
  backdrop-filter: blur(2px);
}
.answer117 dialog .dialog-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin: 0 0 10px;
}
.answer117 dialog .dialog-head .link {
  flex: 0 0 auto;
  margin-top: 0;
  white-space: nowrap;
}
.answer117 dialog h2 {
  margin: 0;
  min-width: 0;
  color: var(--ink);
  font-family: var(--serif);
  font-size: 1.4rem;
  font-weight: 400;
  line-height: 1.2;
  text-wrap: balance;
  overflow-wrap: anywhere;
}
.answer117 dialog p {
  margin: 0 0 12px;
}
.answer117 dialog .btn {
  margin-top: 6px;
}
.answer117 dialog .link {
  margin-top: 2px;
}
.answer117 :focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 2px;
}
.answer117 .btn:disabled,
.answer117 .btn[aria-disabled="true"],
.answer117 .tabs button:disabled,
.answer117 .tabs button[aria-disabled="true"],
.answer117 .link:disabled,
.answer117 .link[aria-disabled="true"],
.answer117 .back:disabled,
.answer117 .back[aria-disabled="true"] {
  opacity: 0.5;
  cursor: not-allowed;
}
@media (hover: hover) and (pointer: fine) {
  .answer117 .btn:hover:not(:disabled):not([aria-disabled="true"]) {
    background-color: #173852;
  }
  .answer117 .btn.light:hover:not(:disabled):not([aria-disabled="true"]) {
    background-color: #f2eadb;
  }
  .answer117 .tabs button:hover:not(:disabled):not([aria-pressed="true"]):not([aria-selected="true"]) {
    background-color: #f7f0e2;
  }
  .answer117 .link:hover,
  .answer117 .back:hover {
    text-decoration-thickness: 2px;
  }
}
@media (min-width: 721px) {
  .answer117 h1 {
    font-size: 2.72rem;
  }
  .answer117 .price {
    font-size: 2.72rem;
  }
  .answer117 .split {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 40px;
  }
}
.answer117 .wrap {
  width: 100%;
  max-width: calc(980px + 32px);
  margin-left: auto;
  margin-right: auto;
  padding-left: 16px;
  padding-right: 16px;
}
.answer117 .bouquet {
  display: flex;
  align-items: center;
  gap: 12px;
}
.answer117 .bouquet img.photo {
  flex: none;
  width: 60px;
  height: 74px;
  max-width: none;
  max-height: none;
  aspect-ratio: auto;
  object-fit: cover;
}
.answer117 .bouquet > div {
  min-width: 0;
}
.answer117 .bouquet h2 {
  margin: 0;
  overflow-wrap: anywhere;
  font-family: var(--serif);
  font-size: 1.46rem;
  font-weight: 400;
}
@media (max-width: 720px) {
  .answer117 .bouquet img.photo {
    width: 52px;
    height: 64px;
  }
}
@media (max-width: 720px) {
  .answer117 dialog {
    margin: auto auto 0;
    width: 100%;
    max-width: 100%;
    border-radius: 22px 22px 0 0;
  }
}
@media (max-width: 520px) {
  .answer117 .actions {
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;
    padding-top: 10px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .answer117 {
    scroll-behavior: auto;
  }
  .answer117 *,
  .answer117 *::before,
  .answer117 *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
  .answer117 dialog::backdrop {
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }
}
@media print {
  .answer117 {
    overflow: visible;
    background-color: #ffffff;
    padding-bottom: 0;
  }
  .answer117 .actions {
    position: static;
    box-shadow: none;
    background-color: #ffffff;
    background-image: none;
  }
  .answer117 dialog.q117[open] {
    display: none !important;
  }
  .answer117:has(dialog.q117[open]) .private,
  .answer117:has(dialog.q117[open]) .private-detail,
  .answer117:has(dialog.q117[open]) .sensitive,
  .answer117:has(dialog.q117[open]) .pii,
  .answer117:has(dialog.q117[open]) [data-private],
  .answer117:has(dialog.q117[open]) [data-private="true"],
  .answer117:has(dialog.q117[open]) [data-sensitive],
  .answer117:has(dialog.q117[open]) [data-sensitive="true"] {
    display: none !important;
  }
}
`;
