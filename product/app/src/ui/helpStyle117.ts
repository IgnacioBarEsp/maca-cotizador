export const helpStyle117: string = `
.help562 {
  --help-soft:#fff1e8;
  --help-danger:#7a2f17;
  --help-danger-line:#d59a80;
}
.help562[data-large="true"] {
  font-size:1.125rem;
}
.help562 .panel {
  min-width:0;
  padding:18px;
  border:1px solid var(--line);
  border-radius:18px;
  background:var(--field);
  overflow-wrap:anywhere;
}
.help562 .panel > h2 {
  color:var(--ink);
}
.help562 .helpRoutes {
  display:grid;
  grid-template-columns:repeat(3,minmax(0,1fr));
  gap:10px;
  min-width:0;
}
.help562 .btn.helpRoute {
  width:100%;
  height:auto;
  min-height:56px;
  padding:12px 16px;
  border-radius:14px;
  flex-direction:column;
  align-items:flex-start;
  justify-content:center;
  gap:2px;
  text-align:left;
  line-height:1.25;
  white-space:normal;
}
.help562 .btn.helpRoute > span {
  font-weight:600;
  overflow-wrap:anywhere;
}
.help562 .btn.helpRoute > small {
  color:var(--muted);
  font-size:.86rem;
  font-weight:400;
  line-height:1.35;
  overflow-wrap:anywhere;
}
.help562 .btn.helpRoute:disabled {
  opacity:.55;
}
.help562 .helpTopics {
  gap:0;
}
.help562 .helpTopic {
  min-width:0;
  border-top:1px solid var(--line);
}
.help562 .helpTopic:first-child {
  border-top:0;
}
.help562 .helpTopic > summary,
.help562 .helpGuest > summary {
  display:flex;
  align-items:center;
  gap:10px;
  min-height:56px;
  padding:12px 2px;
  list-style:none;
  cursor:pointer;
  color:var(--ink);
  font-family:var(--ag-serif);
  font-weight:400;
  font-size:clamp(1.15rem,3vw,1.35rem);
  line-height:1.25;
  overflow-wrap:anywhere;
}
.help562 .helpTopic > summary > span,
.help562 .helpGuest > summary > span {
  flex:1 1 auto;
  min-width:0;
  overflow-wrap:anywhere;
}
.help562 .helpTopic > summary::-webkit-details-marker,
.help562 .helpGuest > summary::-webkit-details-marker {
  display:none;
}
.help562 .helpTopic > summary::marker,
.help562 .helpGuest > summary::marker {
  content:'';
}
.help562 .helpTopic > summary::after,
.help562 .helpGuest > summary::after {
  content:'+';
  flex:0 0 auto;
  margin-left:auto;
  color:var(--blue);
  font-family:var(--ag-sans);
  font-size:1.35rem;
  font-weight:500;
  line-height:1;
}
.help562 .helpTopic[open] > summary::after,
.help562 .helpGuest[open] > summary::after {
  content:'−';
}
.help562 .helpTopic > p {
  max-width:74ch;
  margin:0;
  padding:0 2px 12px;
  color:var(--ink);
  line-height:1.6;
  overflow-wrap:anywhere;
}
.help562 .helpTopic > p:last-child {
  padding-bottom:18px;
}
.help562 .helpStorage {
  gap:10px;
  padding-top:14px;
  border-top:1px solid var(--line);
}
.help562 .helpStorage h2 {
  color:var(--ink);
}
.help562 .helpStorage p {
  margin:0;
  line-height:1.55;
  overflow-wrap:anywhere;
}
.help562 .btn.helpCheck {
  align-self:flex-start;
  min-height:48px;
}
.help562 .helpGuest {
  padding:0 16px;
  background:var(--paper);
}
.help562 .helpGuest[open] {
  padding-bottom:16px;
}
.help562 .helpGuestBody {
  gap:12px;
  padding-top:2px;
}
.help562 .helpGuestBody > .panel {
  padding:14px;
}
.help562 .helpMeta {
  color:var(--muted);
  font-size:.9rem;
  line-height:1.45;
}
.help562 .helpMeta span {
  font-weight:600;
}
.help562 .helpConfirm {
  display:flex;
  flex-direction:column;
  gap:12px;
  min-width:0;
  padding:14px;
  border:1px solid var(--help-danger-line);
  border-radius:14px;
  background:var(--help-soft);
  color:var(--help-danger);
  overflow-wrap:anywhere;
}
.help562 .helpConfirm h2 {
  color:var(--help-danger);
  font-size:1.25rem;
}
.help562 .helpConfirm p {
  margin:0;
  line-height:1.5;
}
.help562 .helpConfirmActions {
  display:flex;
  flex-wrap:wrap;
  justify-content:flex-end;
  gap:10px;
  min-width:0;
}
.help562 .helpConfirmActions .btn {
  flex:1 1 190px;
  min-width:0;
}
.help562 .btn.helpDanger {
  min-height:48px;
  border-color:var(--help-danger-line);
  background:var(--field);
  color:var(--help-danger);
}
.help562 .btn.helpDangerSolid {
  min-height:56px;
  border-color:var(--help-danger);
  background:var(--help-danger);
  color:#fff;
}
.help562 .btn.helpDangerSolid:disabled {
  opacity:.66;
}
.help562 .helpStatus {
  color:var(--green);
  font-weight:600;
}
.help562 .helpError {
  padding:9px 12px;
  border:1px solid var(--help-danger-line);
  border-radius:6px;
  background:var(--help-soft);
  color:var(--help-danger);
  font-weight:600;
}
.help562 .helpActions {
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  gap:12px;
  min-width:0;
  padding-top:4px;
}
.help562 .btn.helpPrimary {
  align-self:flex-end;
  min-height:56px;
  padding:12px 24px;
  font-weight:600;
}
.help562 .link.helpPreferences {
  min-height:48px;
  align-self:flex-start;
}
.help562 .link.back {
  min-width: 48px;
  min-height: 48px;
}
.help562 .helpVersion {
  color:var(--muted);
  font-size:.9rem;
  line-height:1.45;
}
.help562[data-large="true"] h1 {
  font-size:clamp(2.1rem,5vw,3rem);
}
.help562[data-large="true"] h2 {
  font-size:clamp(1.6rem,4vw,2rem);
}
.help562[data-large="true"] .helpTopic > summary,
.help562[data-large="true"] .helpGuest > summary {
  font-size:1.45rem;
}
.help562[data-large="true"] .helpMeta,
.help562[data-large="true"] .helpVersion {
  font-size:1rem;
}
.buy117.helpReplay117 {
  position:fixed;
  inset:0;
  z-index:120;
  display:flex;
  align-items:flex-end;
  justify-content:center;
  padding:18px;
  overflow:auto;
  background:rgba(24,53,81,.16);
}
.buy117 .helpReplayCard {
  width:min(560px,100%);
  min-width:0;
  padding:18px;
  border:1px solid var(--line);
  border-radius:18px;
  background:var(--field);
  box-shadow:0 18px 44px rgba(24,53,81,.22);
  color:var(--ink);
  overflow-wrap:anywhere;
  outline:none;
}
.buy117 .helpReplayCard:focus-visible {
  outline:2px solid var(--blue);
  outline-offset:2px;
}
.buy117 .helpReplayMeta {
  display:block;
  margin:0 0 6px;
  color:var(--muted);
  font-size:.9rem;
  line-height:1.45;
}
.buy117 .helpReplayCard h2 {
  margin:0 0 8px;
  color:var(--ink);
}
.buy117 .helpReplayCard p {
  margin:0;
  line-height:1.55;
}
.buy117 .helpReplayActions {
  display:flex;
  flex-wrap:wrap;
  justify-content:flex-end;
  gap:10px;
  margin-top:16px;
}
.buy117 .helpReplayActions .btn {
  min-height:48px;
  flex:1 1 130px;
}
@media (max-width:720px) {
  .help562 .helpRoutes {
    grid-template-columns:minmax(0,1fr);
  }
}
@media (max-width:420px) {
  .help562 .panel {
    padding:14px;
  }
  .help562 .helpGuest {
    padding:0 12px;
  }
  .help562 .helpConfirmActions .btn {
    flex-basis:100%;
  }
  .help562 .btn.helpPrimary {
    width:100%;
  }
}
`;
