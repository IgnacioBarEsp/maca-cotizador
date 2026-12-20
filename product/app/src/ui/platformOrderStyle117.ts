/**
 * Estilos del recorrido «Pedido de plataforma» (E-094 · #94).
 * El drawer es una capa fija: no cambia el layout de Agenda ni el de las pantallas de Cotizar/Apartar.
 * Se suma a answerStyle117 + bookingStyle117 para reutilizar la familia visual existente.
 */
export const platformOrderStyle117 = `
.platformDrawer117 {
  position: fixed;
  inset: 0;
  z-index: 1200;
  display: flex;
  justify-content: flex-end;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  box-sizing: border-box;
  overflow: hidden;
  background: rgba(19, 46, 82, 0.42);
  color: #132e52;
  font: inherit;
}
dialog.platformDrawer117:not([open]) {
  display: none;
}
.platformDrawer117::backdrop {
  background: transparent;
}
.platformDrawer117 .platformDrawerBackdrop117 {
  position: absolute;
  inset: 0;
}
.platformOrder117.platformDrawerPanel117 {
  position: relative;
  z-index: 1;
  width: min(760px, 100%);
  max-width: 100%;
  height: 100vh;
  height: 100dvh;
  overflow-y: auto;
  overflow-x: hidden;
  box-sizing: border-box;
  background: #FFF9EF;
  color: #132e52;
  box-shadow: -18px 0 42px rgba(19, 46, 82, 0.22);
  padding: 0;
}
.platformOrder117 .wrap {
  box-sizing: border-box;
  width: 100%;
  max-width: 100%;
  padding: 16px 16px 0;
  min-width: 0;
}
.platformOrder117 .platformDrawerTop117 {
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  min-height: 48px;
}
.platformOrder117 .platformTitleRow117 {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
  min-width: 0;
}
.platformOrder117 .platformTitleRow117 h1 {
  margin: 0;
  min-width: 0;
  overflow-wrap: anywhere;
}
.platformOrder117 .platformTag117 {
  display: inline-flex;
  align-items: center;
  min-height: 28px;
  padding: 2px 10px;
  border-radius: 999px;
  background: #e8eef6;
  color: #132e52;
  font-weight: 600;
  font-size: 0.85rem;
  white-space: normal;
}
.platformOrder117 .stack,
.platformOrder117 .panel,
.platformOrder117 .split > * {
  min-width: 0;
}
.platformOrder117 .split {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  align-items: flex-start;
}
.platformOrder117 .split > * {
  flex: 1 1 280px;
}
.platformOrder117 p,
.platformOrder117 small,
.platformOrder117 label,
.platformOrder117 summary,
.platformOrder117 h1,
.platformOrder117 h2,
.platformOrder117 h3 {
  overflow-wrap: anywhere;
}
.platformOrder117 input,
.platformOrder117 select,
.platformOrder117 textarea,
.platformOrder117 button {
  min-height: 48px;
  font-size: 1rem;
  box-sizing: border-box;
  max-width: 100%;
}
.platformOrder117 textarea {
  min-height: 96px;
}
.platformOrder117 .chip {
  min-height: 48px;
  padding: 8px 14px;
}
.platformOrder117 .row,
.platformOrder117 .spread,
.platformOrder117 .actions {
  flex-wrap: wrap;
  gap: 10px;
}
.platformOrder117 .msg {
  overflow-wrap: anywhere;
}
/* Folio de la plataforma: borde con contraste suficiente (>= 3:1 sobre blanco) y foco visible. */
.platformOrder117 input[data-k="b.externalId"],
.platformOrder117 #b\\.externalId {
  border: 2px solid #132e52;
  background: #ffffff;
  color: #132e52;
  border-radius: 10px;
}
.platformOrder117 input[data-k="b.externalId"]:focus-visible,
.platformOrder117 #b\\.externalId:focus-visible {
  outline: 3px solid #b45309;
  outline-offset: 2px;
}
.platformOrder117 input[data-k="b.externalId"][aria-invalid="true"],
.platformOrder117 #b\\.externalId[aria-invalid="true"] {
  border-color: #8f1d1d;
  box-shadow: 0 0 0 1px #8f1d1d;
}
.platformOrder117 input:focus-visible,
.platformOrder117 select:focus-visible,
.platformOrder117 textarea:focus-visible,
.platformOrder117 button:focus-visible {
  outline: 3px solid #b45309;
  outline-offset: 2px;
}
.platformOrder117 #err[role="alert"],
.platformOrder117 .platformError117 {
  border-radius: 10px;
  overflow-wrap: anywhere;
}
.platformOrder117 .platformError117:not(:empty) {
  border: 2px solid #8f1d1d;
  background: #fff1f1;
  color: #6b1111;
  padding: 12px 14px;
  font-weight: 600;
}
.platformOrder117 .platformRulesNote117 .msg.warn {
  border: 1px solid #8a5a00;
  background: #fff7df;
  color: #5b3b00;
  border-radius: 10px;
  padding: 10px 12px;
}
.platformOrder117 .platformRecipeLines117 {
  display: grid;
  gap: 6px;
}
.platformOrder117 .platformRecipeLines117 .spread {
  align-items: baseline;
  gap: 8px;
}
.platformOrder117 .platformDrawerFooter117,
.platformOrder117 .sticky.actions.platformDrawerFooter117 {
  position: sticky;
  bottom: 0;
  z-index: 2;
  margin-top: 16px;
  padding: 12px 0 20px;
  padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  background: linear-gradient(180deg, rgba(255, 249, 239, 0) 0%, #FFF9EF 22%);
}
.platformOrder117 .platformDrawerFooter117 .btn {
  flex: 1 1 180px;
  min-height: 48px;
  white-space: normal;
  overflow-wrap: anywhere;
}
.platformOrder117 .platformDuplicate117 {
  margin-top: 12px;
  border: 2px solid #132e52;
  border-radius: 14px;
  background: #ffffff;
  padding: 16px;
}
.platformOrder117 .platformDuplicate117 h2 {
  margin-top: 0;
}
.platformOrder117 .platformDuplicate117 .row {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.platformOrder117 .platformSaved117 {
  margin-bottom: 20px;
}
@media (max-width: 640px) {
  .platformOrder117.platformDrawerPanel117 {
    width: 100%;
    box-shadow: none;
  }
  .platformOrder117 .wrap {
    padding-left: 12px;
    padding-right: 12px;
  }
  /* En teléfono el pie conserva 20 px de margen aunque el texto llegue al 200 %. */
  .platformOrder117 .platformDrawerFooter117,
  .platformOrder117 .sticky.actions.platformDrawerFooter117 {
    margin-bottom: 20px;
    padding-bottom: 20px;
    padding-bottom: calc(20px + env(safe-area-inset-bottom, 0px));
  }
}
@media (prefers-reduced-motion: reduce) {
  .platformOrder117 * {
    scroll-behavior: auto !important;
    transition: none !important;
  }
}
`;

export const PLATFORM_ORDER_STYLE_117 = platformOrderStyle117;
export default platformOrderStyle117;
