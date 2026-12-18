export const agendaStyle117 = `
.answer117.book117.orders117 {
  --ink: #183551;
  --button: #204766;
  --paper: #fffbf2;
  --sans: "Jakarta400", "Jakarta", "Plus Jakarta Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  --serif: "Caslon400", "Caslon", "Libre Caslon Text", Georgia, "Times New Roman", serif;
  --sans-weight: 400;
  --serif-weight: 400;
  --ag-ink: var(--ink);
  --ag-paper: var(--paper);
  --ag-button: var(--button);
  --ag-gold: #9a6314;
  --ag-rule: #c5bbaa;
  --ag-faded: #536273;
  --ag-green: #1c5e43;
  --ag-red: #9b2c2c;
  --ag-focus: #905818;
  --red: var(--ag-red);
  --ag-sans: var(--sans);
  --ag-serif: var(--serif);
  position: relative;
  isolation: isolate;
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  color: var(--ag-ink);
  background: var(--paper);
  font-family: var(--sans);
  font-weight: var(--sans-weight);
  font-size: 1rem;
  line-height: 1.5;
  letter-spacing: 0;
  text-align: left;
  overflow-wrap: anywhere;
  overflow-x: hidden;
  overflow-x: clip;
  -webkit-text-size-adjust: 100%;
  accent-color: var(--button);
  color-scheme: light;
  .agBoard{position:relative}
.agBoard button{font-size:.94rem;font-weight:500;border-radius:0;min-height:48px;min-width:48px;scroll-margin:90px 0;letter-spacing:0}
.agBoard button:focus-visible,.agBoard input:focus-visible{outline:3px solid #905818;outline-offset:1px}
.agAlmanac{position:absolute;right:0;top:0;width:min(40%,175px);pointer-events:none}
.agBloom{width:100%;height:auto;transform:translate(9%,-15%)}
#agCalendar{display:none}
.agHead{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
.agHead h1{letter-spacing:0;font-size:2.25rem;line-height:1.12}
.agHead .agPlatform{display:none}
.agByDate{display:flex;align-items:center;gap:0 14px;flex-wrap:wrap}
.agDate{justify-content:flex-start;text-align:left;gap:6px;color:#3e5368}
.agDate svg{width:17px}
.agControls,.agTabs,.agSummary{display:flex;align-items:center;flex-wrap:wrap;gap:0 12px;justify-content:space-between}
.agControls{border-bottom:1px solid #c5bbaa;gap:0 6px}
.agTabs{flex:1;gap:0 6px}
.agTabs .agTab{position:relative;color:#46586a}
.agTabs .agTab[aria-pressed=true]{color:var(--ag-ink);font-weight:bold}
.agTab[aria-pressed=true]:after{content:'';position:absolute;bottom:-1px;left:0;right:0;height:3px;background:var(--ag-gold)}
#agField{display:none}
#agField.agOpen{display:flex;align-items:center;gap:10px;flex-basis:100%;border-top:1px solid var(--ag-rule)}
#agField input{flex:1;background:transparent;border:0;border-radius:0;padding:8px 0;font-size:1rem;min-height:48px}
#agField input::placeholder{color:var(--ag-faded)}
#agField>svg{width:19px;color:var(--ag-faded)}
.agSummary{padding:3px 0 0}
.agSummary [role=status]{font-size:.98rem;font-weight:700}
.agBoard .link,.agPlatform{color:#274e70;font-weight:600}
.agBoard .link svg,.agPlatform svg{width:18px;height:18px}
.agBoard .agPlatform{gap:7px;font-size:.93rem;color:#214971;font-weight:600;margin:6px 0}
.agBoard .agOrder{
 display:grid;grid-template-columns:4.25rem minmax(0,1fr) max-content;
 grid-template-areas:"last last last" "photo time state" "photo who who" "photo addr addr" "photo ref price";
 gap:3px 0;align-items:center;text-align:left;line-height:1.35;width:100%;padding:15px 0 16px;border-bottom:1px solid var(--ag-rule);font-weight:400;
 font-size:.91rem
}
.agOrder>svg{display:none}
.agOrder .agPhoto{grid-area:photo;width:100%;aspect-ratio:4/5;border-radius:60px 60px 5px 5px;box-shadow:0 1px 2px #293e4b18,0 5px 9px -5px #4f37275e}
.agOrder>:is(.agWhen,.agWho,.agAddr,.agFolio){margin-left:13px}
.agLast{grid-area:last;font-weight:600;color:var(--ag-green);font-size:.84rem;margin-bottom:5px}
.agWhen{grid-area:time;font:400 1.13rem/1.33 Serif,Georgia,serif;font-variant-numeric:tabular-nums}
.agState{grid-area:state;display:flex;align-items:center;gap:5px;font-size:.82rem;font-weight:500;justify-self:end;color:var(--ag-faded)}
.agState svg{width:15px;height:15px}
.agStep1,.agStep3{color:#235480}
.agStep2,.agStep4,.agPaid{color:var(--ag-green)}
.agStep5{color:var(--red)}
.agWho{grid-area:who;font-size:.95rem;line-height:1.4}
.agWho strong{font-weight:700}
.agWho span:before{content:" · "}
.agAddr{grid-area:addr;color:#3f5367;font-size:.88rem}
.agFolio{grid-area:ref;font-size:.813rem;color:var(--ag-faded)}
.agPay{grid-area:price;justify-self:end;font-size:.86rem;font-weight:500}
.agPay b{font-variant-numeric:tabular-nums;color:#162c41}
.agGroup{font:400 1.19rem/1.3 Serif,Georgia,serif;padding:16px 0 10px;border-bottom:1px solid #bcaf9f}
.agClosed{margin:24px 0 0;font-size:1.5rem;letter-spacing:0}
.agBoard .empty{padding:32px 0;color:var(--ag-faded)}
.agBoard .empty .link+.link{margin-left:18px}
.agBoard .recent{border-radius:4px;background:#f3ead6}
.agContent{container-type:inline-size}
@container (min-width:32rem){
 .agBoard .agOrder{grid-template-columns:5.2rem minmax(8rem,1fr) max-content 26px;
 grid-template-areas:"last last last last" "photo who state chev" "photo time price chev" "photo addr addr chev" "photo ref ref chev";padding:19px 0}
 .agWho{font-size:1.1rem}
 .agOrder>svg{display:block;grid-area:chev;justify-self:end;width:18px;color:#596d79}
 .agWhen{font-size:1.22rem}
 .agState,.agFolio,.agAddr,.agPay{font-size:.94rem}
 .agTabs{flex:0 1 auto;gap:1.4rem}
}
@container (min-width:39rem){
 .agBoard .agOrder{grid-template-columns:5.4rem minmax(0,1fr) auto auto 32px;
 grid-template-areas:"last last last last last" "photo who time price chev" "photo addr state price chev" "photo ref state price chev";
 padding:21px 0;row-gap:4px}
 .agOrder>:is(.agWho,.agAddr,.agFolio){margin-left:20px;margin-right:10px}
 .agWhen,.agState{justify-self:start;align-self:end;margin:0}
 .agWhen{font-size:1.3rem;min-width:8rem}
 .agOrder .agWhen{margin-left:0}
 .agOrder .agState{align-self:start;margin-top:5px;font-size:.91rem}
 .agState svg{width:17px;height:17px}
 .agWho{display:flex;flex-direction:column;font-size:1rem;line-height:1.42}
 .agWho strong{font:400 1.44rem/1.3 Serif}
 .agWho span{font-size:.99rem;color:#38516a}
 .agWho span:before{content:none}
 .agFolio{font-size:.84rem}
 .agPay{font-size:1rem;min-width:6.55rem;text-align:right;margin-left:9px}
 .agPay b{display:block;font:400 1.42rem/1.36 Serif}
 .agOrder>svg{width:20px}
}
@container (max-width:19.6rem){
 .agBoard .agOrder{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"last last" "time photo" "state photo" "who who" "addr addr" "ref ref" "price price";gap:6px}
 .agOrder .agPhoto{width:3rem}
 .agOrder>:is(.agWhen,.agWho,.agAddr,.agFolio){margin:0}
 .agState,.agPay{justify-self:start}
 .agTabs{display:grid;grid-template-columns:1fr 1fr;flex:1 1 100%}
 .agControls{align-items:flex-start}
 .agHead h1{font-size:1.7rem}
}
@media(min-width:580px) and (max-width:1059px){
 .agBloom{width:170px;margin-left:auto}
 .agTabs{flex:0 1 auto;gap:1.2rem}
}
@media(min-width:1060px){
 body:not(.zoomed) #main.narrow:has(.agBoard){width:min(1180px,91%);padding-top:clamp(36px,5.6vh,65px)}
 body:not(.zoomed) .agBoard{display:grid;grid-template-columns:336px minmax(0,1fr);column-gap:clamp(50px,6.7vw,102px);align-items:start}
 body:not(.zoomed) .agAlmanac{position:static;pointer-events:auto;width:100%;padding:0}
 body:not(.zoomed) .agBloom{width:86%;margin:-8px auto 14px;transform:none}
 body:not(.zoomed) #agCalendar{display:block}
 body:not(.zoomed) .agHead h1{font-size:3.2rem}
 body:not(.zoomed) .agHead .agPlatform{display:inline-flex;border-bottom:1px solid #8f9ba5}
 body:not(.zoomed) #results .agPlatform{display:none}
 body:not(.zoomed) .agDate{font-size:1.1rem}
 body:not(.zoomed) .agControls{margin-top:10px;gap:16px}
 body:not(.zoomed) .agTabs{flex:0 0 auto;gap:1.4rem}
 body:not(.zoomed) .agTabs button{font-size:1rem}
 body:not(.zoomed) #agField{display:flex;align-items:center;gap:8px;flex:1;max-width:210px;border-top:0}
 body:not(.zoomed) .agLens{display:none}
 body:not(.zoomed) .agSummary{padding:12px 0 0}
 body:not(.zoomed) .agSummary [role=status]{font-size:1.04rem}
 .agMonth{display:flex;align-items:center;justify-content:space-between;margin:0 0 12px}
 .agMonth h2{font-size:1.45rem;letter-spacing:0}
 .agMonth svg{width:19px}
 .agPrev svg{transform:rotate(180deg)}
 .agDates{display:grid;grid-template-columns:repeat(7,1fr);text-align:center}
 .agDates>span{font-size:.85rem;padding:6px 0 12px;color:var(--ag-faded)}
 .agDay{position:relative}
 .agDay span{display:grid;place-items:center;width:39px;height:39px;border-radius:50%;font-size:1rem;font-weight:400}
 .agDay.isToday span{box-shadow:inset 0 0 0 1px #906a36}
 .agDay[aria-pressed=true] span{background:var(--ag-ink);color:#fffdf8;box-shadow:none}
 .agDay.hasOrders:after,.agKey i{content:'';width:5px;height:5px;border-radius:100%;background:var(--ag-gold)}
 .agDay.hasOrders:after{position:absolute;bottom:9px;left:calc(50% - 2.5px)}
 .agDay.hasOrders[aria-pressed=true]:after{background:#f8cb72}
 .agKey{display:flex;align-items:center;gap:9px;font-size:.825rem;color:var(--ag-faded);justify-content:center;margin-top:16px}
}
@media(hover:hover){
 .agBoard .agOrder:hover{background:#f1eadd}
 .agBoard .agOrder:hover .agWho strong{color:#704613}
 .agBoard :is(.agDate,.agPlatform,.agTab,.agMonth button,.agLens):hover{color:#82591e}
 .agDay:not([aria-pressed=true]):hover span{background:#eee6d4}
}
body.big .agBloom,.amplio .agBloom{display:none}

}
.answer117.book117.orders117 *,
.answer117.book117.orders117 *::before,
.answer117.book117.orders117 *::after {
  box-sizing: border-box;
}
.answer117.book117.orders117 :where(h1, h2, h3, h4, h5, h6) {
  font-family: var(--sans);
  font-weight: var(--sans-weight);
  line-height: 1.2;
}
.answer117.book117.orders117 :where(h1, h2, h3, h4, h5, h6, p, figure, blockquote, dl, dd) {
  margin: 0;
}
.answer117.book117.orders117 :where(button, input, select, textarea) {
  font: inherit;
  color: inherit;
}
.answer117.book117.orders117 :where(button) {
  cursor: pointer;
  touch-action: manipulation;
}
.answer117.book117.orders117 > .wrap {
  box-sizing: border-box;
  display: block;
  position: relative;
  width: min(1180px, 91%);
  max-width: 100%;
  min-width: 0;
  margin-inline: auto;
  padding: clamp(20px, 4vw, 40px) 0 52px;
  color: var(--ink);
  background: transparent;
  font-family: var(--sans);
  font-weight: var(--sans-weight);
  line-height: 1.5;
  text-align: left;
}
.answer117.book117.orders117 .agBoard {
  min-width: 0;
  max-width: 100%;
  color: var(--ink);
  font-family: var(--sans);
  font-weight: var(--sans-weight);
  line-height: 1.5;
}
.answer117.book117.orders117 .agBoard > *,
.answer117.book117.orders117 .agBoard :is(.agHead, .agByDate, .agControls, .agSummary, .agTabs, .agContent, .agOrder, .agMonth, .agDates) {
  min-width: 0;
  max-width: 100%;
}
.answer117.book117.orders117 .agBoard a {
  color: #274e70;
  text-underline-offset: 3px;
}
.answer117.book117.orders117 .agBoard .link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 48px;
  color: #274e70;
  font-weight: 600;
}
.answer117.book117.orders117 .agBoard button {
  appearance: none;
  -webkit-appearance: none;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font-family: var(--sans);
  font-weight: 500;
  letter-spacing: 0;
  cursor: pointer;
  touch-action: manipulation;
}
.answer117.book117.orders117 .agBoard .agDate {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  gap: 6px;
  min-height: 48px;
  min-width: 48px;
  max-width: 100%;
  padding: 0 14px;
  border: 1px solid var(--ag-rule);
  border-radius: 999px;
  background: #fffdf8;
  color: var(--ag-ink);
  font-family: var(--sans);
  font-weight: 600;
  line-height: 1.2;
  text-align: left;
}
.answer117.book117.orders117 .agBoard .agDate svg {
  flex: 0 0 auto;
  color: var(--button);
}
.answer117.book117.orders117 .agBoard #agField {
  min-height: 48px;
  padding: 0 12px;
  border: 1px solid var(--ag-rule);
  border-radius: 999px;
  background: #fffdf8;
  color: var(--ag-ink);
}
.answer117.book117.orders117 .agBoard #agField.agOpen {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-basis: 100%;
  border: 1px solid var(--ag-rule);
}
.answer117.book117.orders117 .agBoard #agField input {
  flex: 1;
  width: 100%;
  min-width: 0;
  color: var(--ag-ink);
}
.answer117.book117.orders117 .agBoard #agField > svg {
  flex: 0 0 auto;
  color: var(--ag-faded);
}
.answer117.book117.orders117 .agBoard .agLens {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  min-width: 48px;
  min-height: 48px;
  padding: 0;
  border: 1px solid var(--ag-rule);
  border-radius: 999px;
  background: #fffdf8;
  color: var(--button);
}
.answer117.book117.orders117 .agBoard :is(.agWhen, .agGroup, .agClosed) {
  font-family: var(--serif);
  font-weight: var(--serif-weight);
}
.answer117.book117.orders117 .agBoard .agSummary [role="status"] {
  color: var(--ag-ink);
}
.answer117.book117.orders117 .agBloom {
  display: block;
}
.answer117.book117.orders117 select,
.answer117.book117.orders117 textarea,
.answer117.book117.orders117 input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]) {
  min-height: 48px;
  max-width: 100%;
  padding: 10px 12px;
  border: 1px solid #6f7f8f;
  border-radius: 10px;
  background: #fffdf8;
  color: var(--ink);
  font: 400 1rem/1.4 var(--sans);
  accent-color: var(--button);
}
.answer117.book117.orders117 select {
  cursor: pointer;
  appearance: auto;
}
.answer117.book117.orders117 select option {
  color: var(--ink);
  background: var(--paper);
}
.answer117.book117.orders117 textarea {
  min-height: 96px;
  resize: vertical;
}
.answer117.book117.orders117 input[type="checkbox"],
.answer117.book117.orders117 input[type="radio"] {
  width: 24px;
  height: 24px;
  min-height: 24px;
  accent-color: var(--button);
}
.answer117.book117.orders117 input::placeholder,
.answer117.book117.orders117 textarea::placeholder {
  color: var(--ag-faded);
  opacity: 1;
}
.answer117.book117.orders117 .agDialog {
  position: fixed;
  inset: 0;
  z-index: 1000;
  box-sizing: border-box;
  width: min(34rem, calc(100vw - 32px));
  max-width: calc(100vw - 32px);
  max-height: calc(100vh - 32px);
  max-height: calc(100dvh - 32px);
  margin: auto;
  padding: clamp(18px, 4vw, 28px);
  border: 1px solid var(--ag-rule);
  border-radius: 18px;
  background: var(--paper);
  color: var(--ink);
  box-shadow: 0 24px 70px rgba(24, 53, 81, 0.28);
  font-family: var(--sans);
  font-weight: 400;
  line-height: 1.5;
  text-align: left;
  overflow: auto;
  overscroll-behavior: contain;
}
.answer117.book117.orders117 .agDialog:not([open]) {
  display: none;
}
.answer117.book117.orders117 .agDialog[open] {
  display: block;
}
.answer117.book117.orders117 .agDialog::backdrop {
  background: rgba(24, 53, 81, 0.55);
}
.answer117.book117.orders117 .agDialog :where(h2, h3) {
  margin: 0 0 12px;
  font-family: var(--serif);
  font-weight: var(--serif-weight);
  line-height: 1.2;
  letter-spacing: 0;
}
.answer117.book117.orders117 .agDialog :where(p) {
  margin: 0 0 12px;
}
.answer117.book117.orders117 .agDialog :where(label) {
  display: block;
  margin-bottom: 6px;
  font-weight: 600;
}
.answer117.book117.orders117 .agDialog select,
.answer117.book117.orders117 .agDialog textarea,
.answer117.book117.orders117 .agDialog input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]) {
  width: 100%;
  min-height: 48px;
}
.answer117.book117.orders117 .agDialog input[type="checkbox"],
.answer117.book117.orders117 .agDialog input[type="radio"] {
  width: 24px;
  height: 24px;
  min-height: 24px;
}
.answer117.book117.orders117 .agDialog button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 48px;
  min-width: 48px;
  padding: 0 18px;
  border: 1px solid var(--button);
  border-radius: 999px;
  background: var(--button);
  color: var(--paper);
  font: 600 1rem/1 var(--sans);
  cursor: pointer;
  touch-action: manipulation;
}
.answer117.book117.orders117 .agDialog button:hover {
  border-color: var(--ink);
  background: var(--ink);
  color: var(--paper);
}
.answer117.book117.orders117 .agDialog button.agGhost,
.answer117.book117.orders117 .agDialog button[data-variant="ghost"],
.answer117.book117.orders117 .agDialog button[value="cancel"] {
  border-color: var(--button);
  background: transparent;
  color: var(--button);
}
.answer117.book117.orders117 .agDialog button.agGhost:hover,
.answer117.book117.orders117 .agDialog button[data-variant="ghost"]:hover,
.answer117.book117.orders117 .agDialog button[value="cancel"]:hover {
  border-color: var(--ink);
  background: #eef3f7;
  color: var(--ink);
}
.answer117.book117.orders117 .agDialog menu,
.answer117.book117.orders117 .agDialog .agDialogActions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-end;
  margin: 18px 0 0;
  padding: 0;
}
.answer117.book117.orders117 .agDialog a {
  color: #274e70;
  text-underline-offset: 3px;
}
.answer117.book117.orders117 details {
  border: 1px solid var(--ag-rule);
  border-radius: 12px;
  background: #fffdf8;
  color: var(--ink);
}
.answer117.book117.orders117 details + details {
  margin-top: 10px;
}
.answer117.book117.orders117 summary {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 48px;
  padding: 10px 14px;
  color: var(--ink);
  font-weight: 600;
  line-height: 1.35;
  cursor: pointer;
  list-style: none;
  touch-action: manipulation;
}
.answer117.book117.orders117 summary::-webkit-details-marker {
  display: none;
}
.answer117.book117.orders117 summary::after {
  content: "+";
  margin-left: auto;
  color: var(--button);
  font-size: 1.35rem;
  line-height: 1;
}
.answer117.book117.orders117 details[open] > summary::after {
  content: "-";
}
.answer117.book117.orders117 details > :not(summary) {
  padding: 0 14px 14px;
}
.answer117.book117.orders117 summary:hover {
  background: #f3ead6;
}
.answer117.book117.orders117 :is(a, button, select, input, textarea, summary, [tabindex]):focus-visible {
  outline: 3px solid var(--ag-focus);
  outline-offset: 2px;
}
.answer117.book117.orders117 :is(a, button, select, input, textarea, summary, [tabindex]):focus:not(:focus-visible) {
  outline: none;
}
@container (min-width: 39rem) {
  .answer117.book117.orders117 .agWho strong,
  .answer117.book117.orders117 .agPay b {
    font-family: var(--serif);
    font-weight: var(--serif-weight);
  }
}
@media (max-width: 1059px) {
  .answer117.book117.orders117 .agAlmanac {
    position: absolute;
    right: 0;
    top: 0;
    z-index: 0;
    width: 132px;
    max-width: min(132px, 36vw);
    padding: 0;
    pointer-events: none;
  }
  .answer117.book117.orders117 .agBloom {
    display: block;
    position: absolute;
    right: 0;
    top: 0;
    width: 132px;
    max-width: 100%;
    height: auto;
    margin: 0;
    transform: translate(9%, -15%);
  }
  .answer117.book117.orders117 .agHead {
    position: relative;
    z-index: 1;
    padding-right: min(132px, 36vw);
  }
  .answer117.book117.orders117 .agByDate {
    position: relative;
    z-index: 1;
    padding-right: min(132px, 36vw);
  }
  .answer117.book117.orders117 .agControls,
  .answer117.book117.orders117 .agSummary,
  .answer117.book117.orders117 .agContent {
    position: relative;
    z-index: 1;
  }
}
@media (max-width: 520px) {
  .answer117.book117.orders117 > .wrap {
    width: min(1180px, calc(100% - 28px));
    max-width: 100%;
    padding-top: 18px;
    padding-bottom: 40px;
  }
  .answer117.book117.orders117 .agHead h1 {
    font-size: clamp(1.7rem, 8.4vw, 2.25rem);
  }
  .answer117.book117.orders117 .agBoard .agDate {
    padding: 0 12px;
  }
  .answer117.book117.orders117 .agDialog {
    width: calc(100vw - 24px);
    max-width: calc(100vw - 24px);
    padding: 16px;
    border-radius: 14px;
  }
}
@media (min-width: 1060px) {
  body:not(.zoomed) .answer117.book117.orders117 > .wrap:has(.agBoard) {
    width: min(1180px, 91%);
    padding-top: clamp(36px, 5.6vh, 65px);
  }
  body:not(.zoomed) .answer117.book117.orders117 .agBoard {
    display: grid;
    grid-template-columns: 336px minmax(0, 1fr);
    column-gap: clamp(50px, 6.7vw, 102px);
    align-items: start;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agAlmanac {
    position: static;
    right: auto;
    top: auto;
    width: 100%;
    max-width: none;
    padding: 0;
    pointer-events: auto;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agBloom {
    display: block;
    position: static;
    width: 86%;
    max-width: 100%;
    height: auto;
    margin: -8px auto 14px;
    transform: none;
  }
  body:not(.zoomed) .answer117.book117.orders117 #agCalendar {
    display: block;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agHead {
    padding-right: 0;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agByDate {
    padding-right: 0;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agHead h1 {
    font-size: 3.2rem;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agHead .agPlatform {
    display: inline-flex;
    border-bottom: 1px solid #8f9ba5;
  }
  body:not(.zoomed) .answer117.book117.orders117 #results .agPlatform {
    display: none;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agDate {
    font-size: 1.1rem;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agControls {
    margin-top: 10px;
    gap: 16px;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agTabs {
    flex: 0 0 auto;
    gap: 1.4rem;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agTabs button {
    font-size: 1rem;
  }
  body:not(.zoomed) .answer117.book117.orders117 #agField {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1;
    max-width: 210px;
    border: 1px solid var(--ag-rule);
    border-radius: 999px;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agLens {
    display: none;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agSummary {
    padding: 12px 0 0;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agSummary [role="status"] {
    font-size: 1.04rem;
  }
}
:is(body.big, body.amplio, html.amplio, .amplio) .answer117.book117.orders117 .agBloom,
.answer117.book117.orders117.amplio .agBloom {
  display: none;
}
/* orders117 contrast, detail and desktop-scope fixes */
.answer117.book117.orders117 .btn:not(.agDialog .btn) {
  border-color: var(--button);
  background: var(--button);
  color: var(--paper);
  font-family: var(--sans);
  font-weight: 600;
}
.answer117.book117.orders117 .btn.light:not(.agDialog .btn) {
  border-color: var(--button);
  background: var(--paper);
  color: var(--button);
}
.answer117.book117.orders117 .btn:not(.agDialog .btn):hover {
  border-color: var(--ink);
  background: var(--ink);
  color: var(--paper);
}
.answer117.book117.orders117 .btn:not(.agDialog .btn):active {
  border-color: #10263c;
  background: #10263c;
  color: var(--paper);
}
.answer117.book117.orders117 .btn.light:not(.agDialog .btn):hover {
  border-color: var(--button);
  background: #e8eef4;
  color: var(--ink);
}
.answer117.book117.orders117 .btn.light:not(.agDialog .btn):active {
  border-color: var(--ink);
  background: #d9e4ee;
  color: var(--ink);
}
.answer117.book117.orders117 .btn:not(.agDialog .btn):focus-visible {
  outline: 3px solid var(--ag-focus);
  outline-offset: 2px;
  box-shadow: 0 0 0 2px var(--paper);
}
.answer117.book117.orders117 h1,
.answer117.book117.orders117 h2 {
  font-family: var(--serif);
  font-weight: var(--serif-weight);
}
.answer117.book117.orders117 .agDialog {
  box-sizing: border-box;
}
.answer117.book117.orders117 .agDialog[open] {
  display: block;
}
.answer117.book117.orders117 [data-testid='order-detail'] {
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
}
.answer117.book117.orders117 [data-testid='order-detail'] .agPhoto {
  display: block;
  width: min(100%, 320px);
  max-width: 100%;
  height: 220px;
  max-height: 240px;
  object-fit: cover;
  border-radius: 12px;
  overflow: hidden;
}
.answer117.book117.orders117 [data-testid='order-detail'] .agPhoto img {
  display: block;
  width: 100%;
  height: 100%;
  max-height: 240px;
  object-fit: cover;
  border-radius: inherit;
}
.answer117.book117.orders117 [data-testid='order-detail'] :is(button, [role='button'], summary) {
  min-height: 48px;
  min-width: 48px;
}
@media (max-width: 520px) {
  .answer117.book117.orders117 > .wrap {
    width: min(1180px, calc(100% - 40px));
    max-width: 100%;
  }
  .answer117.book117.orders117 .agDialog {
    width: calc(100vw - 40px);
    max-width: calc(100vw - 40px);
  }
}
@media (min-width: 1060px) {
  body:not(.zoomed) #main.narrow:has(.answer117.book117.orders117 .agBoard) {
    width: min(1180px, 91%);
    padding-top: clamp(36px, 5.6vh, 65px);
  }
  body:not(.zoomed) .answer117.book117.orders117 .agBoard {
    display: grid;
    grid-template-columns: 336px minmax(0, 1fr);
    column-gap: clamp(50px, 6.7vw, 102px);
    align-items: start;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agAlmanac {
    position: static;
    pointer-events: auto;
    width: 100%;
    padding: 0;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agBloom {
    width: 86%;
    margin: -8px auto 14px;
    transform: none;
  }
  body:not(.zoomed) .answer117.book117.orders117 #agCalendar {
    display: block;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agHead h1 {
    font-size: 3.2rem;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agHead .agPlatform {
    display: inline-flex;
    border-bottom: 1px solid #8f9ba5;
  }
  body:not(.zoomed) .answer117.book117.orders117 #results .agPlatform {
    display: none;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agDate {
    font-size: 1.1rem;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agControls {
    margin-top: 10px;
    gap: 16px;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agTabs {
    flex: 0 0 auto;
    gap: 1.4rem;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agTabs button {
    font-size: 1rem;
  }
  body:not(.zoomed) .answer117.book117.orders117 #agField {
    display: flex;
    align-items: center;
    gap: 8px;
    flex: 1;
    max-width: 210px;
    border: 1px solid var(--ag-rule);
    border-radius: 999px;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agLens {
    display: none;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agSummary {
    padding: 12px 0 0;
  }
  body:not(.zoomed) .answer117.book117.orders117 .agSummary [role='status'] {
    font-size: 1.04rem;
  }
}

.answer117.book117.orders117 :is(.agDate, #agField) {
  border-color: #6f7f8f;
}
.answer117.book117.orders117 .agDate:focus-within {
  outline: 2px solid #6f7f8f;
  outline-offset: 2px;
}
.answer117.book117.orders117 .agDate:focus-within input {
  opacity: 1;
}
.answer117.book117.orders117 .agPrev svg {
  transform: none;
}
.answer117.book117.orders117 .rcpt117 .rcptBtnPrimary117 {
  color: var(--paper);
  background: var(--button);
  min-height: 48px;
}
.answer117.book117.orders117 .agBoard #agField.agOpen, .answer117.book117.orders117 .agBoard #agField, .answer117.book117.orders117 .agBoard .agLens { --ag-rule:#6f7f8f; border-color:#6f7f8f; }
@media (max-width: 1059px) {
  .answer117.book117.orders117 .agAlmanac {
    width: clamp(0px, calc(100% - 9rem), 40%);
    max-width: min(132px, 36vw);
  }
  .answer117.book117.orders117 .agHead,
  .answer117.book117.orders117 .agByDate {
    padding-right: clamp(0px, calc(100% - 9rem), min(132px, 36vw));
  }
  .answer117.book117.orders117 .agHead h1 {
    white-space: nowrap;
  }
}
`
