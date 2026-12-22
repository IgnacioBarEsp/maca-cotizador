export const shareCardStyle117 = `
dialog.q117 {
  --ag-sans: "Jakarta400", "Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  --ag-serif: "Caslon400", "Iowan Old Style", "Palatino Linotype", Georgia, serif;
  --deep: #2e2213;
  --line: #c9ab78;
  --relief: 0 10px 28px #2e221333;
  box-sizing: border-box;
  position: fixed;
  inset: 0;
  width: min(94%, 880px);
  max-width: 100%;
  max-height: 94dvh;
  margin: auto;
  padding: 22px 20px 0;
  overflow: hidden;
  border: 12px solid #b98f59;
  border-radius: 20px;
  background: #ecd9b6;
  background-image: radial-gradient(circle at 23% 37%, #54381c14 0 1px, transparent 1.5px), repeating-linear-gradient(115deg, #ffffff0d 0 2px, transparent 2px 9px);
  background-size: 37px 29px, auto;
  color: var(--deep);
  box-shadow: 0 0 0 1px #7f5e3577, inset 0 1px 0 #fff4d759, 0 18px 48px #2e22134d;
  font-family: var(--ag-sans);
  font-size: 16px;
  font-weight: 400;
  line-height: 1.45;
  text-align: left;
  -webkit-text-size-adjust: 100%;
  color-scheme: light;
}
dialog.q117::before {
  content: "";
  position: absolute;
  z-index: 2;
  left: 50%;
  top: -1px;
  width: 100px;
  height: 18px;
  margin-left: -50px;
  border-radius: 0 0 8px 8px;
  background: linear-gradient(180deg, #e7eaed, #a7aeb5 55%, #80878e);
  box-shadow: inset 0 1px 0 #fff, 0 3px 5px #0000002e;
  pointer-events: none;
}
dialog.q117 small {
  display: block;
  font-size: .875rem;
  line-height: 1.45;
  color: #576576;
  font-weight: 400;
}
dialog.q117 h2 {
  margin: 0;
}
dialog.q117::backdrop {
  background: #112b4238;
  -webkit-backdrop-filter: blur(2px);
  backdrop-filter: blur(2px);
}
dialog.q117[open] {
  display: flex;
  flex-direction: column;
}
dialog.q117,
dialog.q117 *,
dialog.q117 *::before,
dialog.q117 *::after {
  box-sizing: border-box;
}
dialog.q117 *,
dialog.q117 *::before,
dialog.q117 *::after {
  min-width: 0;
}
dialog.q117 h2,
dialog.q117 p,
dialog.q117 div,
dialog.q117 section,
dialog.q117 label,
dialog.q117 details,
dialog.q117 summary,
dialog.q117 button,
dialog.q117 input,
dialog.q117 select,
dialog.q117 canvas {
  margin: 0;
}
dialog.q117 h2 {
  font-family: var(--ag-serif);
  font-weight: 400;
  line-height: 1.2;
  color: var(--deep);
}
dialog.q117 button,
dialog.q117 input,
dialog.q117 select,
dialog.q117 summary {
  font: inherit;
  color: inherit;
}
dialog.q117 button {
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
dialog.q117 .heading {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 0 -20px;
  padding: 12px 20px;
  border-bottom: 1px solid #d6cbb7;
}
dialog.q117 .heading h2 {
  flex: 1 1 auto;
  font: 400 1.5rem/1.2 var(--ag-serif);
  color: var(--deep);
  overflow-wrap: anywhere;
}
dialog.q117 .body {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  gap: 10px;
  min-height: 0;
  padding: 13px 0 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
}
dialog.q117:has(.cardDesign) {
  width: min(94%, 880px);
  max-height: 94dvh;
}
dialog.q117:has(.cardDesign) .body {
  gap: 10px;
  padding-bottom: 0;
}
dialog.q117 .cardDesign {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 24px;
  min-width: 0;
}
dialog.q117 .cardProof {
  align-self: start;
  position: sticky;
  top: 90px;
  min-width: 0;
  text-align: center;
}
dialog.q117 .cardView {
  scroll-margin-top: 88px;
  min-height: 110px;
  min-width: 0;
  display: grid;
  place-items: center;
}
dialog.q117 .cardView canvas {
  display: block;
  max-height: 48dvh;
  width: auto;
  max-width: 100%;
  height: auto;
  border-radius: 6px;
  object-fit: contain;
  box-shadow: var(--relief);
}
dialog.q117 .proofMeta {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  text-align: left;
  gap: 4px 8px;
}
dialog.q117 .proofMeta > b {
  flex: 0 0 auto;
  font-weight: 600;
}
dialog.q117 .cardLine {
  flex: 1 1 132px;
  min-width: 0;
  overflow-wrap: anywhere;
}
dialog.q117 .cardLine b {
  font: 400 1.06rem/1.45 var(--ag-serif);
  color: #1c2630;
}
dialog.q117 .cardLine small {
  font-size: .83rem;
}
dialog.q117 .cardTools {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
dialog.q117 .cardTools label {
  display: flex;
  flex-direction: column;
  font-size: .91rem;
  line-height: 1.35;
}
dialog.q117 .cardTools label.check {
  flex-direction: row;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  cursor: pointer;
}
dialog.q117 .cardTools select,
dialog.q117 .cardTools input {
  width: 100%;
  margin-top: 4px;
  min-height: 48px;
  padding: 9px;
  border: 1px solid #998c7e;
  border-radius: 6px;
  background: #fffcf6;
  color: var(--deep);
  font: inherit;
  font-size: 1rem;
  line-height: 1.35;
}
dialog.q117 .cardTools select {
  max-width: 100%;
}
dialog.q117 .cardTools input[type="checkbox"] {
  width: 20px;
  height: 20px;
  min-height: 0;
  margin: 0;
  padding: 0;
  flex: 0 0 auto;
  border: 0;
  border-radius: 0;
  background: none;
  accent-color: #204763;
}
dialog.q117 .cardTools details {
  border-bottom: 1px solid var(--line);
}
dialog.q117 .cardTools summary {
  min-height: 48px;
  padding: 12px 0;
  font-size: .92rem;
  font-weight: 600;
  line-height: 1.4;
  cursor: pointer;
}
dialog.q117 .cardTools summary::marker {
  color: #204763;
}
dialog.q117 .cardTools .note {
  white-space: pre-line;
  overflow-wrap: anywhere;
  padding: 12px 0;
  border: 0;
  background: none;
  line-height: 1.5;
}
dialog.q117 .shareResult {
  padding: 10px 0;
  border-block: 1px solid #a99b83;
  color: var(--deep);
  font-size: .95rem;
  overflow-wrap: anywhere;
}
dialog.q117 .link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  gap: 6px;
  min-height: 48px;
  height: auto;
  padding: 0 2px;
  border: 0;
  border-radius: 0;
  background: none;
  color: var(--deep);
  font: 600 .95rem/1.2 var(--ag-sans);
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
  cursor: pointer;
}
dialog.q117 .link:hover {
  text-decoration-thickness: 2px;
}
dialog.q117 .link svg,
dialog.q117 .btn svg {
  flex: 0 0 auto;
  width: 1.15em;
  height: 1.15em;
}
dialog.q117 .btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-height: 48px;
  padding: 12px 18px;
  border: 0;
  border-radius: 6px;
  background: #204763;
  color: #fffcf6;
  font: 600 1rem/1.2 var(--ag-sans);
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}
dialog.q117 .btn:hover {
  background: #173852;
}
dialog.q117 button:focus-visible,
dialog.q117 select:focus-visible,
dialog.q117 input:focus-visible,
dialog.q117 summary:focus-visible {
  outline: 3px solid #155eef;
  outline-offset: 2px;
}
dialog.q117 .spread {
  display: flex;
  align-items: center;
  justify-content: center;
}
dialog.q117 .cardFoot {
  flex: 0 0 auto;
  position: sticky;
  bottom: 0;
  z-index: 1;
  margin: 0 -20px;
  padding: 12px 20px max(4px, env(safe-area-inset-bottom));
  border-top: 1.5px dashed var(--line);
  background: #ecd9b6;
  box-shadow: 0 -9px 20px -17px #3c281966;
}
dialog.q117 .cardFoot .spread {
  flex-wrap: wrap;
  gap: 0 10px;
}
dialog.q117 .cardFoot .link {
  min-height: 48px;
  gap: 4px;
  font-size: .87rem;
}
dialog.q117 .cardFoot:has(.confirmShare) {
  display: flex;
  flex-direction: column;
}
dialog.q117 .cardFoot .confirmShare {
  color: #2a6246;
  text-decoration: underline;
  text-underline-offset: 4px;
}
dialog.q117 :is(.shareResult, #shareNote, #copyState, #cardState):empty {
  display: none;
}
dialog.q117[data-large=true] .cardDesign {
  grid-template-columns: 1fr;
}
dialog.q117[data-large=true] .cardProof {
  position: static;
}
dialog.q117[data-large=true] .cardView canvas {
  width: 100%;
  max-height: none;
}
dialog.q117[data-big=true] .cardDesign {
  grid-template-columns: 1fr;
}
dialog.q117[data-big=true] .cardProof,
dialog.q117[data-big=true] .cardFoot {
  position: static;
}
dialog.q117[data-night=true] {
  --deep: #f2e6d2;
  --line: #6b5435;
  --relief: 0 14px 36px #00000073;
  color-scheme: dark;
  border-color: #5f4a2d;
  background: #33291d;
  background-image: repeating-linear-gradient(115deg, #ffffff08 0 2px, transparent 2px 9px);
  color: var(--deep);
  box-shadow: 0 0 0 1px #21180f, 0 18px 48px #00000080;
}
dialog.q117[data-night=true]::backdrop {
  background: #050a10b3;
}
dialog.q117[data-night=true] .heading {
  border-bottom-color: #405066;
}
dialog.q117[data-night=true] .heading h2 {
  color: var(--deep);
}
dialog.q117[data-night=true] .cardLine b {
  color: #f2e9da;
}
dialog.q117[data-night=true] small {
  color: #c9d3de;
}
dialog.q117[data-night=true] .cardTools select,
dialog.q117[data-night=true] .cardTools input {
  border-color: #6f8094;
  background: #1a2b3f;
  color: #f2e9da;
}
dialog.q117[data-night=true] .cardTools input[type="checkbox"] {
  border: 0;
  background: none;
  accent-color: #e8d8b8;
}
dialog.q117[data-night=true] .cardTools summary::marker {
  color: #e8d8b8;
}
dialog.q117[data-night=true] .shareResult {
  border-color: #7d8da0;
  color: var(--deep);
}
dialog.q117[data-night=true] .link {
  color: var(--deep);
}
dialog.q117[data-night=true] .btn {
  background: #e8d8b8;
  color: #153253;
}
dialog.q117[data-night=true] .btn:hover {
  background: #f3e6cb;
}
dialog.q117[data-night=true] .cardFoot {
  background: #33291d;
  border-top-color: #6b5435;
  box-shadow: 0 -9px 20px -17px #000000b3;
}
dialog.q117[data-night=true] .cardFoot .confirmShare {
  color: #8fd3ad;
}
dialog.q117[data-night=true] button:focus-visible,
dialog.q117[data-night=true] select:focus-visible,
dialog.q117[data-night=true] input:focus-visible,
dialog.q117[data-night=true] summary:focus-visible {
  outline-color: #c8dfee;
}
@media (max-width: 720px) {
  dialog.q117 {
    width: 100%;
    max-width: 100%;
    max-height: 96dvh;
    margin: auto auto 0;
    border-radius: 24px 24px 0 0;
  }
  dialog.q117:has(.cardDesign) {
    width: 100%;
    max-height: 96dvh;
  }
  dialog.q117 .cardDesign {
    grid-template-columns: 1fr;
    gap: 10px;
  }
  dialog.q117 .cardProof {
    position: static;
  }
  dialog.q117 .cardView canvas {
    max-height: min(29dvh, 256px);
  }
  dialog.q117 .proofMeta {
    margin-top: 8px;
  }
  dialog.q117 .cardFoot .btn {
    min-height: 50px;
  }
  dialog.q117 .cardFoot .link {
    min-height: 48px;
    height: auto;
    flex: 0 0 auto;
  }
  dialog.q117:has(.cardDesign) #dlgTitle,
  dialog.q117:has(.cardDesign) .heading h2 {
    font-size: 1.22rem;
  }
  dialog.q117:has(.cardDesign) .heading {
    padding-block: 6px;
  }
  dialog.q117:has(.cardDesign) .body {
    padding-top: 13px;
  }
}
@media (max-height: 560px) {
  dialog.q117 .cardProof,
  dialog.q117 .cardFoot {
    position: static;
  }
}
@media print {
  :root:has(dialog.q117[open]) {
    visibility: hidden !important;
  }
  :root:has(dialog.q117[open]) dialog.q117:has(.cardDesign),
  :root:has(dialog.q117[open]) dialog.q117:has(.cardDesign) * {
    visibility: hidden !important;
  }
  :root:has(dialog.q117[open]) dialog.q117:has(.cardDesign) .cardView canvas {
    visibility: visible !important;
  }
  dialog.q117:has(.cardDesign) :is(.cardTools, .proofMeta, .heading, .noPrint, .cardFoot) {
    display: none !important;
  }
  dialog.q117:has(.cardDesign),
  dialog.q117:has(.cardDesign) .body {
    position: static;
    display: block;
    overflow: visible;
    max-height: none;
    box-shadow: none;
  }
  dialog.q117:has(.cardDesign) {
    inset: auto;
    width: auto;
    max-width: 100%;
    margin: 0;
    padding: 0;
    border-radius: 0;
    background: transparent;
  }
  dialog.q117:has(.cardDesign) .body {
    padding: 0;
  }
  dialog.q117 .cardDesign {
    display: block;
  }
  dialog.q117:has(.cardDesign) .cardProof {
    position: static;
  }
  dialog.q117:has(.cardDesign) .cardView canvas,
  dialog.q117[data-large=true] .cardView canvas {
    width: auto;
    max-width: 100%;
    max-height: 94vh;
    height: auto;
    border-radius: 0;
    box-shadow: none;
  }
  dialog.q117::backdrop {
    display: none !important;
  }
}
`;
