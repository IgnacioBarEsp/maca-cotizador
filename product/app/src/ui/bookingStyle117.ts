export const bookingStyle117: string = `
.answer117.book117 {
  --book-gutter: 20px;
  --book-safe-l: env(safe-area-inset-left, 0px);
  --book-safe-r: env(safe-area-inset-right, 0px);
  --book-safe-top: env(safe-area-inset-top, 0px);
  --book-pad-l: max(var(--book-gutter), var(--book-safe-l));
  --book-pad-r: max(var(--book-gutter), var(--book-safe-r));
  flex: 1 1 auto;
  display: block;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  color: var(--ink, #183551);
  background: var(--paper, #fffbf2);
  font-family: var(--sans, "Jakarta400", system-ui, sans-serif);
  font-size: 1rem;
  line-height: 1.5;
  overflow-x: clip;
  overflow-wrap: anywhere;
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}
.answer117.book117,
.answer117.book117 *,
.answer117.book117 *::before,
.answer117.book117 *::after {
  box-sizing: border-box;
}
.answer117.book117 :focus-visible {
  outline: 3px solid #b47713;
  outline-offset: 3px;
}
.answer117.book117 .wrap {
  width: 100%;
  max-width: 980px;
  min-width: 0;
  margin-inline: auto;
  padding: max(12px, var(--book-safe-top)) var(--book-pad-r) 0 var(--book-pad-l);
}
.answer117.book117 > .wrap > .row {
  margin-bottom: 6px;
}
.answer117.book117 .row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  min-width: 0;
  max-width: 100%;
}
.answer117.book117 .row > * {
  min-width: 0;
}
.answer117.book117 button {
  -webkit-appearance: none;
  appearance: none;
  font-family: var(--sans, "Jakarta400", system-ui, sans-serif);
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
.answer117.book117 button:not(:disabled) {
  cursor: pointer;
}
.answer117.book117 button:active {
  transform: scale(.978);
}
.answer117.book117 button:disabled {
  opacity: .52;
  cursor: default;
}
.answer117.book117 button:disabled:active {
  transform: none;
}
.answer117.book117 .back {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  width: auto;
  max-width: 100%;
  min-width: 0;
  min-height: 48px;
  margin: 0;
  padding: 10px 16px;
  border: 1px solid var(--hairline, #dcd6c9);
  border-radius: 999px;
  background: var(--paper, #fffbf2);
  color: var(--ink, #183551);
  font-family: var(--sans-bold, "Jakarta600", system-ui, sans-serif);
  font-size: .95rem;
  font-weight: 600;
  line-height: 1.2;
  white-space: normal;
}
.answer117.book117 .btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  min-height: 52px;
  padding: 13px 16px;
  border: 1px solid var(--button, #204766);
  border-radius: var(--radius, 6px);
  background: var(--button, #204766);
  color: var(--button-ink, #ffffff);
  font-family: var(--sans-bold, "Jakarta600", system-ui, sans-serif);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  text-decoration: none;
  white-space: normal;
  overflow-wrap: anywhere;
  box-shadow: none;
  transition: transform .12s ease, opacity .12s ease, background-color .12s ease, border-color .12s ease;
}
.answer117.book117 .btn.advanceBtn {
  background: #ffffff;
  color: var(--button, #204766);
  border-color: #788694;
  font-family: var(--sans-bold, "Jakarta600", system-ui, sans-serif);
}

.answer117.book117 .btn.advanceBtn:hover:not(:disabled):not([aria-disabled="true"]),
.answer117.book117 .btn.advanceBtn:focus-visible:not(:disabled):not([aria-disabled="true"]) {
  background: #ffffff;
  color: #183551;
  border-color: #788694;
}
.answer117.book117 .chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;
  max-width: 100%;
}
.answer117.book117 .chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  width: auto;
  max-width: 100%;
  min-width: 0;
  min-height: 48px;
  margin: 0;
  padding: 10px 16px;
  border: 1px solid #788694;
  border-radius: 30px;
  background: #ffffff;
  color: #425267;
  font-family: var(--sans, "Jakarta400", system-ui, sans-serif);
  font-size: .92rem;
  font-weight: 400;
  line-height: 1.2;
  white-space: normal;
  overflow-wrap: anywhere;
}
.answer117.book117 .chip svg {
  flex: none;
  width: 17px;
  height: 17px;
}
.answer117.book117 .chip.on {
  background: var(--blue, var(--button, #204766));
  color: #ffffff;
  border-color: var(--blue, var(--button, #204766));
  font-family: var(--sans-bold, "Jakarta600", system-ui, sans-serif);
  font-weight: 600;
}
.answer117.book117 label {
  display: block;
  margin: 0;
  color: var(--ink, #183551);
  font-family: var(--sans-bold, "Jakarta600", system-ui, sans-serif);
  font-size: .9rem;
  font-weight: 600;
  line-height: 1.35;
  overflow-wrap: anywhere;
}
.answer117.book117 label > input,
.answer117.book117 label > textarea,
.answer117.book117 label > select {
  margin-top: 6px;
}
.answer117.book117 label > input[type="checkbox"],
.answer117.book117 label > input[type="radio"] {
  margin-top: 0;
}
.answer117.book117 label:has(> input[type="checkbox"]),
.answer117.book117 label:has(> input[type="radio"]) {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 48px;
  font-family: var(--sans, "Jakarta400", system-ui, sans-serif);
  font-size: 1rem;
  font-weight: 400;
  line-height: 1.4;
}
.answer117.book117 input:not([type="checkbox"]):not([type="radio"]),
.answer117.book117 textarea,
.answer117.book117 select {
  display: block;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  min-height: 50px;
  margin: 0;
  padding: 12px 14px;
  border: 1px solid #788694;
  border-radius: var(--radius, 6px);
  background: #ffffff;
  color: var(--ink, #183551);
  font-family: var(--sans, "Jakarta400", system-ui, sans-serif);
  font-size: 1rem;
  font-weight: 400;
  line-height: 1.25;
  letter-spacing: normal;
  text-align: left;
  box-shadow: none;
}
.answer117.book117 textarea {
  min-height: 96px;
  resize: vertical;
  overflow: auto;
}
.answer117.book117 select {
  overflow: hidden;
  text-overflow: ellipsis;
}
.answer117.book117 input[type="number"] {
  font-variant-numeric: tabular-nums;
}
.answer117.book117 input[type="date"],
.answer117.book117 input[type="time"],
.answer117.book117 input[type="datetime-local"] {
  -webkit-appearance: none;
  appearance: none;
  display: block;
  width: 100%;
  max-width: 100%;
  min-width: 0;
  min-height: 50px;
  line-height: 1.25;
  text-align: left;
  overflow: hidden;
}
.answer117.book117 input[type="date"]::-webkit-date-and-time-value,
.answer117.book117 input[type="time"]::-webkit-date-and-time-value,
.answer117.book117 input[type="datetime-local"]::-webkit-date-and-time-value {
  min-height: 1.25em;
  text-align: left;
}
.answer117.book117 input[type="date"]::-webkit-datetime-edit,
.answer117.book117 input[type="time"]::-webkit-datetime-edit,
.answer117.book117 input[type="datetime-local"]::-webkit-datetime-edit {
  max-width: 100%;
  padding: 0;
}
.answer117.book117 input[type="date"]::-webkit-calendar-picker-indicator,
.answer117.book117 input[type="time"]::-webkit-calendar-picker-indicator,
.answer117.book117 input[type="datetime-local"]::-webkit-calendar-picker-indicator {
  flex: none;
  margin-left: auto;
}
.answer117.book117 input[type="checkbox"],
.answer117.book117 input[type="radio"] {
  width: 21px;
  min-width: 21px;
  min-height: 21px;
  height: 21px;
  margin: 0;
  padding: 0;
  accent-color: var(--blue, var(--button, #204766));
  flex: none;
}
.answer117.book117 input::placeholder,
.answer117.book117 textarea::placeholder {
  color: var(--muted, #5b6b7c);
  opacity: .8;
}
.answer117.book117 input:focus,
.answer117.book117 textarea:focus,
.answer117.book117 select:focus {
  border-color: var(--blue, var(--button, #204766));
}
.answer117.book117 h1,
.answer117.book117 h2,
.answer117.book117 h3,
.answer117.book117 h4 {
  margin: 0;
  color: var(--ink, #183551);
  font-family: var(--serif, "Caslon400", Georgia, serif);
  font-weight: 400;
  line-height: 1.15;
  letter-spacing: normal;
  overflow-wrap: anywhere;
}
.answer117.book117 h1 {
  font-size: clamp(1.6rem, 7vw, 2.2rem);
}
.answer117.book117 h2 {
  font-size: clamp(1.25rem, 5vw, 1.65rem);
}
.answer117.book117 h3 {
  font-size: clamp(1.1rem, 4.5vw, 1.35rem);
}
.answer117.book117 b {
  font-family: var(--sans-bold, "Jakarta600", system-ui, sans-serif);
  font-weight: 600;
}
.answer117.book117 small {
  display: block;
  color: var(--muted, #5b6b7c);
  font-family: var(--sans, "Jakarta400", system-ui, sans-serif);
  font-size: .88rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.answer117.book117 .stack {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 18px;
  min-width: 0;
}
.answer117.book117 .stack.tiny {
  gap: 8px;
}
.answer117.book117 .panel.stack {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 18px;
  min-width: 0;
}
.answer117.book117 .stack > * {
  min-width: 0;
}
.answer117.book117 .panel:not(.photo):not(.garden),
.answer117.book117 .card {
  padding: 0;
  background: none;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  overflow: visible;
}
.answer117.book117 .stack > .panel:not(.photo):not(.garden) + .panel:not(.photo):not(.garden) {
  border-top: 1px solid var(--line, var(--hairline, #dcd6c9));
  padding-top: 22px;
}
.answer117.book117 .split {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 20px;
  align-items: start;
  min-width: 0;
}
.answer117.book117 .split > * {
  min-width: 0;
}
.answer117.book117 .panel.spread {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  min-width: 0;
}
.answer117.book117 .panel.spread.wrap {
  width: 100%;
  max-width: none;
  min-width: 0;
  margin: 0;
  padding: 12px 0;
}
.answer117.book117 .panel.spread.wrap > .row {
  flex: 1 1 180px;
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.answer117.book117 .panel.spread.wrap > .row > div:not(.photo) {
  flex: 1 1 auto;
  min-width: 0;
}
.answer117.book117 .panel.spread.wrap > .row b {
  display: block;
  font-family: var(--sans-bold, "Jakarta600", system-ui, sans-serif);
  font-size: 1rem;
  font-weight: 600;
  line-height: 1.25;
  overflow-wrap: anywhere;
}
.answer117.book117 .panel.spread.wrap > .row small {
  display: block;
  margin-top: 1px;
  font-size: .86rem;
  line-height: 1.35;
}
.answer117.book117 .panel.spread.wrap > h2 {
  flex: 0 1 auto;
  margin: 0;
  min-width: 0;
  max-width: 100%;
  font-family: var(--serif, "Caslon400", Georgia, serif);
  font-size: clamp(1.25rem, 5vw, 1.6rem);
  font-weight: 400;
  line-height: 1.15;
  text-align: right;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.answer117.book117 .photo {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 66px;
  width: 66px;
  height: 66px;
  max-width: none;
  min-width: 66px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: var(--radius, 6px);
  background: var(--paper-deep, #f4eddf);
  color: var(--muted, #5b6b7c);
  overflow: hidden;
}
.answer117.book117 .photo img {
  display: block;
  width: 66px;
  height: 66px;
  max-width: none;
  margin: 0;
  padding: 0;
  border: 0;
  object-fit: cover;
  object-position: center;
}
.answer117.book117 .photo > span {
  display: block;
  font-family: var(--sans, "Jakarta400", system-ui, sans-serif);
  font-size: 1.25rem;
  line-height: 1;
}
.answer117.book117 .gallery {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  min-width: 0;
}
.answer117.book117 .gallery > * {
  min-width: 0;
}
.answer117.book117 .gallery img {
  display: block;
  max-width: 100%;
  height: auto;
}
.answer117.book117 .item {
  display: flex;
  align-items: flex-start;
  gap: 15px;
  min-width: 0;
  padding: 16px 0;
  line-height: 1.4;
}
.answer117.book117 .item > * {
  min-width: 0;
}
.answer117.book117 .item > .grow {
  flex: 1 1 auto;
  min-width: 0;
  font: 400 1.15rem/1.38 var(--ag-serif, var(--serif, "Caslon400", Georgia, serif));
  overflow-wrap: anywhere;
}
.answer117.book117 details.job {
  display: block;
  min-width: 0;
  max-width: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  border-bottom: 1px solid var(--line, var(--hairline, #dcd6c9));
  background: transparent;
  overflow: visible;
}
.answer117.book117 details.job > summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
  min-height: 48px;
  margin: 0;
  padding: 12px 0;
  color: var(--ink, #183551);
  font-family: var(--sans-bold, "Jakarta600", system-ui, sans-serif);
  font-size: .95rem;
  font-weight: 600;
  line-height: 1.35;
  list-style: none;
  cursor: pointer;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  overflow-wrap: anywhere;
}
.answer117.book117 details.job > summary::-webkit-details-marker {
  display: none;
}
.answer117.book117 details.job > summary::after {
  content: "+";
  flex: none;
  color: var(--accent, #895d22);
  font-family: var(--sans, "Jakarta400", system-ui, sans-serif);
  font-size: 1.25rem;
  font-weight: 400;
  line-height: 1;
}
.answer117.book117 details.job[open] > summary::after {
  content: "-";
}
.answer117.book117 details.job > :not(summary) {
  min-width: 0;
  max-width: 100%;
  padding: 0 0 14px;
}
.answer117.book117 .actions {
  position: sticky;
  bottom: 0;
  z-index: 10;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  align-items: center;
  align-self: stretch;
  width: auto;
  max-width: none;
  min-width: 0;
  margin: 20px calc(0px - var(--book-pad-r)) 0 calc(0px - var(--book-pad-l));
  padding: 12px var(--book-pad-r) calc(12px + env(safe-area-inset-bottom, 0px)) var(--book-pad-l);
  border-top: 1px solid var(--hairline, #dcd6c9);
  border-radius: 0;
  background-color: var(--paper, #fffbf2);
  background-image: linear-gradient(var(--paper, #fffbf2), var(--paper, #fffbf2));
  box-shadow: 0 -10px 24px rgba(24, 53, 81, .08);
}
.answer117.book117 .actions > * {
  width: 100%;
  min-width: 0;
  max-width: 100%;
}
.answer117.book117 .actions .btn {
  width: 100%;
  min-height: 52px;
}
@media (min-width: 840px) {
  .answer117.book117 .split {
    grid-template-columns: minmax(0, 1.12fr) minmax(0, 1fr);
    gap: 20px;
  }
}
@media (max-width: 599px) {
  .answer117.book117 .gallery {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
  .answer117.book117 .panel.spread.wrap > h2 {
    text-align: left;
  }
}
@media (max-width: 359px) {
  .answer117.book117 .gallery {
    grid-template-columns: minmax(0, 1fr);
  }
}
@supports (-webkit-touch-callout: none) {
  .answer117.book117 input[type="date"],
  .answer117.book117 input[type="time"],
  .answer117.book117 input[type="datetime-local"] {
    min-height: 50px;
    line-height: 1.25;
  }
  .answer117.book117 input[type="date"]::-webkit-date-and-time-value,
  .answer117.book117 input[type="time"]::-webkit-date-and-time-value,
  .answer117.book117 input[type="datetime-local"]::-webkit-date-and-time-value {
    min-height: 1.25em;
    text-align: left;
  }
}
`;
