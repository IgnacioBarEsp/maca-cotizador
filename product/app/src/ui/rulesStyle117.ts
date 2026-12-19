export const rulesStyle117: string = `
.buy117.rules549 {
  --rules-paper:#fffcf6;
  --rules-line:#dcd6c9;
  --rules-muted:#516173;
  --rules-focus:#155eef;
  --rules-radius:6px;
  --rules-radius-dialog:18px;
  --rules-radius-pill:999px;
  background:var(--rules-paper);
  color:var(--ink);
}
.buy117.rules549 > .wrap {
  width:100%;
  max-width:800px;
  margin:0 auto;
  padding:20px 20px 0;
  gap:22px;
  min-width:0;
  flex:1 0 auto;
  overflow-wrap:anywhere;
}
.buy117.rules549 h1 {
  margin:0;
  font-family:var(--ag-serif);
  font-weight:400;
  font-size:clamp(1.9rem,4vw,2.72rem);
  line-height:1.05;
  letter-spacing:.01em;
  overflow-wrap:anywhere;
}
.buy117.rules549 h2 {
  margin:0;
  font-family:var(--ag-serif);
  font-weight:400;
  font-size:1.55rem;
  line-height:1.15;
  overflow-wrap:anywhere;
}
.buy117.rules549 h3 {
  margin:0;
  font-family:var(--ag-sans);
  font-weight:600;
  font-size:1.05rem;
  line-height:1.3;
  overflow-wrap:anywhere;
}
.buy117.rules549 small {
  display:block;
  margin:0;
  color:#516173;
  font-family:var(--ag-sans);
  font-size:.875rem;
  line-height:1.45;
  overflow-wrap:anywhere;
}
.buy117.rules549 .rulesHead {
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  gap:6px;
  min-width:0;
  padding-bottom:4px;
}
.buy117.rules549 .back {
  appearance:none;
  display:inline-flex;
  align-items:center;
  gap:6px;
  min-height:48px;
  min-width:0;
  padding:0 4px 0 0;
  border:0;
  background:transparent;
  color:var(--blue);
  font:600 .95rem/1.2 var(--ag-sans);
  text-decoration:underline;
  text-underline-offset:4px;
  cursor:pointer;
}
.buy117.rules549 .back svg {
  flex:0 0 auto;
  width:24px;
  height:24px;
}
.buy117.rules549 .back:hover {
  color:var(--ink);
}
.buy117.rules549 .readOnlyNote {
  margin:0;
  color:#516173;
  font:600 .9375rem/1.45 var(--ag-sans);
  overflow-wrap:anywhere;
}
.buy117.rules549 .panel,
.buy117.rules549 section.rulesSection {
  width:100%;
  margin:0;
  padding:20px 0 2px;
  border:0;
  border-top:1px solid #dcd6c9;
  border-radius:0;
  background:transparent;
  box-shadow:none;
}
.buy117.rules549 .stack {
  display:flex;
  flex-direction:column;
  gap:16px;
  min-width:0;
  overflow-wrap:anywhere;
}
.buy117.rules549 .stack > *,
.buy117.rules549 .priceRow > *,
.buy117.rules549 .field > * {
  min-width:0;
  max-width:100%;
}
.buy117.rules549 .field {
  display:flex;
  flex-direction:column;
  gap:6px;
  min-width:0;
  font-family:var(--ag-sans);
  font-weight:600;
  line-height:1.35;
  color:var(--ink);
}
.buy117.rules549 .field > span {
  display:block;
  overflow-wrap:anywhere;
}
.buy117.rules549 input:not([type="checkbox"]),
.buy117.rules549 select,
.buy117.rules549 textarea {
  display:block;
  width:100%;
  max-width:100%;
  min-width:0;
  min-height:52px;
  padding:12px 14px;
  border:1px solid #7a8695;
  border-radius:var(--rules-radius);
  background:var(--field);
  color:var(--ink);
  font:400 1rem/1.35 var(--ag-sans);
}
.buy117.rules549 input[type="number"] {
  font-variant-numeric:tabular-nums;
}
.buy117.rules549 .check {
  display:flex;
  align-items:center;
  gap:10px;
  min-height:48px;
  font-family:var(--ag-sans);
  font-weight:600;
  line-height:1.35;
  cursor:pointer;
}
.buy117.rules549 .check input[type="checkbox"] {
  flex:0 0 auto;
  width:22px;
  height:22px;
  margin:0;
  accent-color:#183e76;
  cursor:pointer;
}
.buy117.rules549 .switchRow {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:12px 16px;
  min-height:48px;
  font-family:var(--ag-sans);
  font-weight:600;
  line-height:1.35;
  cursor:pointer;
}
.buy117.rules549 .switchRow > span {
  min-width:0;
  overflow-wrap:anywhere;
}
.buy117.rules549 .switchRow input[type="checkbox"] {
  appearance:none;
  -webkit-appearance:none;
  position:relative;
  flex:0 0 auto;
  width:48px;
  height:28px;
  min-height:0;
  margin:0;
  padding:0;
  border:2px solid #7a8695;
  border-radius:var(--rules-radius-pill);
  background:var(--field);
  cursor:pointer;
}
.buy117.rules549 .switchRow input[type="checkbox"]::after {
  content:"";
  position:absolute;
  top:3px;
  left:3px;
  width:18px;
  height:18px;
  border-radius:50%;
  background:#7a8695;
  transition:left .15s ease;
}
.buy117.rules549 .switchRow input[type="checkbox"]:checked {
  border-color:#183e76;
  background:#183e76;
}
.buy117.rules549 .switchRow input[type="checkbox"]:checked::after {
  left:23px;
  background:#fff;
}
.buy117.rules549 .fieldError {
  display:block;
  color:#a53235;
  font:600 .8125rem/1.4 var(--ag-sans);
  overflow-wrap:anywhere;
}
.buy117.rules549 .priceItem {
  appearance:none;
  display:flex;
  align-items:center;
  gap:14px;
  width:100%;
  min-height:64px;
  padding:12px 0;
  border:0;
  border-top:1px solid #dcd6c9;
  background:transparent;
  color:var(--ink);
  text-align:left;
  cursor:pointer;
}
.buy117.rules549 .priceItemIcon {
  flex:0 0 auto;
  display:grid;
  place-items:center;
  width:42px;
  height:42px;
  color:#183e76;
}
.buy117.rules549 .priceItemIcon svg {
  width:26px;
  height:26px;
}
.buy117.rules549 .priceItemCopy {
  display:flex;
  flex-direction:column;
  gap:2px;
  flex:1 1 auto;
  min-width:0;
}
.buy117.rules549 .priceItemTitle {
  font-family:var(--ag-serif);
  font-size:1.28rem;
  font-weight:400;
  line-height:1.2;
  overflow-wrap:anywhere;
}
.buy117.rules549 .priceItemChevron {
  flex:0 0 auto;
  width:20px;
  height:20px;
  color:#516173;
}
.buy117.rules549 .examplePanel {
  display:flex;
  flex-direction:column;
  gap:10px;
  margin:0;
  padding:16px 0;
  border-top:1px solid #dcd6c9;
  border-bottom:1px solid #dcd6c9;
  min-width:0;
}
.buy117.rules549 .exampleFacts {
  display:flex;
  flex-wrap:wrap;
  gap:8px 20px;
  margin:0;
}
.buy117.rules549 .exampleFacts > div {
  display:flex;
  flex-direction:column;
  gap:2px;
  min-width:0;
}
.buy117.rules549 .exampleFacts dt {
  color:#516173;
  font-family:var(--ag-sans);
  font-size:.875rem;
  line-height:1.35;
}
.buy117.rules549 .exampleFacts dd {
  margin:0;
  font-family:var(--ag-sans);
  font-weight:600;
  line-height:1.35;
  font-variant-numeric:tabular-nums;
}
.buy117.rules549 .exampleList {
  display:flex;
  flex-direction:column;
  gap:8px;
  margin:0;
  padding:0;
  list-style:none;
}
.buy117.rules549 .exampleList li {
  display:flex;
  flex-wrap:wrap;
  align-items:baseline;
  justify-content:space-between;
  gap:4px 12px;
  padding-top:8px;
  border-top:1px solid #e3e2dc;
  min-width:0;
}
.buy117.rules549 .priceRow {
  display:flex;
  flex-direction:column;
  gap:6px;
  padding:14px 0 4px;
  border-top:1px solid #e3e2dc;
  min-width:0;
}
.buy117.rules549 .customName {
  display:flex;
  flex-direction:column;
  gap:6px;
  min-width:0;
}
.buy117.rules549 [hidden] {
  display:none !important;
}
.buy117.rules549 .btn {
  min-height:48px;
  border-radius:var(--rules-radius);
  font-family:var(--ag-sans);
}
.buy117.rules549 .srOnly {
  position:absolute;
  width:1px;
  height:1px;
  padding:0;
  margin:-1px;
  overflow:hidden;
  clip:rect(0,0,0,0);
  white-space:nowrap;
  border:0;
}
.buy117.rules549 .btn.tint {
  background:#edf3fa;
  border-color:#edf3fa;
  color:#183e76;
}
.buy117.rules549 .btn.tint:hover {
  background:#e0ebf7;
  border-color:#e0ebf7;
}
.buy117.rules549 .btn.danger {
  background:#a53235;
  border-color:#a53235;
  color:#fff;
}
.buy117.rules549 .btn.danger:hover {
  background:#8f282b;
  border-color:#8f282b;
}
.buy117.rules549 .actions {
  position:sticky;
  bottom:0;
  z-index:5;
  display:flex;
  align-items:center;
  justify-content:flex-end;
  flex-wrap:wrap;
  gap:10px 12px;
  margin-top:6px;
  padding:12px 0 max(12px, env(safe-area-inset-bottom));
  border-top:1px solid #dcd6c9;
  background:#fffcf6;
  box-shadow:0 -6px 18px rgba(21,46,82,.10);
}
.buy117.rules549 .actions .btn {
  min-width:140px;
}
.buy117.rules549 .actions .error {
  flex:1 1 100%;
  min-height:0;
}
.buy117.rules549 .actions .error:empty {
  display:none;
}
.buy117.rules549 .actions .saved {
  flex:1 1 100%;
  margin:0;
  color:#166534;
  font:600 .9375rem/1.45 var(--ag-sans);
  overflow-wrap:anywhere;
}
.buy117.rules549 .actions .saved:empty {
  display:none;
}
.buy117.rules549 .saveCause {
  color:#a53235;
  flex:1 1 160px;
  text-align:right;
}
.buy117.rules549 .error {
  min-height:22px;
  margin:0;
  color:#a53235;
  font:600 .9375rem/1.45 var(--ag-sans);
  overflow-wrap:anywhere;
}
.buy117.rules549 .error:empty {
  min-height:0;
}
.buy117.rules549 .fieldConflict {
  display:flex;
  flex-direction:column;
  gap:6px;
  min-width:0;
  padding:10px 12px;
  border:1px solid #d9b68c;
  border-radius:var(--rules-radius);
  background:#fff7e8;
}
.buy117.rules549 .fieldConflict p,
.buy117.rules549 .fieldConflict small {
  margin:0;
  overflow-wrap:anywhere;
}
.buy117.rules549 .fieldConflict .ownValue {
  color:#516173;
  font:600 .875rem/1.4 var(--ag-sans);
}
.buy117.rules549 .undoNotice {
  display:flex;
  align-items:center;
  justify-content:space-between;
  flex-wrap:wrap;
  gap:8px 12px;
  min-width:0;
  padding:10px 12px;
  border:1px solid #dcd6c9;
  border-radius:var(--rules-radius);
  background:#f4f1e8;
  color:var(--ink);
  font:600 .9375rem/1.4 var(--ag-sans);
  overflow-wrap:anywhere;
}
.buy117.rules549 .confirmOverlay {
  position:fixed;
  inset:0;
  z-index:30;
  display:flex;
  align-items:center;
  justify-content:center;
  padding:20px;
  background:rgba(21,46,82,.45);
}
.buy117.rules549 .labelRow {
  display:grid;
  grid-template-columns:minmax(0,1fr) auto;
  gap:8px 10px;
  align-items:end;
  min-width:0;
}
.buy117.rules549 .labelRow .btn {
  padding-left:14px;
  padding-right:14px;
}
.buy117.rules549 .status {
  min-height:22px;
  margin:0;
  color:#166534;
  font:600 .9375rem/1.45 var(--ag-sans);
  overflow-wrap:anywhere;
}
.buy117.rules549 .status:empty {
  min-height:0;
}
.buy117.rules549 .confirmDialog {
  position:fixed;
  inset:0;
  display:flex;
  flex-direction:column;
  gap:12px;
  width:min(calc(100vw - 40px),440px);
  max-width:calc(100vw - 24px);
  max-height:calc(100vh - 40px);
  margin:auto;
  padding:20px;
  border:0;
  border-radius:var(--rules-radius-dialog);
  background:#fffcf6;
  color:var(--ink);
  box-shadow:0 18px 60px rgba(21,46,82,.24);
  overflow:auto;
  overflow-wrap:anywhere;
}
.buy117.rules549 .confirmDialog::backdrop {
  background:rgba(21,46,82,.45);
}
.buy117.rules549 .confirmDialog p {
  margin:0;
  font-family:var(--ag-sans);
  line-height:1.45;
}
.buy117.rules549 .confirmActions {
  display:flex;
  justify-content:flex-end;
  flex-wrap:wrap;
  gap:10px;
  margin-top:4px;
}
.buy117.rules549 :focus-visible{outline:3px solid #155eef;outline-offset:2px}
@media (max-width:420px) {
  .buy117.rules549 > .wrap {
    padding:16px 16px 0;
  }
  .buy117.rules549 .actions {
    justify-content:stretch;
  }
  .buy117.rules549 .actions .btn {
    flex:1 1 140px;
  }
  .buy117.rules549 .confirmActions .btn {
    flex:1 1 140px;
  }
  .buy117.rules549 .labelRow {
    grid-template-columns:minmax(0,1fr);
  }
}
`;
