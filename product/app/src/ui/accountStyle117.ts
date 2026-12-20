// Estilos propios de «Mi cuenta» (#562). Lo común de la familia (fondo, cabecera y botones) llega de purchaseStyle117.
export const accountStyle117 = `
.account117 {
  min-height: 100%;
  color: #153253;
  background: #fff9ef;
}

.account117 .wrap {
  width: min(100%, 720px);
  margin: 0 auto;
  padding: 24px 20px 40px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.account117 .head {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
}

.account117 .head h1 {
  margin: 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(2rem, 6vw, 2.75rem);
  line-height: 1.08;
  letter-spacing: -0.02em;
  color: #153253;
}

.account117 .stack {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.account117 .accountPanel {
  padding: 22px;
  border: 1px solid #e7decb;
  border-radius: 20px;
  background: #fffdf8;
  box-shadow: 0 10px 28px rgba(21, 50, 83, 0.06);
}

.account117 .accountPanel h2 {
  margin: 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 1.65rem;
  line-height: 1.15;
  color: #153253;
}

.account117 .accountPanel p {
  margin: 0;
  line-height: 1.55;
}

.account117 .accountHint,
.account117 .accountPanel small,
.account117 .photoMeta small {
  color: #5d6b7a;
  line-height: 1.45;
}

.account117 .profileIntro {
  display: flex;
  align-items: center;
  gap: 18px;
}

.account117 .portrait117 {
  width: 92px;
  height: 92px;
  flex: 0 0 92px;
  border-radius: 50%;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: #f4e6c8;
  color: #153253;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 2rem;
  font-weight: 700;
  box-shadow: inset 0 0 0 1px rgba(21, 50, 83, 0.08);
}

.account117 .portrait117 img,
.account117 .photoPreview117 img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.account117 .profileText {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.account117 .profileText h2 {
  overflow-wrap: anywhere;
}

.account117 .role {
  color: #8b5b16;
  font-size: 0.9rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.account117 .accountEmail,
.account117 .accountBio {
  margin: 0;
  color: #43566b;
  overflow-wrap: anywhere;
}

.account117 .accountBio {
  white-space: pre-wrap;
}

.account117 .link {
  align-self: flex-start;
  min-height: 48px;
  padding: 8px 2px;
  border: 0;
  background: transparent;
  color: #153253;
  font: inherit;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  cursor: pointer;
}

.account117 .link.back {
  min-width: 48px;
}

.account117 .accountRights {
  font-weight: 600;
}

.account117 .permissions {
  border: 1px solid #e7decb;
  border-radius: 14px;
  padding: 12px 16px;
  background: #fffaf0;
}

.account117 .permissions summary {
  min-height: 32px;
  display: flex;
  align-items: center;
  font-weight: 700;
  cursor: pointer;
}

.account117 .permissions p + p {
  margin-top: 8px;
}

.account117 .accountActions,
.account117 .accountDanger {
  display: flex;
  flex-direction: column;
}

.account117 .accountActions {
  border-top: 1px solid #e7decb;
}

.account117 .accountDanger {
  margin-top: 8px;
  border-top: 1px solid #f0d5cd;
}

.account117 .accountRow {
  width: 100%;
  min-height: 56px;
  padding: 12px 4px;
  border: 0;
  border-bottom: 1px solid #eee6d7;
  background: transparent;
  color: #153253;
  font: inherit;
  font-weight: 650;
  text-align: left;
  cursor: pointer;
}

.account117 .accountRow:last-child {
  border-bottom: 0;
}

.account117 .accountRow:hover:not(:disabled) {
  color: #0f5b78;
}

.account117 .accountRow.danger {
  color: #a23b27;
}

.account117 .accountRow.danger:hover:not(:disabled) {
  color: #7f2b1b;
}

.account117 .photoButtons {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.account117 .btn,
.sheet117 .btn {
  min-height: 56px;
  padding: 12px 20px;
  border: 1px solid #153253;
  border-radius: 16px;
  background: #153253;
  color: #ffffff;
  font: inherit;
  font-weight: 700;
  cursor: pointer;
}

.account117 .btn.light,
.sheet117 .btn.light {
  background: #fffdf8;
  color: #153253;
}

.sheet117 .btn.danger {
  background: #a23b27;
  border-color: #a23b27;
  color: #ffffff;
}

.account117 button:disabled,
.sheet117 button:disabled,
.account117 input:disabled,
.account117 textarea:disabled {
  cursor: not-allowed;
  opacity: 0.56;
}

.account117 button:focus-visible,
.account117 a:focus-visible,
.account117 input:focus-visible,
.account117 textarea:focus-visible,
.account117 summary:focus-visible,
.sheet117 button:focus-visible,
.sheet117 input:focus-visible,
.sheet117 textarea:focus-visible,
.sheet117 [tabindex]:focus-visible {
  outline: 3px solid #2d7da5;
  outline-offset: 3px;
}

.account117 .warn,
.sheet117 .warn {
  margin: 0;
  padding: 12px 14px;
  border: 1px solid #e7b7aa;
  border-radius: 12px;
  background: #fff1ec;
  color: #8b2e1c;
  line-height: 1.45;
}

.account117 .notice117.good {
  margin: 0;
  padding: 12px 14px;
  border: 1px solid #b8d8c2;
  border-radius: 12px;
  background: #eff8f1;
  color: #1e5b35;
  line-height: 1.45;
}

.account117 .sheetBusy {
  margin: 0;
  color: #43566b;
  font-weight: 650;
}

/* Hojas de edición, contraseña, cierre y borrado */
.sheetBackdrop117 {
  position: fixed;
  inset: 0;
  z-index: 1000;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  margin: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  box-sizing: border-box;
  border: 0;
  background: transparent;
  color: inherit;
}

.sheetBackdrop117:not([open]) {
  display: none;
}

.sheetBackdrop117::backdrop {
  background: rgba(15, 34, 56, 0.48);
}

.sheet117 {
  width: min(100%, 560px);
  max-height: min(92vh, 780px);
  overflow: auto;
  padding: 22px;
  box-sizing: border-box;
  border: 1px solid #e7decb;
  border-radius: 24px;
  background: #fffdf8;
  color: #153253;
  box-shadow: 0 24px 64px rgba(15, 34, 56, 0.28);
}

.sheet117 .sheetHead117 {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}

.sheet117 .sheetHead117 h2 {
  margin: 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 1.65rem;
  line-height: 1.15;
}

.sheet117 .close117 {
  width: 48px;
  height: 48px;
  flex: 0 0 48px;
  display: grid;
  place-items: center;
  border: 1px solid #d9cfbc;
  border-radius: 50%;
  background: #fffdf8;
  color: #153253;
  font-size: 1.75rem;
  line-height: 1;
  cursor: pointer;
}

.sheet117 .stack117 {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sheet117 .stack117 > p {
  margin: 0;
  line-height: 1.55;
}

.sheet117 .field117 {
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-weight: 650;
}

.sheet117 .field117 input,
.sheet117 .field117 textarea {
  width: 100%;
  min-height: 52px;
  padding: 12px 14px;
  box-sizing: border-box;
  border: 1px solid #43566b;
  border-radius: 12px;
  background: #ffffff;
  color: #153253;
  font: inherit;
  font-weight: 400;
}

.sheet117 .field117 textarea {
  min-height: 104px;
  resize: vertical;
}

.sheet117 .field117 input[aria-invalid="true"],
.sheet117 .field117 textarea[aria-invalid="true"] {
  border-color: #a23b27;
}

.sheet117 .fieldError {
  margin: -8px 0 0;
  color: #8b2e1c;
  font-size: 0.92rem;
  line-height: 1.4;
}

.sheet117 .photoRow117 {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.sheet117 .photoPreview117 {
  width: 88px;
  height: 88px;
  flex: 0 0 88px;
  border-radius: 50%;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: #f4e6c8;
  color: #153253;
  font-family: Georgia, "Times New Roman", serif;
  font-size: 1.9rem;
  font-weight: 700;
}

.sheet117 .photoMeta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sheet117 .sheetFoot117 {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding-top: 4px;
}

.sheet117 .sheetFoot117 .btn {
  flex: 1 1 180px;
}

.sheet117 .srOnly117 {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 560px) {
  .account117 .wrap {
    padding: 18px 20px 32px;
  }

  .account117 .accountPanel {
    padding: 18px 16px;
  }

  .account117 .profileIntro {
    align-items: flex-start;
  }

  .sheetBackdrop117 {
    align-items: flex-end;
    padding: 0;
  }

  .sheet117 {
    width: 100%;
    max-height: 94vh;
    border-radius: 24px 24px 0 0;
    padding: 20px 16px calc(20px + env(safe-area-inset-bottom, 0px));
  }

  .sheet117 .photoRow117 {
    flex-direction: column;
  }
}

@media (prefers-reduced-motion: reduce) {
  .account117 *,
  .sheet117 * {
    scroll-behavior: auto !important;
    transition-duration: 0.01ms !important;
    animation-duration: 0.01ms !important;
  }
}
`;
