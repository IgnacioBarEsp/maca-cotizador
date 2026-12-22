// Tema global de v1.17 (#548): clases html.night / html.still / html.amplio y estilos inyectados una vez.
// Los valores de noche son los de v1.17, aplicados a las raíces 117 (y a body) para que toda la web siga el tema.

import { kit118Layer } from './kit118Tokens';
import { workshopStyle118Css } from './workshopStyle118';

export const THEME_STYLE117_ID = 'maca-theme117';

const NIGHT_VARS = `
  --ink:#f2e6d2!important;--fine:#c1cfce!important;--accent:#efc17b!important;--sage:#a9d8b7!important;--rose:#ffb5a8!important;--edge:#90a2aa!important;
  --base:#16232d!important;--layer:#20323f!important;--field:#1c2c38!important;--tint:#38302b!important;--rule:#556976!important;
  --ag-ink:var(--ink)!important;--ag-faded:var(--fine)!important;--ag-rule:var(--rule)!important;--ag-gold:var(--accent)!important;--ag-green:var(--sage)!important;
  --active:var(--accent)!important;--metal:var(--accent)!important;--deep:var(--ink)!important;--paper:var(--base)!important;--blue:#c8dfee!important;--dim:var(--fine)!important;
  --gold:var(--accent)!important;--red:var(--rose)!important;--green:var(--sage)!important;--pale:var(--layer)!important;--warm:var(--tint)!important;--line:var(--rule)!important;
  --sheet:linear-gradient(115deg,#263946,#202e39 66%,#302f31)!important;--foil:linear-gradient(110deg,#c99455,#f4d196,#d6a963)!important;
  --action:linear-gradient(150deg,#f3e6d2,#e6d3b3)!important;--relief:0 0 0 1px #5d6a70,0 6px 14px -7px #0e161d8c!important;
  --muted:var(--fine)!important;--hairline:var(--rule)!important;--paper-deep:var(--layer)!important;--button:#f3e6d2!important;--button-ink:var(--base)!important;
  --focus:#c8dfee!important;--saffron:var(--accent)!important;--ag-red:var(--rose)!important;--ag-focus:#c8dfee!important;--ag-paper:var(--base)!important;
  --ag-button:var(--accent)!important;--ag-sans:"Plus Jakarta Sans",Jakarta,"Segoe UI",system-ui,-apple-system,sans-serif!important;
  --ag-serif:Caslon,"Caslon 540","Libre Caslon Text",Georgia,serif!important;
`;

const ROOTS = '.buy117,.answer117,.book117,.orders117,.people117,.prefs548,.pin548,dialog.q117,dialog.pay117,dialog.rcpt117,dialog.clientDialog,dialog.beSheet,dialog.pin548-forgotDialog,dialog.pin548-createDialog';
const NIGHT_SCOPE = `html.night body :where(${ROOTS})`;

export const themeStyle117: string = `
html.amplio{font-size:140%}
html.still *,html.still *::before,html.still *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}

@media screen{
html.night body{${NIGHT_VARS}
  background:radial-gradient(ellipse 70% 510px at 0 0,#243e4e,transparent),radial-gradient(ellipse 57% 520px at 100% 0,#372e2a,transparent),var(--base);
  color:var(--ink);
  accent-color:var(--accent);
  color-scheme:dark;
}
html.night :is(${ROOTS}){${NIGHT_VARS}
  color-scheme:dark;
}
${NIGHT_SCOPE},
${NIGHT_SCOPE} *:not(svg *){
  color:inherit!important;
  border-color:var(--rule)!important;
  box-shadow:none!important;
  text-decoration-color:var(--edge)!important;
}
${NIGHT_SCOPE} :is(small,.dim,.muted,.sub,.date,.cloud,.agAddr,.agFolio,.agState,.agGroup,.agMonth,.agKey,.agWho span,.chip:not(.on),.agTab:not([aria-pressed=true]),.pin548-copy,.pin548-name,.prefs548 small,dialog p,label.field > small){
  color:var(--fine)!important;
}
${NIGHT_SCOPE} :is(.link,.back,.agPlatform,.agLens,.agDate,.icon,a,.pin548-forgot,.prefs548 .link.back,.prefs548 .link.guide){
  color:#c9dfec!important;
}
${NIGHT_SCOPE} :is(.gold,.clubGold,.notice.warn,.warn,.sepal,.ref.on,.tag.gold,.agTab[aria-pressed=true],.bud.bloom,.fav.on,.person,.agWhen.today,.agStep1,.agStep3,.agDate svg,.agLens svg){
  color:var(--accent)!important;
}
${NIGHT_SCOPE} :is(.green,.good,.agStep2,.agStep4,.agPaid,.agLast,.signed,.confirmShare,.shared,#count){
  color:var(--sage)!important;
}
${NIGHT_SCOPE} :is(.red,.error,.agStep5,.tag.red,.notice.error,.pin548-alert){
  color:var(--rose)!important;
}
html.night body :is(.buy117,.answer117,.book117,.orders117,.people117,.prefs548,.pin548){background-color:var(--base)!important;color:var(--ink)!important}
html.night .buy117 .warn,
html.night :is(.answer117,.buy117,.prefs548) :is(.msg.warn,.msg.error,.warn,.error){background:var(--tint)!important;border-color:var(--rule)!important;color:var(--accent)!important}
html.night .buy117 .good{color:var(--sage)!important}
html.night .buy117 .shelfSheet > form.stack,
html.night .buy117 .shelfNote{background:var(--field)!important;border-color:var(--rule)!important;color:var(--ink)!important}
html.night .buy117 .shelfFoot,
html.night .answer117 .actions,
html.night .answer117.book117 .actions,
html.night .answer117.book117.orders117 .actions,
html.night dialog.q117 .cardFoot{background:var(--sheet)!important;border-color:var(--rule)!important;box-shadow:none!important}
html.night .answer117.people117 .clientRow{background:var(--field)!important;border-color:var(--edge)!important;color:var(--ink)!important}
html.night .answer117.people117 .initials{background:var(--layer)!important;color:var(--accent)!important}
html.night .answer117.people117 .clientDialog .clientForm{background:transparent!important}
html.night .answer117 .notice, html.night .buy117.people557 .notice, html.night .buy117.people557 .warn, html.night .buy117.people557 [role='alert'], html.night .buy117.settings557 .notice, html.night .buy117.settings557 .warn, html.night .buy117.settings557 [role='alert']{background:var(--tint)!important;border-color:var(--rule)!important;color:var(--ink)!important}
html.night dialog.rcpt117 .rcptPaper117{background:#fffbf2!important;color:#183551!important;border-color:#e9b44c!important}
html.night dialog.rcpt117 .rcptClose117{background:var(--field)!important;color:var(--ink)!important;border-color:var(--edge)!important}
html.night dialog.pay117 .payErr{background:var(--tint)!important;border-color:var(--rule)!important;color:var(--ink)!important}
html.night .answer117 .tag.gold{background:var(--tint)!important;border-color:var(--rule)!important;color:var(--accent)!important}
html.night .answer117 .tag.green{background:var(--field)!important;border-color:var(--rule)!important;color:var(--sage)!important}
html.night .answer117 .beThumb{background:var(--field)!important;border-color:var(--rule)!important;color:var(--ink)!important}
html.night .answer117 .extra117 .extra117-dialog-card{background:var(--field)!important;border-color:var(--rule)!important;color:var(--ink)!important}
html.night .answer117 :is(.extra117-row,.extra117-mini,.extra117-close,.extra117-preset,.extra117-choice){background:var(--field)!important;border-color:var(--edge)!important;color:var(--ink)!important}
html.night .answer117 .extra117 .extra117-btn{background:var(--action)!important;border-color:var(--ink)!important;color:var(--base)!important}
html.night .buy117 .chip.on{background:var(--accent)!important;border-color:var(--accent)!important;color:var(--base)!important}
html.night .sales117 .rankBar{background:var(--rule)!important}
html.night .sales117 .rankBar i{background:var(--accent)!important}
html.night .buy117.sales117 .reportPeriods button[aria-pressed="true"]{background:var(--action)!important;border-color:var(--ink)!important;color:var(--base)!important}
html.night .buy117.sales117 .kraft,
html.night .buy117.sales117 .kraft *:not(svg *){color:#2b241c!important}
html.night .answer117 dialog,
html.night .buy117.people557 dialog,
html.night .buy117.settings557 dialog,
html.night .answer117.book117.orders117 .agDialog,
html.night dialog.q117,
html.night dialog.pay117,
html.night dialog.rcpt117,
html.night dialog.clientDialog,
html.night dialog.beSheet,
html.night dialog.pin548-forgotDialog,
html.night .pin548-panel,
html.night .pin548-createDialog .pin548-panel{background:var(--field)!important;border-color:var(--rule)!important;color:var(--ink)!important;box-shadow:none!important}
html.night dialog::backdrop,
html.night .pin548-createDialog::backdrop{background:#0d141bb8!important}
html.night body dialog.pin548-createDialog{background:transparent!important}
html.night .buy117 .shelfSheet{background:rgba(13,20,27,.72)!important;color:var(--ink)!important}
html.night .answer117.book117.orders117 .agDialog::backdrop{background:#0d141bb8!important}
${NIGHT_SCOPE} :is(.card:not(.photo),.panel:not(.garden,.photo),.note,.empty,.mpHelp,.resume,.recent,.signed,.item,.chips,.chip,.link,.prefs548-confirm){
  background-color:transparent!important;
}
${NIGHT_SCOPE} :is(.item,.agOrder,.icon,.link,.steps button,.orderRow,.row,.tabs button):hover{background:#304452!important}
${NIGHT_SCOPE} :is(.btn:not(.light,.tint),.agDay[aria-pressed=true] span,.pin548-actions .btn:not(.light),.rcptBtnPrimary117){
  color:var(--base)!important;
  background:var(--action)!important;
  border-color:var(--ink)!important;
}
${NIGHT_SCOPE} :is(.btn,.rcptBtn117) :is(small,svg,span,b){color:inherit!important}
${NIGHT_SCOPE} .btn.danger:not(.light,.tint){background:#f1afa0!important;color:#351c1c!important}
${NIGHT_SCOPE} :is(.btn:is(.light,.tint),.rcptBtn117:not(.rcptBtnPrimary117),.pin548-keyGhost){
  background:none!important;
  color:#c4dff1!important;
  border-color:var(--rule)!important;
}
${NIGHT_SCOPE} .prefs548 .btn.tint{background:none!important;color:#c9dfec!important;border-color:transparent!important}
${NIGHT_SCOPE} :is(button,.btn):disabled{color:#ced7d7!important;background:#384955!important;opacity:1!important}
${NIGHT_SCOPE} :is(input:not([type=checkbox],[type=radio]),textarea,select,.ref,.steps,.keypad button,.pin548-key:not(.pin548-keyGhost)){
  color:var(--ink)!important;
  background-color:var(--field)!important;
  border-color:var(--edge)!important;
}
${NIGHT_SCOPE} :is(input,textarea)::placeholder{color:var(--fine)!important;opacity:1}
${NIGHT_SCOPE} option{background:var(--field)!important;color:var(--ink)!important}
html.night .answer117.book117.orders117 #agField,
html.night .answer117.book117.orders117 .agBoard .agDate,
html.night .answer117.book117.orders117 .agBoard .agLens,
html.night .answer117.book117.orders117 details,
html.night .answer117.book117.orders117 select,
html.night .answer117.book117.orders117 textarea,
html.night .answer117.book117.orders117 input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]){
  background-color:var(--field)!important;
  border-color:var(--edge)!important;
  color:var(--ink)!important;
}
html.night .answer117.book117.orders117 #agField input{background:transparent!important;border-color:transparent!important;color:var(--ink)!important}
html.night .answer117.book117 .chip{background:var(--field)!important;border-color:var(--edge)!important;color:var(--ink)!important}
html.night .answer117 :is(.chip.on,.chip.active){background:var(--accent)!important;border-color:var(--accent)!important;color:var(--base)!important}
html.night .answer117.book117 .btn.advanceBtn{background:var(--field)!important;color:var(--blue)!important;border-color:var(--edge)!important}
html.night .answer117.book117 .back{background:var(--field)!important;color:var(--ink)!important;border-color:var(--rule)!important}
html.night .answer117.book117 .photo{background:var(--layer)!important;color:var(--fine)!important}
html.night .answer117.book117.orders117 .agBoard .link,
html.night .answer117.book117.orders117 .agBoard a,
html.night .answer117.book117.orders117 .agBoard .agPlatform{color:var(--blue)!important}
html.night .answer117.book117.orders117 .agBoard .agWhen,
html.night .answer117.book117.orders117 .agBoard .agWho strong,
html.night .answer117.book117.orders117 .agBoard .agPay b{color:var(--ink)!important}
html.night .answer117.book117.orders117 .agDay[aria-pressed=true] span{background:var(--accent)!important;color:var(--base)!important}
html.night .answer117.book117.orders117 .agDay.isToday span{box-shadow:inset 0 0 0 1px var(--accent)!important}
html.night .answer117.book117.orders117 .agBoard .agOrder,
html.night .answer117.book117.orders117 .agBoard .agOrder:hover,
html.night .answer117.book117.orders117 details summary:hover{background:transparent!important}
html.night .answer117.book117.orders117 .agBoard .agOrder:hover,
html.night .answer117.book117.orders117 details summary:hover,
html.night .answer117.book117.orders117 .agBoard .agDay:not([aria-pressed=true]):hover span{background:#304452!important}
html.night .answer117.book117.orders117 .agBoard .agOrder{border-bottom-color:var(--rule)!important}
html.night .answer117.book117.orders117 .agDialog button{background:var(--action)!important;color:var(--base)!important;border-color:var(--ink)!important}
html.night .answer117.book117.orders117 .agDialog button.agGhost,
html.night .answer117.book117.orders117 .agDialog button[data-variant="ghost"],
html.night .answer117.book117.orders117 .agDialog button[value="cancel"]{background:transparent!important;color:var(--blue)!important;border-color:var(--edge)!important}
html.night .buy117 .purchase input[type="checkbox"]::before{border-color:var(--edge)!important;background:var(--field)!important;color:var(--base)!important}
html.night .buy117 .purchase input[type="checkbox"]:checked::before{background:var(--sage)!important;border-color:var(--sage)!important;color:var(--base)!important}
html.night .prefs548 small{color:var(--fine)!important}
html.night .prefs548 section + section,
html.night .prefs548 .panel + .panel{border-top-color:var(--rule)!important}
html.night .prefs548 select{background:var(--field)!important;border-color:var(--edge)!important;color:var(--ink)!important}
html.night .prefs548 label.toggle input[type="checkbox"]{background:#6f7e8c!important}
html.night .prefs548 label.toggle input[type="checkbox"]:checked{background:var(--accent)!important}
html.night .prefs548 label.toggle input[type="checkbox"]::after{background:var(--ink)!important}
html.night .prefs548 .prefs548-confirm{background:var(--field)!important;border-color:var(--rule)!important}
html.night body .pin548-lock{
  background:
    radial-gradient(ellipse 68% 100% at 92% 0%,#4a3f2e80,transparent 90%),
    radial-gradient(ellipse 92% 96% at 0% 0%,#1d3345e0,transparent 90%),
    linear-gradient(105deg,#16232d,#12202a)!important;
  color:var(--ink)!important;
}
html.night .pin548-title,
html.night .pin548-lead{color:var(--ink)!important}
html.night .pin548-copy,
html.night .pin548-name{color:var(--fine)!important}
html.night .pin548-field input{background:var(--field)!important;border-color:var(--edge)!important;color:var(--ink)!important}
html.night .pin548-close,
html.night .pin548-forgot{color:#c9dfec!important}
html.night .pin548-actions .btn{background:var(--action)!important;color:var(--base)!important;border-color:var(--ink)!important}
html.night .pin548-actions .btn.light{background:transparent!important;color:var(--blue)!important;border-color:var(--edge)!important}
html.night .pin548-dot{border-color:var(--edge)!important}
html.night .pin548-dotOn{background:var(--accent)!important;border-color:var(--accent)!important}
html.night .pin548-key{border-color:var(--edge)!important;background:var(--field)!important;color:var(--ink)!important}
html.night .pin548-key:active{background:#304452!important}
html.night .pin548-keyGhost{border-color:transparent!important;background:transparent!important}
html.night .prefs548[data-theme="night"] .btn.light{background:var(--field)!important;border-color:var(--edge)!important;color:var(--blue)!important}
}

/* Foco alineado en las pantallas 117: azul #155eef en Día y #c8dfee en Noche. */
:is(${ROOTS}) :focus-visible{outline:3px solid #155eef!important;outline-offset:2px!important}
html .answer117.book117 .agDate:focus-within{outline:3px solid #155eef!important;outline-offset:2px!important}
@media screen{
html.night :is(${ROOTS}) :focus-visible{outline-color:#c8dfee!important}
html.night .answer117.book117 .agDate:focus-within{outline-color:#c8dfee!important}
}
${kit118Layer}
${workshopStyle118Css}
`;

/** Inyecta el tema una sola vez por documento. */
export function ensureThemeStyle117(doc?: Document | null): void {
  const target = doc ?? (typeof document !== 'undefined' ? document : null);
  if (!target) return;
  try {
    const existing = target.getElementById?.(THEME_STYLE117_ID)
      ?? target.querySelector?.(`#${THEME_STYLE117_ID}`);
    if (existing) return;
    const style = target.createElement('style');
    style.id = THEME_STYLE117_ID;
    style.textContent = themeStyle117;
    (target.head ?? target.documentElement)?.appendChild(style);
  } catch {
    // Sin DOM (pruebas o SSR) no hay nada que inyectar.
  }
}
