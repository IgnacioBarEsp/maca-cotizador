export const purchaseStyle117: string = `
.buy117 {
  --paper:#fbfaf6;
  --ink:#152e52;
  --muted:#576576;
  --dim:#576576;
  --line:#e3e2dc;
  --blue:#183e76;
  --green:#276551;
  --field:#fffefb;
  --ag-sans:"Plus Jakarta Sans", Jakarta, "Segoe UI", system-ui, -apple-system, sans-serif;
  --ag-serif:Caslon, "Caslon 540", "Libre Caslon Text", Georgia, serif;
  box-sizing:border-box;
  flex:1 1 auto;
  display:flex;
  flex-direction:column;
  height:100%;
  min-height:0;
  min-width:0;
  overflow:auto;
  background:var(--paper);
  color:var(--ink);
  font-family:var(--ag-sans);
  font-weight:400;
  font-size:1rem;
  line-height:1.5;
  -webkit-text-size-adjust:100%;
  text-size-adjust:100%;
}
.buy117 *,
.buy117 *::before,
.buy117 *::after {
  box-sizing:border-box;
}
.buy117 button,
.buy117 input,
.buy117 select,
.buy117 textarea {
  font:inherit;
  color:inherit;
}
.buy117 button {
  cursor:pointer;
}
.buy117 a {
  color:var(--blue);
}
.buy117 h1,
.buy117 h2,
.buy117 h3,
.buy117 p {
  margin:0;
}
.buy117 h1 {
  font-family:var(--ag-serif);
  font-weight:400;
  font-size:clamp(1.9rem,5vw,2.8rem);
  line-height:1.05;
  letter-spacing:.01em;
  overflow-wrap:anywhere;
}
.buy117 h2 {
  font-family:var(--ag-serif);
  font-weight:400;
  font-size:clamp(1.45rem,4vw,1.85rem);
  line-height:1.15;
  overflow-wrap:anywhere;
}
.buy117 h3 {
  font-family:var(--ag-sans);
  font-weight:600;
  font-size:1.05rem;
  line-height:1.3;
  overflow-wrap:anywhere;
}
.buy117 > .wrap {
  width:100%;
  max-width:1100px;
  margin:0 auto;
  padding:20px;
  display:flex;
  flex-direction:column;
  gap:24px;
  min-width:0;
  flex:1 0 auto;
  overflow-wrap:anywhere;
}
.buy117 > .wrap > *,
.buy117 .stack > *,
.buy117 .spread > *,
.buy117 .shopGrid > *,
.buy117 .shelfSheet > form.stack > * {
  min-width:0;
  max-width:100%;
}
.buy117 .head {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:4px 14px;
  padding-bottom:14px;
  border-bottom:1px solid var(--line);
  min-width:0;
}
.buy117 .head h1 {
  order:-1;
  flex:1 1 100%;
}
.buy117 .head .link:last-child {
  margin-left:auto;
  text-align:right;
}
.buy117 .link {
  appearance:none;
  display:inline-flex;
  align-items:center;
  min-height:48px;
  min-width:0;
  padding:0;
  background:none;
  border:0;
  color:var(--blue);
  font-family:var(--ag-sans);
  font-weight:600;
  line-height:1.3;
  text-align:left;
  text-decoration:underline;
  text-underline-offset:3px;
  overflow-wrap:anywhere;
}
.buy117 .link:hover {
  text-decoration-thickness:2px;
}
.buy117 .stack {
  display:flex;
  flex-direction:column;
  gap:16px;
  min-width:0;
  overflow-wrap:anywhere;
}
.buy117 .spread {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  justify-content:space-between;
  gap:10px 16px;
  min-width:0;
  overflow-wrap:anywhere;
}
.buy117 .chips {
  display:flex;
  flex-wrap:wrap;
  gap:8px;
  min-width:0;
}
.buy117 .chip {
  appearance:none;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  min-height:48px;
  max-width:100%;
  padding:10px 16px;
  border:1px solid #7a8695;
  border-radius:999px;
  background:var(--field);
  color:var(--ink);
  font-family:var(--ag-sans);
  font-weight:600;
  line-height:1.25;
  text-align:center;
  overflow-wrap:anywhere;
}
.buy117 .chip.on {
  background:var(--blue);
  border-color:var(--blue);
  color:#fff;
}
.buy117 .btn {
  appearance:none;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  gap:8px;
  min-height:48px;
  max-width:100%;
  min-width:0;
  padding:10px 18px;
  border:1px solid var(--blue);
  border-radius:999px;
  background:var(--blue);
  color:#fff;
  font-family:var(--ag-sans);
  font-weight:600;
  line-height:1.25;
  text-align:center;
  text-decoration:none;
  overflow-wrap:anywhere;
}
.buy117 .btn.light {
  background:var(--field);
  border-color:#7a8695;
  color:var(--blue);
}
.buy117 .btn:disabled {
  opacity:.55;
  cursor:not-allowed;
}
.buy117 .twos {
  display:grid;
  grid-template-columns:repeat(2,minmax(0,1fr));
  gap:12px;
  min-width:0;
}
.buy117 .twos label {
  display:flex;
  flex-direction:column;
  gap:6px;
  min-width:0;
  font-weight:600;
}
.buy117 .twos label > span {
  display:block;
  line-height:1.35;
  overflow-wrap:anywhere;
}
.buy117 input[type="date"],
.buy117 input[type="time"],
.buy117 input[type="search"],
.buy117 input[type="text"],
.buy117 input[type="number"],
.buy117 select,
.buy117 textarea {
  display:block;
  width:100%;
  max-width:100%;
  min-width:0;
  min-height:48px;
  padding:10px 12px;
  border:1px solid #7a8695;
  border-radius:6px;
  background:var(--field);
  color:var(--ink);
  font:400 1rem/1.35 var(--ag-sans);
}
.buy117 input[type="number"] {
  font-variant-numeric:tabular-nums;
}
.buy117 textarea {
  resize:vertical;
}
.buy117 input::placeholder,
.buy117 textarea::placeholder {
  color:var(--muted);
  opacity:1;
}
.buy117 input:focus-visible,
.buy117 select:focus-visible,
.buy117 textarea:focus-visible,
.buy117 button:focus-visible,
.buy117 a:focus-visible,
.buy117 summary:focus-visible {
  outline:3px solid rgba(24,62,118,.42);
  outline-offset:2px;
}
.buy117 input[type="date"]:focus-visible,
.buy117 input[type="time"]:focus-visible,
.buy117 input[type="search"]:focus-visible,
.buy117 input[type="text"]:focus-visible,
.buy117 input[type="number"]:focus-visible,
.buy117 select:focus-visible,
.buy117 textarea:focus-visible {
  border-color:var(--blue);
}
.buy117 .muted {
  color:var(--muted);
}
.buy117 .warn {
  color:#8a3a1f;
  background:#fff1e8;
  border:1px solid #efc8b4;
  border-radius:6px;
  padding:9px 12px;
  overflow-wrap:anywhere;
}
.buy117 .good {
  color:var(--green);
}
.buy117 .orderRow {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:4px 12px;
  width:100%;
  min-width:0;
  min-height:48px;
  padding:12px 0;
  border:0;
  border-top:1px solid var(--line);
  border-radius:0;
  background:transparent;
  color:var(--ink);
  font:400 1rem/1.4 var(--ag-sans);
  text-align:left;
  overflow-wrap:anywhere;
}
.buy117 .orderRow:first-child {
  border-top:0;
}
.buy117 button.orderRow {
  cursor:pointer;
}
.buy117 .orderRow b,
.buy117 .orderRow strong {
  font-weight:600;
}
.buy117 .orderRow small {
  color:var(--muted);
  font-size:.9rem;
  line-height:1.4;
}
.buy117 .shopGrid {
  display:grid;
  gap:24px;
  align-items:start;
  min-width:0;
}
.buy117 .shopGrid > section,
.buy117 .shopGrid > aside {
  min-width:0;
}
.buy117 .shopGrid > aside {
  gap:24px;
}
.buy117 .shopGrid .shelfNote {
  min-width:0;
  padding:18px 14px;
  border:1px solid var(--line);
  border-radius:18px;
  background:linear-gradient(115deg,#f7f1e2,#f6f0e358);
}
.buy117 .purchase {
  display:grid;
  grid-template-columns:48px minmax(0,1fr);
  align-items:start;
  min-width:0;
  border-top:1px solid var(--line);
  overflow-wrap:anywhere;
}
.buy117 .purchase.covered {
  grid-template-columns:minmax(0,1fr);
}
.buy117 .purchase input[type="checkbox"] {
  appearance:none;
  -webkit-appearance:none;
  display:grid;
  place-items:center;
  justify-self:start;
  width:48px;
  height:48px;
  min-height:48px;
  margin:4px 0;
  padding:10px;
  border:none;
  border-radius:7px;
  background:none;
  cursor:pointer;
}
.buy117 .purchase input[type="checkbox"]:before {
  content:'';
  display:grid;
  place-items:center;
  width:24px;
  height:24px;
  border-radius:7px;
  border:2px solid #7a8695;
  background:var(--field);
  color:#fff;
  font-family:var(--ag-sans);
  font-weight:600;
  line-height:1;
}
.buy117 .purchase input[type="checkbox"]:checked:before {
  content:'✓';
  color:#fff;
  background:var(--green);
  border-color:var(--green);
}
.buy117 .purchase input:checked:before {
  animation:none;
}
.buy117 .purchase input:checked + details summary span {
  text-decoration:line-through;
  color:var(--dim);
}
.buy117 .purchase details {
  min-width:0;
}
.buy117 .purchase details[open] {
  padding-bottom:10px;
}
.buy117 .purchase summary {
  display:flex;
  flex-wrap:wrap;
  align-items:center;
  gap:4px 8px;
  min-height:56px;
  padding:10px 0;
  min-width:0;
  cursor:pointer;
  list-style:none;
  overflow-wrap:anywhere;
}
.buy117 .purchase summary::-webkit-details-marker {
  display:none;
}
.buy117 .purchase summary::marker {
  content:'';
}
.buy117 .purchase summary span {
  flex:1 1 auto;
  min-width:0;
  overflow-wrap:anywhere;
}
.buy117 .purchase summary b {
  margin-left:auto;
  color:var(--blue);
  font-weight:600;
  font-variant-numeric:tabular-nums;
}
.buy117 .purchase summary small {
  flex-basis:100%;
  font:400 .9rem/1.4 var(--ag-sans);
}
.buy117 .purchase summary:after {
  content:'⌄';
  order:-1;
  flex:0 0 auto;
  display:inline-block;
  color:var(--dim);
  line-height:1;
  transition:transform .15s ease;
}
.buy117 .purchase details[open] summary:after {
  transform:rotate(180deg);
}
.buy117 .purchase details > *:not(summary) {
  min-width:0;
  overflow-wrap:anywhere;
}
.buy117 .purchase details > p,
.buy117 .purchase details > div {
  margin:0 0 6px;
  color:var(--muted);
}
.buy117 .shelfSheet {
  position:fixed;
  inset:0;
  z-index:1000;
  display:flex;
  align-items:flex-end;
  justify-content:center;
  width:auto;
  height:auto;
  max-width:none;
  max-height:none;
  margin:0;
  padding:10px;
  padding-bottom:max(10px, env(safe-area-inset-bottom));
  border:0;
  background:rgba(21,46,82,.44);
  color:var(--ink);
  overflow:auto;
  overscroll-behavior:contain;
}
.buy117 .shelfSheet > form.stack {
  width:min(100%,680px);
  max-width:100%;
  max-height:calc(100vh - 20px);
  max-height:calc(100dvh - 20px);
  min-height:0;
  margin:0;
  padding:18px;
  gap:14px;
  border:1px solid var(--line);
  border-radius:18px;
  background:var(--paper);
  box-shadow:0 18px 60px rgba(21,46,82,.22);
  overflow-y:auto;
  overscroll-behavior:contain;
  -webkit-overflow-scrolling:touch;
  overflow-wrap:anywhere;
}
.buy117 .shelfSheet > form.stack > * {
  flex:0 0 auto;
}
.buy117 .shelfSheet label {
  min-width:0;
  font-weight:600;
}
.buy117 .shelfSheet label > span {
  display:block;
  line-height:1.35;
  overflow-wrap:anywhere;
}
.buy117 .shelfSheet > form.stack > label {
  display:flex;
  flex-direction:column;
  gap:6px;
}
.buy117 summary {
  min-height:48px;
  cursor:pointer;
}
.buy117 .shelfSheet .shelfField[hidden] {display:none}
.buy117 .shelfField {
  display:flex;
  flex-direction:column;
  gap:6px;
  min-width:0;
}
.buy117 .shelfField > span {
  display:block;
  font-weight:600;
  line-height:1.35;
  color:var(--ink);
  overflow-wrap:anywhere;
}
.buy117 .shelfField > input {
  display:block;
  width:100%;
  max-width:100%;
  min-width:0;
  min-height:48px;
  padding:10px 12px;
  border:1px solid #7a8695;
  border-radius:6px;
  background:var(--field);
  color:var(--ink);
  font:400 1rem/1.35 var(--ag-sans);
}
.buy117 .shelfField > input[type="number"] {
  font-variant-numeric:tabular-nums;
}
.buy117 .shelfSheet input[type="search"] {
  font-weight:400;
}
.buy117 .shelfFoot {
  position:sticky;
  bottom:0;
  z-index:1;
  background:#fffcf6;
  padding:8px 0;
}
.buy117 .shelfFoot .btn {
  width:100%;
}
@media (min-width:760px) {
  .buy117 .head {
    display:grid;
    grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);
    align-items:center;
  }
  .buy117 .head h1 {
    order:initial;
    flex:initial;
    text-align:center;
  }
  .buy117 .head .link:last-child {
    margin-left:0;
    justify-self:end;
  }
}
@media (min-width:851px) {
  .buy117 .shopGrid {
    grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);
    gap:clamp(34px,6vw,86px);
  }
}
@media (max-width:560px) {
  .buy117 .twos {
    grid-template-columns:minmax(0,1fr);
  }
}
`;
