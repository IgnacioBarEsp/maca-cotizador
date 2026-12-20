export const prefsStyle117: string = `
.prefs548{
  overflow-x:hidden;
  overflow-y:auto;
  background:var(--paper);
  color:var(--ink);
}
.prefs548 > .wrap{
  width:100%;
  max-width:760px;
  margin:0 auto;
  padding:20px;
  display:flex;
  flex-direction:column;
  gap:18px;
  min-width:0;
  flex:1 0 auto;
  overflow-wrap:anywhere;
}
.prefs548 .head{
  display:flex;
  flex-direction:column;
  align-items:flex-start;
  gap:0;
  padding-bottom:0;
  border-bottom:0;
  min-width:0;
}
.prefs548 .link.back{
  appearance:none;
  display:inline-flex;
  align-items:center;
  gap:6px;
  margin-bottom:10px;
  min-height:48px;
  padding:0;
  border:0;
  background:none;
  color:#204766;
  font:600 .94rem/1.2 var(--ag-sans);
  text-decoration:underline;
  text-underline-offset:5px;
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
}
.prefs548 .link.back svg{
  width:18px;
  height:18px;
  flex:0 0 18px;
}
.prefs548 .head h1{
  order:initial;
  flex:initial;
  margin:0;
  max-width:100%;
  color:var(--ink);
  font-family:var(--ag-serif);
  font-weight:400;
  font-size:clamp(1.9rem,4vw,2.72rem);
  line-height:1.05;
  letter-spacing:.01em;
  text-align:left;
  overflow-wrap:anywhere;
}
.prefs548 h2{
  margin:0;
  color:var(--ink);
  font-family:var(--ag-serif);
  font-weight:400;
  font-size:1.55rem;
  line-height:1.15;
  overflow-wrap:anywhere;
}
.prefs548 section,
.prefs548 .panel{
  width:100%;
  margin:0;
  padding:0;
  border:0;
  border-radius:0;
  background:none;
}
.prefs548 section + section,
.prefs548 .panel + .panel{
  border-top:1px solid #dcd6c9;
  padding-top:22px;
}
.prefs548 small{
  display:block;
  margin:0;
  color:#516173;
  font-size:.875rem;
  line-height:1.45;
  font-weight:400;
}
.prefs548 label.field{
  display:flex;
  flex-direction:column;
  gap:6px;
  min-width:0;
  color:var(--ink);
  font:600 .9rem/1.3 var(--ag-sans);
}
.prefs548 label.field > span{
  display:block;
  overflow-wrap:anywhere;
}
.prefs548 select{
  display:block;
  width:100%;
  max-width:100%;
  min-width:0;
  min-height:50px;
  padding:10px 12px;
  border:1px solid #75828d;
  border-radius:4px;
  background:rgba(255,254,250,.61);
  color:var(--ink);
  font:400 16px/1.35 var(--ag-sans);
  accent-color:var(--blue);
}
.prefs548 select.prefs548-presentationView{
  font-size:1rem;
}
.prefs548 label.toggle{
  display:flex;
  justify-content:space-between;
  align-items:center;
  gap:12px;
  min-height:48px;
  min-width:0;
  color:var(--ink);
  font:600 .9rem/1.35 var(--ag-sans);
  cursor:pointer;
  overflow-wrap:anywhere;
}
.prefs548 label.toggle .toggleCopy{
  display:flex;
  flex-direction:column;
  gap:2px;
  flex:1 1 auto;
  min-width:0;
  overflow-wrap:anywhere;
}
.prefs548 label.toggle .toggleCopy > span{
  display:block;
  font-weight:600;
}
.prefs548 label.toggle input[type="checkbox"]{
  appearance:none;
  -webkit-appearance:none;
  position:relative;
  flex:0 0 54px;
  width:54px;
  height:32px;
  min-width:54px;
  min-height:32px;
  margin:0;
  padding:0;
  border:0;
  border-radius:20px;
  background:#687484;
  cursor:pointer;
  transition:background .15s ease;
}
.prefs548 label.toggle input[type="checkbox"]::after{
  content:'';
  position:absolute;
  top:4px;
  left:4px;
  width:24px;
  height:24px;
  border-radius:50%;
  background:#fff;
  transition:transform .15s ease;
}
.prefs548 label.toggle input[type="checkbox"]:checked{
  background:var(--blue);
}
.prefs548 label.toggle input[type="checkbox"]:checked::after{
  transform:translateX(22px);
}
.prefs548 .btn.tint{
  appearance:none;
  display:flex;
  align-items:center;
  justify-content:center;
  gap:8px;
  width:100%;
  min-height:56px;
  max-width:100%;
  margin:0;
  padding:8px 0;
  border:0;
  border-radius:0;
  background:none;
  color:#204766;
  font:600 .94rem/1.25 var(--ag-sans);
  text-align:center;
  text-decoration:underline;
  text-underline-offset:5px;
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
}
.prefs548 .btn.tint svg{
  width:18px;
  height:18px;
  flex:0 0 18px;
}
.prefs548 .btn.tint:hover{
  text-decoration-thickness:2px;
}
.prefs548 details{
  min-width:0;
}
.prefs548 summary{
  display:flex;
  align-items:center;
  min-height:48px;
  color:var(--ink);
  font:600 .9rem/1.35 var(--ag-sans);
  cursor:pointer;
  overflow-wrap:anywhere;
}
.prefs548 details small{
  padding-bottom:6px;
}
.prefs548 label.check{
  display:inline-flex;
  align-items:center;
  align-self:flex-start;
  gap:10px;
  min-height:48px;
  max-width:100%;
  margin:0;
  color:var(--ink);
  font:600 .9rem/1.35 var(--ag-sans);
  cursor:pointer;
  overflow-wrap:anywhere;
}
.prefs548 label.check input[type="checkbox"]{
  width:22px;
  height:22px;
  min-width:22px;
  min-height:22px;
  margin:0;
  padding:0;
  accent-color:var(--blue);
  cursor:pointer;
}
.prefs548 .link.guide{
  appearance:none;
  display:inline-flex;
  align-items:center;
  align-self:flex-start;
  gap:6px;
  min-height:48px;
  max-width:100%;
  padding:0;
  border:0;
  background:none;
  color:#204766;
  font:600 .94rem/1.25 var(--ag-sans);
  text-align:left;
  text-decoration:underline;
  text-underline-offset:5px;
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
}
.prefs548 .link.guide svg{
  width:18px;
  height:18px;
  flex:0 0 18px;
}
.prefs548[data-reduce-motion="true"] *,
.prefs548[data-reduce-motion="true"] *::before,
.prefs548[data-reduce-motion="true"] *::after{
  transition:none !important;
  animation:none !important;
}
.prefs548[data-theme="night"]{
  --paper:#16232d;
  --ink:#f2e6d2;
  --muted:#c1cfce;
  --field:#1d2630;
  --line:#556976;
  background:#16232d;
  color:#f2e6d2;
}
.prefs548[data-theme="night"] .link.back,
.prefs548[data-theme="night"] .btn.tint,
.prefs548[data-theme="night"] .link.guide{
  color:#f2e6d2;
}
.prefs548[data-theme="night"] small{
  color:#c1cfce;
}
.prefs548[data-theme="night"] select{
  border-color:#6f7e8c;
  background:#1d2630;
  color:#f2e6d2;
}
.prefs548[data-theme="night"] section + section,
.prefs548[data-theme="night"] .panel + .panel{
  border-top-color:#556976;
}
.prefs548[data-theme="night"] label.toggle input[type="checkbox"]{
  background:#6f7e8c;
}
.prefs548[data-theme="night"] label.toggle input[type="checkbox"]:checked{
  background:#9db8d0;
}
.prefs548 .btn.light{
  appearance:none;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  min-height:48px;
  max-width:100%;
  margin:0;
  padding:10px 18px;
  border:1px solid #7a8695;
  border-radius:999px;
  background:var(--field);
  color:var(--blue);
  font:600 .94rem/1.25 var(--ag-sans);
  text-align:center;
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
}
.prefs548 .btn:disabled{
  opacity:.55;
  cursor:not-allowed;
}
.prefs548-lockNow{
  align-self:flex-start;
}
.prefs548-confirm{
  display:flex;
  flex-direction:column;
  gap:10px;
  padding:12px;
  border:1px solid #dcd6c9;
  border-radius:12px;
  background:rgba(255,254,250,.61);
}
.prefs548-confirmActions{
  display:flex;
  flex-wrap:wrap;
  gap:10px;
}
.pin548{
  font-family:var(--ag-sans);
  color:var(--ink);
}
.pin548-backdrop{
  position:fixed;
  inset:0;
  z-index:60;
  display:flex;
  align-items:center;
  justify-content:center;
  padding:20px;
  overflow:auto;
  background:rgba(21,46,82,.38);
}
.pin548-createDialog,
.pin548-forgotDialog,
.pin548-lock{
  box-sizing:border-box;
  border:0;
  color:var(--ink,#152e52);
  font-family:var(--ag-sans);
}
.pin548-createDialog{
  position:fixed;
  inset:0;
  z-index:60;
  width:100%;
  max-width:none;
  height:100%;
  max-height:none;
  margin:0;
  padding:20px;
  overflow:auto;
  background:transparent;
}
.pin548-createDialog[open]{
  display:flex;
  align-items:center;
  justify-content:center;
}
.pin548-forgotDialog{
  width:min(420px,calc(100vw - 32px));
  max-width:calc(100vw - 32px);
  max-height:calc(100dvh - 32px);
  margin:auto;
  padding:24px 20px 20px;
  overflow:auto;
  border:1px solid #dcd6c9;
  border-radius:18px;
  background:var(--paper,#fbfaf6);
  box-shadow:0 18px 50px rgba(21,46,82,.18);
}
.pin548-forgotDialog[open]{
  display:flex;
  flex-direction:column;
  gap:14px;
}
.pin548-forgotDialog::backdrop{
  background:rgba(21,46,82,.48);
}
.pin548-createDialog::backdrop{
  background:rgba(21,46,82,.38);
}
.pin548-lock::backdrop{
  background:#0d141bb8;
}
.pin548-panel{
  position:relative;
  display:flex;
  flex-direction:column;
  gap:14px;
  width:100%;
  max-width:420px;
  max-height:100%;
  overflow:auto;
  padding:24px 20px 20px;
  border:1px solid #dcd6c9;
  border-radius:18px;
  background:var(--paper,#fbfaf6);
  color:var(--ink,#152e52);
  box-shadow:0 18px 50px rgba(21,46,82,.18);
}
.pin548-close{
  appearance:none;
  position:absolute;
  top:4px;
  right:4px;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  min-width:48px;
  min-height:48px;
  padding:0;
  border:0;
  border-radius:50%;
  background:none;
  color:#204766;
  font-size:1.7rem;
  line-height:1;
  cursor:pointer;
}
.pin548-title{
  margin:0;
  padding-right:44px;
  color:var(--ink,#152e52);
  font-family:var(--ag-serif,Caslon,Georgia,serif);
  font-weight:400;
  font-size:1.7rem;
  line-height:1.1;
  overflow-wrap:anywhere;
}
.pin548-copy{
  margin:0;
  color:#516173;
  font-size:.92rem;
  line-height:1.45;
}
.pin548-field{
  display:flex;
  flex-direction:column;
  gap:6px;
  min-width:0;
  color:var(--ink,#152e52);
  font:600 .9rem/1.3 var(--ag-sans);
}
.pin548-field input{
  display:block;
  width:100%;
  min-height:52px;
  padding:10px 12px;
  border:1px solid #75828d;
  border-radius:6px;
  background:rgba(255,254,250,.61);
  color:var(--ink,#152e52);
  font:400 16px/1.35 var(--ag-sans);
  letter-spacing:.25em;
}
.pin548-alert{
  display:block;
  margin:0;
  color:#9b2c1f;
  font-size:.875rem;
  line-height:1.4;
  font-weight:600;
}
.pin548-alert:empty{
  display:none;
}
.pin548-actions{
  display:flex;
  flex-direction:column;
  gap:10px;
  margin-top:2px;
}
.pin548-actions .btn{
  appearance:none;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  width:100%;
  min-height:48px;
  padding:10px 18px;
  border:1px solid var(--blue,#183e76);
  border-radius:999px;
  background:var(--blue,#183e76);
  color:#fff;
  font:600 .94rem/1.25 var(--ag-sans);
  text-align:center;
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
}
.pin548-actions .btn.light{
  border-color:#7a8695;
  background:var(--field,#fffefb);
  color:var(--blue,#183e76);
}
.pin548-lock{
  position:fixed;
  inset:0;
  z-index:80;
  display:none;
  align-items:center;
  justify-content:center;
  width:100%;
  max-width:none;
  height:100%;
  max-height:none;
  margin:0;
  min-height:100%;
  padding:24px 16px;
  overflow:auto;
  background:
    radial-gradient(ellipse 68% 100% at 92% 0%,#f8dfc681,transparent 90%),
    radial-gradient(ellipse 92% 96% at 0% 0%,#d9e8f3e0,transparent 90%),
    linear-gradient(105deg,#fffcf6,#f9f5ed);
  color:var(--ink,#152e52);
}
.pin548-lock[open]{
  display:flex;
}
.pin548-lockBody{
  display:flex;
  flex-direction:column;
  align-items:center;
  width:100%;
  max-width:360px;
  gap:6px;
  text-align:center;
}
.pin548-lockTitle{
  margin:0;
  color:#183551;
  font-family:var(--ag-serif,Caslon,Georgia,serif);
  font-weight:400;
  font-size:2.4rem;
  line-height:1.05;
  letter-spacing:.01em;
}
.pin548-lead{
  margin:8px 0 0;
  color:#183551;
  font:600 1rem/1.35 var(--ag-sans);
}
.pin548-name{
  margin:0;
  color:#516173;
  font-size:.9rem;
  line-height:1.4;
}
.pin548-dots{
  display:flex;
  align-items:center;
  justify-content:center;
  gap:14px;
  margin:16px 0 4px;
  min-height:20px;
}
.pin548-dot{
  display:block;
  width:14px;
  height:14px;
  border:1.5px solid #204766;
  border-radius:50%;
  background:transparent;
  transition:background .12s ease;
}
.pin548-dotOn{
  background:#183e76;
  border-color:#183e76;
}
.pin548-sr{
  position:absolute;
  width:1px;
  height:1px;
  margin:-1px;
  padding:0;
  overflow:hidden;
  clip:rect(0 0 0 0);
  clip-path:inset(50%);
  white-space:nowrap;
  border:0;
}
.pin548-lockAlert{
  min-height:1.4rem;
  max-width:280px;
}
.pin548-keypad{
  display:grid;
  grid-template-columns:repeat(3,72px);
  gap:10px;
  justify-content:center;
  margin-top:8px;
}
.pin548-key{
  appearance:none;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  width:72px;
  height:72px;
  min-width:48px;
  min-height:48px;
  padding:0;
  border:1px solid #7a8695;
  border-radius:50%;
  background:rgba(255,254,250,.82);
  color:#152e52;
  font:600 1.5rem/1 var(--ag-sans);
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
}
.pin548-keypad:focus{
  outline:none;
}
.pin548-keypad:focus-visible{
  outline:3px solid #155eef;
  outline-offset:4px;
  border-radius:12px;
}
.pin548-key:active{
  background:#e7edf3;
}
.pin548-keyGhost{
  border-color:transparent;
  background:transparent;
  font-size:1.35rem;
}
.pin548-keyGap{
  display:block;
  width:72px;
  height:72px;
}
.pin548-forgot{
  appearance:none;
  display:inline-flex;
  align-items:center;
  justify-content:center;
  min-height:48px;
  margin-top:6px;
  padding:0 10px;
  border:0;
  background:none;
  color:#204766;
  font:600 .86rem/1.25 var(--ag-sans);
  text-decoration:underline;
  text-underline-offset:4px;
  cursor:pointer;
  -webkit-tap-highlight-color:transparent;
}
.pin548 button:focus-visible,
.pin548 input:focus-visible,
.pin548-forgot:focus-visible{
  outline:3px solid #155eef;
  outline-offset:2px;
}
html.night .pin548 button:focus-visible,
html.night .pin548 input:focus-visible,
html.night .pin548-forgot:focus-visible,
html.night .pin548-keypad:focus-visible{
  outline-color:#c8dfee;
}
.prefs548[data-theme="night"] .btn.light{
  border-color:#6f7e8c;
  background:#1d2630;
  color:#f2e6d2;
}
.prefs548[data-theme="night"] .prefs548-confirm{
  border-color:#556976;
  background:#1d2630;
}
.prefs548[data-theme="night"] .pin548-close,
.prefs548[data-theme="night"] .pin548-forgot{
  color:#f2e6d2;
}
.prefs548[data-theme="night"] .pin548-panel{
  border-color:#556976;
  background:#16232d;
}
.prefs548[data-theme="night"] .pin548-copy{
  color:#c1cfce;
}
.prefs548[data-theme="night"] .pin548-field input{
  border-color:#6f7e8c;
  background:#1d2630;
  color:#f2e6d2;
}
.prefs548[data-theme="night"] .pin548-actions .btn.light{
  border-color:#6f7e8c;
  background:#1d2630;
  color:#f2e6d2;
}
@media (max-width:420px){
  .prefs548 > .wrap{
    padding:16px;
  }
  .prefs548 label.field.prefs548-presentationField{
    width:calc(100% - 8px);
    max-width:calc(100% - 8px);
    margin-left:4px;
    margin-right:4px;
    box-sizing:border-box;
  }
  .pin548-panel{
    padding:20px 16px 16px;
  }
}
@media (max-width:360px){
  .pin548-keypad{
    grid-template-columns:repeat(3,64px);
    gap:8px;
  }
  .pin548-key,
  .pin548-keyGap{
    width:64px;
    height:64px;
  }
}
`;
