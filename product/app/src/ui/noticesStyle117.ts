// Estilos de Avisos v1.17 (P-130). Hereda la familia de paneles, cabecera y botones de las pantallas web v1.17;
// aquí solo se fijan el margen de 20 px, las filas de 48 px o más y los estados de descarte/recuperación.
export const noticesStyle117 = `
.notices117 .wrap {
  width: 100%;
  max-width: 760px;
  margin: 0 auto;
  padding: 0 0 28px;
  box-sizing: border-box;
}
.notices117 .noticesHead {
  margin: 0 20px;
  padding: 18px 0 12px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px 14px;
}
.notices117 .noticesHead h1 {
  margin: 0;
  flex: 1 1 auto;
  min-width: 0;
  outline: none;
}
.notices117 .noticesHead h1:focus-visible {
  outline: 3px solid currentColor;
  outline-offset: 3px;
  border-radius: 4px;
}
.notices117 .noticesHead .link.back {
  min-height: 48px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font: inherit;
}
.notices117 .noticesHead .link.back svg {
  width: 20px;
  height: 20px;
}
.notices117 .noticesPanel {
  margin: 0 20px 16px;
  padding: 16px 16px 8px;
  box-sizing: border-box;
}
.notices117 .noticesPanel > h2 {
  margin: 0 0 8px;
  font-size: 0.95rem;
  letter-spacing: 0.01em;
}
.notices117 .noticesList {
  list-style: none;
  margin: 0;
  padding: 0;
}
.notices117 .noticesRow {
  min-height: 56px;
  display: flex;
  align-items: stretch;
  gap: 8px;
  border-top: 1px solid rgba(23, 54, 83, 0.12);
}
.notices117 .noticesRow:first-child {
  border-top: 0;
}
.notices117 .noticesOpen {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 48px;
  padding: 10px 4px;
  border: 0;
  background: transparent;
  color: inherit;
  text-align: left;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
  cursor: pointer;
  font: inherit;
}
.notices117 .noticesOpen strong {
  font-weight: 600;
  overflow-wrap: anywhere;
}
.notices117 .noticesOpen small {
  opacity: 0.86;
  overflow-wrap: anywhere;
}
.notices117 .noticesOpen:hover strong {
  text-decoration: underline;
  text-underline-offset: 3px;
}
.notices117 .noticesDismiss {
  flex: 0 0 48px;
  width: 48px;
  min-height: 48px;
  align-self: center;
  border: 0;
  border-radius: 24px;
  background: transparent;
  color: #7a2e1d;
  font-size: 1.35rem;
  line-height: 1;
  cursor: pointer;
}
.notices117 .noticesDismiss:hover {
  background: rgba(122, 46, 29, 0.09);
}
.notices117 .noticesOpen:focus-visible,
.notices117 .noticesDismiss:focus-visible,
.notices117 .noticesHead button:focus-visible,
.notices117 .noticesEmpty button:focus-visible,
.notices117 .noticesRecover button:focus-visible {
  outline: 3px solid currentColor;
  outline-offset: 2px;
}
.notices117 .noticesUndo button:focus-visible {
  outline: 3px solid #fffcf6 !important;
  outline-offset: 2px;
}
.notices117 .noticesUndo {
  margin: 0 20px 12px;
  padding: 8px 12px;
  min-height: 56px;
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
  border-radius: 12px;
  background: #173653;
  color: #fffcf6;
}
.notices117 .noticesUndo span {
  flex: 1 1 180px;
  min-width: 0;
  overflow-wrap: anywhere;
}
.notices117 .noticesUndo button {
  min-height: 48px;
  min-width: 48px;
  padding: 0 18px;
  border: 0;
  border-radius: 10px;
  background: #fffcf6;
  color: #173653 !important;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.notices117 .noticesStatus {
  margin: 0 20px 8px;
  min-height: 1.4em;
}
.notices117 .noticesStatus:empty {
  margin-bottom: 0;
  min-height: 0;
}
.notices117 .noticesEmpty {
  margin: 0 20px 16px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;
}
.notices117 .noticesEmpty p {
  margin: 0;
}
.notices117 .noticesEmpty button {
  min-height: 48px;
  padding: 0 18px;
  cursor: pointer;
}
.notices117 .noticesRecover {
  margin: 4px 20px 0;
  display: flex;
  justify-content: flex-start;
}
.notices117 .noticesRecover button {
  min-height: 48px;
  padding: 0 4px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}
`;
