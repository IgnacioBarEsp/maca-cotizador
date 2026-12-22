// Hoja Descuento v1.18 (P-134): CSS y estructura de proto-fotos.html +
// modulo/tablas.js (.tb-sh.tb-sh-verde), aislada bajo .m118-dsh.
// Conserva el contrato real de DiscountSheet117.tsx (Android): mismos props,
// testids, validacion por onApply y estados de error/seleccion.
// V2: descuento separado (monto + motivo opcional), Por que con radios
// canonicas y quitar real normal/legacy (importe real que pasa W1).
import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { kitHaptic } from '../platform/kitWeb';
import { mxn117 } from './budgetPanel117';

export type DiscountSheet117Remove118 =
  | { kind: 'normal'; onRemove: () => boolean }
  | { kind: 'legacy'; leaveCents: number; onRemove: () => boolean };

export type DiscountSheet117WebProps = {
  locked: boolean;
  night: boolean;
  textScale: number;
  price: number | null;
  reason: string;
  onClose: () => void;
  onApply: (amount: string, reason: string) => boolean;
  missing?: number;
  /** Monto actual del descuento separado para precargar al editar; "" si no hay. */
  discountAmount?: string;
  /** Hay descuento real aplicado en la opcion activa. */
  discounted?: boolean;
  /** La opcion activa admite aplicar/reemplazar (false en legacy congelado o no editable). */
  canApply?: boolean;
  /** Quitar real: normal o legacy sin base (leaveCents real del margen). */
  remove?: DiscountSheet117Remove118;
};

type DiscountReasonChoice118 = 'Clienta de casa' | 'Promoción' | 'Otro';

const DISCOUNT_REASONS118: readonly DiscountReasonChoice118[] = [
  'Clienta de casa',
  'Promoción',
  'Otro',
];

const DISCOUNT_ERROR117 = 'Indica un descuento menor al precio.';
const DISCOUNT_CLEAR_ERROR117 = 'No se pudo quitar el descuento.';

function initialDiscountReason118(reason: string): {
  selection: DiscountReasonChoice118 | null;
  custom: string;
} {
  if (reason === 'Clienta de casa' || reason === 'Promoción') {
    return { selection: reason, custom: '' };
  }
  if (reason.length > 0) return { selection: 'Otro', custom: reason };
  return { selection: null, custom: '' };
}

const svgUrl = (s: string): string => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;

const RUIDO = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45  0 0 0 0 .35  0 0 0 0 .2  0 0 0 .1 -.03'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const GRAIN_DAY = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .33 0 0 0 0 .27 0 0 0 0 .2 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const GRAIN_NIGHT = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 .05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const PINZA = svgUrl(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 96 24'><defs><linearGradient id='m' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#f1f3f5'/><stop offset='.5' stop-color='#bcc3ca'/><stop offset='1' stop-color='#8e969e'/></linearGradient></defs><path d='M33 10V6a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v4' fill='none' stroke='#8b929a' stroke-width='3'/><rect x='5' y='9' width='86' height='13' rx='5' fill='url(#m)' stroke='#7d858d'/><path d='M15 17h66' stroke='#000' stroke-opacity='.16' stroke-width='1.5'/></svg>`,
);
const MADERA = (b: string): string =>
  `radial-gradient(circle at 23% 37%,rgb(84 56 28 / .16) 0 .6px,transparent 1.2px) 0 0/37px 29px ${b},radial-gradient(circle at 71% 64%,rgb(255 246 226 / .3) 0 .8px,transparent 1.4px) 5px 9px/23px 31px ${b},repeating-linear-gradient(88deg,transparent 0 23px,rgb(90 60 30 / .06) 23px 24px,transparent 24px 61px) ${b},linear-gradient(172deg,#cba36c,#b98f59) ${b}`;
const MADERA_N = (b: string): string =>
  `radial-gradient(circle at 23% 37%,rgb(0 0 0 / .18) 0 .6px,transparent 1.2px) 0 0/37px 29px ${b},linear-gradient(172deg,#6f5636,#5b4529) ${b}`;

const discount118Style = `
.m118-dsh{
  --d-serif:"MCaslon",Georgia,serif;
  --d-sans:"MFranklin","Segoe UI",system-ui,sans-serif;
  --ink:#183551;--dim:#516173;--rule:#e1d9ca;--rule2:#8e8474;--edge:#778692;--field:#fffdf7;
  --fill:linear-gradient(155deg,#2c5475,#173654 78%);--fillInk:#fffef9;
  --fillShadow:0 2px 4px #17365529,0 7px 14px -9px #1736556b;
  --link:#204766;--focus:#204766;--gold:#805110;--green:#286048;--red:#972e31;
  --selBg:#f5ebd5;--selEdge:#95652a;--selInk:#183551;--selMark:#95652a;
  --fieldEdge:#857b6b;--fieldTint:rgba(168, 140, 98, .05);--fieldTintOn:rgba(168, 140, 98, .11);
  --scrim:#18283a6b;
  --raised:#fffdf8;--grainImg:${GRAIN_DAY};
  --tbP:#f1f5e4;--tbF:${RUIDO};--tbI:#183551;
  --offBg:#eae3d6;--offInk:#525c66;--gFaint:#e9e0d2;
  color:var(--ink);font:400 16px/1.5 var(--d-sans);
}
.m118-dsh[data-night="true"]{
  --ink:#f2e6d2;--dim:#cdc6b8;--rule:#3b4f5c;--rule2:#8e8474;--edge:#90a2aa;--field:#1c2c38;
  --fill:linear-gradient(150deg,#f3e6d2,#e6d3b3);--fillInk:#16232d;
  --fillShadow:0 2px 6px #0000004d;
  --link:#c8dfee;--focus:#c8dfee;--gold:#efc17b;--green:#a9d8b7;--red:#ffb5a8;
  --selBg:#38302b;--selEdge:#efc17b;--selInk:#f2e6d2;--selMark:#efc17b;
  --fieldEdge:#7a8d99;--fieldTint:rgba(255, 255, 255, .04);--fieldTintOn:rgba(255, 255, 255, .08);
  --scrim:#05090dcc;
  --raised:#20313d;--grainImg:${GRAIN_NIGHT};
  --tbP:#1e2e28;--tbF:none;--tbI:#f2e6d2;
  --offBg:#2b3c48;--offInk:#cdc6b8;--gFaint:#393c39;
}
.m118-dsh *,.m118-dsh *::before,.m118-dsh *::after{box-sizing:border-box}
.m118-dsh h2,.m118-dsh p{margin:0}
.m118-dsh button,.m118-dsh input{font:inherit;color:inherit}
.m118-dsh button{cursor:pointer;-webkit-tap-highlight-color:transparent}
.m118-dsh button:focus-visible,.m118-dsh input:focus-visible{outline:2px solid var(--focus);outline-offset:2px}

.m118-dsh .m118-dsh-scrim{
  position:fixed;z-index:70;left:0;right:0;top:0;bottom:0;touch-action:none;
  background:var(--scrim);
  background:linear-gradient(180deg,color-mix(in srgb,var(--scrim) 40%,transparent),var(--scrim) 80%);
}
.m118-dsh .m118-dsh-sheet{
  position:fixed;z-index:71;left:0;right:0;bottom:0;
  max-height:90vh;overflow:auto;
  padding:1rem 1.25rem 1.5rem;
  padding-bottom:calc(1.5rem + env(safe-area-inset-bottom, 0px));
  border-style:solid !important;border-color:transparent !important;
  border-width:1.65rem .5rem 0 !important;border-radius:18px 18px 0 0 !important;
  background:
    var(--tbF) padding-box,
    linear-gradient(var(--tbP),var(--tbP)) padding-box,
    ${PINZA} 50% .12rem/6.2rem 1.55rem no-repeat border-box,
    ${MADERA('border-box')} !important;
  color:var(--tbI);
  box-shadow:0 -12px 28px -14px rgb(40 25 10 / .5) !important;
  overscroll-behavior:contain;-webkit-overflow-scrolling:touch;
  font:400 16px/1.5 var(--d-sans);
}
.m118-dsh[data-night="true"] .m118-dsh-sheet{
  background:
    var(--tbF) padding-box,
    linear-gradient(var(--tbP),var(--tbP)) padding-box,
    ${PINZA} 50% .12rem/6.2rem 1.55rem no-repeat border-box,
    ${MADERA_N('border-box')} !important;
}
.m118-dsh .m118-dsh-sheet:focus{outline:none}
.m118-dsh .m118-dsh-sheet>.grab{
  width:2.5rem;height:.3rem;border-radius:999px;background:var(--rule);
  margin:-.25rem auto .75rem;opacity:0;
}
.m118-dsh .m118-dsh-sheet>.sh{
  display:flex;align-items:center;justify-content:space-between;gap:.5rem 1rem;
  margin-bottom:.75rem;flex-wrap:wrap;
}
.m118-dsh .m118-dsh-sheet .sh .h2{
  flex:1;min-width:min-content;margin:0;color:inherit;
  font:400 20px/1.25 var(--d-serif);letter-spacing:0;text-wrap:balance;
}
.m118-dsh .m118-dsh-sheet .sh .h2:focus{outline:none}
.m118-dsh .m118-dsh-sheet .link{
  display:inline-flex;align-items:center;justify-content:center;gap:.4rem;
  min-height:3rem;min-width:3rem;padding:.25rem .5rem;border:0;border-radius:10px;
  background:none;color:var(--link);font:600 15px/1.5 var(--d-sans);
  text-decoration:none;transition:opacity .12s cubic-bezier(.2,.8,.2,1);
}
.m118-dsh .m118-dsh-sheet .link:active{opacity:.6;transition:none}
.m118-dsh .m118-dsh-sheet .fieldset{
  display:grid;gap:.85rem;padding:.25rem 0 .5rem;
}
.m118-dsh .m118-dsh-sheet label.f{
  display:block;margin:.85rem 0 0;min-width:0;
  font:600 13px/1.5 var(--d-sans);letter-spacing:0;text-transform:none;color:var(--dim);
}
.m118-dsh .m118-dsh-sheet label.f input{
  width:100%;min-height:3rem;padding:.55rem .45rem .55rem .45rem;
  border:0;border-bottom:1.5px solid var(--fieldEdge);border-radius:0;
  background-color:var(--fieldTint);background-image:none;box-shadow:none;
  color:var(--ink);font:400 17px/1.5 var(--d-sans);letter-spacing:0;text-transform:none;
  transition:border-color .18s cubic-bezier(.2,.8,.2,1),background-color .18s cubic-bezier(.2,.8,.2,1),box-shadow .18s cubic-bezier(.2,.8,.2,1);
}
.m118-dsh .m118-dsh-sheet.tb-sh :is(.f input,.f select,.f textarea:not(.gift),.search){
  background-color:rgb(255 255 255 / .62) !important;
}
.m118-dsh[data-night="true"] .m118-dsh-sheet.tb-sh :is(.f input,.f select,.f textarea:not(.gift),.search){
  background-color:rgb(255 255 255 / .06) !important;
}
.m118-dsh .m118-dsh-sheet label.f input:focus{
  outline:none;border-bottom-color:var(--ink);box-shadow:0 1px 0 var(--ink);
  background-color:var(--fieldTintOn);
}
.m118-dsh .m118-dsh-sheet label.f input[aria-invalid="true"]{
  border-bottom-color:var(--red);box-shadow:0 1px 0 var(--red);
}
.m118-dsh .m118-dsh-sheet label.f input::placeholder{color:var(--dim);opacity:.65}
.m118-dsh .m118-dsh-sheet label.f input:disabled,
.m118-dsh .m118-dsh-sheet .pick:disabled,
.m118-dsh .m118-dsh-sheet .link:disabled{cursor:not-allowed}
.m118-dsh .m118-dsh-sheet .pick:disabled{color:var(--dim)}
.m118-dsh .m118-dsh-sheet .err{
  color:var(--red);font:600 14px/1.5 var(--d-sans);margin:0;
}
.m118-dsh .m118-dsh-sheet .lbl2{
  margin:.75rem 0 .1rem;font:600 16px/1.5 var(--d-sans);color:var(--ink);
}
.m118-dsh .m118-dsh-sheet .picks{display:grid}
.m118-dsh .m118-dsh-sheet .copy{
  margin:0;color:var(--ink);font:400 16px/1.5 var(--d-sans);
}
.m118-dsh .m118-dsh-sheet .pick{
  display:flex;align-items:center;gap:.75rem;width:100%;min-height:3rem;
  padding:0;border:0;border-radius:10px;background:none;text-align:left;
  font:500 15px/1.5 var(--d-sans);color:var(--ink);
}
.m118-dsh .m118-dsh-sheet .pick .grow{
  display:flex;justify-content:space-between;gap:.25rem 1rem;flex-wrap:wrap;min-width:0;
}
.m118-dsh .m118-dsh-sheet .pick .w{min-width:0}
.m118-dsh .m118-dsh-sheet .pick .ck{
  display:block;width:1.5rem;height:1.5rem;flex:none;color:var(--dim);
}
.m118-dsh .m118-dsh-sheet .pick .ck svg{width:100%;height:100%;display:block;overflow:visible}
.m118-dsh .m118-dsh-sheet .pick .ck path{
  fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;
}
.m118-dsh .m118-dsh-sheet .pick .ck .mo{opacity:.65}
.m118-dsh .m118-dsh-sheet .pick[aria-checked="true"] .ck{color:var(--selMark)}
.m118-dsh .m118-dsh-sheet .pick[aria-checked="true"] .ck .mo{opacity:0}
.m118-dsh .m118-dsh-sheet .pick .ck .ms{
  stroke:var(--selMark);stroke-width:1.8;fill:var(--selMark);fill-opacity:.2;
}
.m118-dsh .m118-dsh-sheet .foot{
  position:sticky;z-index:1;
  bottom:calc(-1.5rem - env(safe-area-inset-bottom, 0px));
  display:grid;
  margin:1rem -1.25rem calc(-1.5rem - env(safe-area-inset-bottom, 0px));
  padding:.75rem 1.25rem calc(1.25rem + env(safe-area-inset-bottom, 0px));
  background:linear-gradient(var(--tbP),var(--tbP)) !important;
  border-top:1.5px dashed rgb(80 60 35 / .25) !important;
}
.m118-dsh .m118-dsh-sheet .foot .fill{width:100%}
.m118-dsh .m118-dsh-sheet .foot .acts.stack{display:grid;gap:.25rem}
.m118-dsh .m118-dsh-sheet .sec{
  display:inline-flex;align-items:center;justify-content:center;gap:.5rem;
  min-height:3rem;padding:.25rem .5rem;border:0;border-radius:10px;background:none;
  color:var(--link);font:600 15px/1.5 var(--d-sans);text-align:center;
  transition:opacity .12s cubic-bezier(.2,.8,.2,1);
}
.m118-dsh .m118-dsh-sheet .sec>span{
  text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px;
}
.m118-dsh .m118-dsh-sheet .sec:active{opacity:.6;transition:none}
.m118-dsh .m118-dsh-sheet .fill{
  display:inline-flex;align-items:center;justify-content:center;gap:.6rem;
  min-height:3.5rem;padding:.75rem 1.25rem;border:1px solid transparent;border-radius:14px;
  background:var(--fill);color:var(--fillInk);box-shadow:var(--fillShadow);
  font:400 17px/1.3 var(--d-serif);text-align:center;
  transition:transform .12s cubic-bezier(.2,.8,.2,1),background-color .26s cubic-bezier(.2,.8,.2,1),color .26s cubic-bezier(.2,.8,.2,1),box-shadow .26s cubic-bezier(.2,.8,.2,1);
}
.m118-dsh .m118-dsh-sheet .fill:active{transform:scale(.98)}
.m118-dsh .m118-dsh-sheet .fill[aria-disabled="true"],
.m118-dsh .m118-dsh-sheet .fill:disabled{
  background:var(--offBg);color:var(--offInk);border-color:var(--gFaint);
  box-shadow:none;cursor:not-allowed;
}
@media (max-width:1023.98px){
  .m118-dsh .m118-dsh-sheet>.sh{
    position:sticky;top:0;z-index:3;margin:0 -1.25rem .75rem;
    padding:.25rem 1.25rem .5rem;
    background:var(--grainImg),var(--raised);background-color:var(--raised);
    touch-action:none;
  }
}
.m118-dsh[data-night="true"] .m118-dsh-sheet .foot{border-top-color:rgb(242 230 210 / .3)!important}
@media (min-width:851px){
  .m118-dsh .m118-dsh-scrim{top:85px}
}
@media (min-width:1024px){
  .m118-dsh .m118-dsh-sheet{
    left:50%;right:auto;bottom:auto;top:calc(50% + 42.5px);transform:translate(-50%,-50%);
    width:30rem;max-height:calc(100vh - 85px - 3rem);
    border-width:1.8rem .6rem .6rem !important;border-radius:18px !important;
    box-shadow:0 24px 50px -20px rgb(40 25 10 / .55) !important;
  }
  .m118-dsh .m118-dsh-sheet>.grab{display:none}
}
@media (prefers-reduced-motion:reduce){
  .m118-dsh .m118-dsh-sheet .fill,.m118-dsh .m118-dsh-sheet .link,
  .m118-dsh .m118-dsh-sheet .sec,.m118-dsh .m118-dsh-sheet label.f input{transition:none !important}
  .m118-dsh .m118-dsh-sheet .fill:active{transform:none}
}
@media (forced-colors:active){
  .m118-dsh .m118-dsh-sheet{background:Canvas !important;border-color:CanvasText !important;filter:none !important}
}
`;

function useDiscountFocus117(
  active: boolean,
  dialogRef: RefObject<HTMLDivElement | null>,
  amountRef: RefObject<HTMLInputElement | null>,
  titleRef: RefObject<HTMLHeadingElement | null>,
  onClose: () => void,
): void {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!active || typeof document === 'undefined') return undefined;
    const previous = document.activeElement as HTMLElement | null;
    const frame = requestAnimationFrame(() => {
      if (amountRef.current && !amountRef.current.disabled) amountRef.current.focus({ preventScroll: true });
      else titleRef.current?.focus({ preventScroll: true });
    });
    const onKey = (event: KeyboardEvent): void => {
      if (dialogRef.current?.closest('[inert]')) return;
      if (event.key === 'Escape' || event.key === 'Esc') {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const list = Array.from(dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])',
      )).filter((node) => {
        if (node.closest('[aria-hidden="true"]')) return false;
        const rect = node.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
      if (list.length === 0) {
        event.preventDefault();
        titleRef.current?.focus({ preventScroll: true });
        return;
      }
      const current = document.activeElement as HTMLElement | null;
      const index = current ? list.indexOf(current) : -1;
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          list[list.length - 1]?.focus();
        }
      } else if (index === -1 || index === list.length - 1) {
        event.preventDefault();
        list[0]?.focus();
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKey, true);
      if (previous && previous.isConnected && !document.activeElement?.closest('[role="dialog"]')) {
        try { previous.focus({ preventScroll: true }); } catch { /* sin foco previo */ }
      }
    };
  }, [active, dialogRef, amountRef, titleRef]);
}

export function DiscountSheet117(props: DiscountSheet117WebProps) {
  const {
    locked, night, textScale, reason, onClose, onApply, missing,
    discountAmount = '', discounted = false, canApply = true, remove,
  } = props;
  const missingIndex = missing !== undefined && missing > 0 ? missing : null;
  const initialReason = useRef(initialDiscountReason118(reason)).current;
  const [amount, setAmount] = useState(discountAmount);
  const [selection, setSelection] = useState<DiscountReasonChoice118 | null>(initialReason.selection);
  const [customMotive, setCustomMotive] = useState(initialReason.custom);
  const [error, setError] = useState('');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const amountRef = useRef<HTMLInputElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const scale = Number.isFinite(textScale) ? Math.min(2, Math.max(1, textScale)) : 1;
  const active = !locked;
  useDiscountFocus117(active && missingIndex === null, dialogRef, amountRef, titleRef, onClose);
  useDiscountFocus117(active && missingIndex !== null, dialogRef, amountRef, titleRef, onClose);

  if (locked) return null;

  const title = missingIndex !== null ? 'Falta un detalle' : 'Descuento';
  const close = (): void => { onClose(); };
  const applyAllowed = canApply !== false;
  const chosenReason = selection === 'Otro' ? customMotive : selection ?? '';
  const chooseReason = (next: DiscountReasonChoice118): void => {
    if (!applyAllowed) return;
    setSelection(next);
    if (error.length > 0) setError('');
  };
  const legacyLeaveValid = remove?.kind !== 'legacy'
    || (Number.isFinite(remove.leaveCents) && Number.isSafeInteger(remove.leaveCents) && remove.leaveCents >= 0);
  const showRemove = discounted && remove !== undefined && legacyLeaveValid;
  const removeLabel = remove?.kind === 'legacy'
    ? `Quitar y dejar en ${mxn117(remove.leaveCents)}`
    : 'Quitar descuento';
  const submit = (): void => {
    if (missingIndex !== null) {
      close();
      return;
    }
    if (!applyAllowed) return;
    const ok = onApply(amount, chosenReason);
    if (!ok) {
      setError(DISCOUNT_ERROR117);
      kitHaptic('error');
    }
    else setError('');
  };
  const removeDiscount = (): void => {
    if (!showRemove || remove === undefined) return;
    const ok = remove.onRemove();
    if (!ok) setError(DISCOUNT_CLEAR_ERROR117);
    else setError('');
  };
  const styleVars = {
    ['--m118-t' as string]: String(scale),
    ['--t' as string]: String(scale),
  } as CSSProperties;

  return (
    <div className="m118-dsh" data-night={night ? 'true' : 'false'} data-text-scale={scale} style={styleVars}>
      <style>{discount118Style}</style>
      <div
        className="m118-dsh-scrim"
        data-q118-motion="veil"
        aria-hidden="true"
        data-k="scrim"
        onClick={close}
      />
      <div
        ref={dialogRef}
        className="m118-dsh-sheet sheet tb-sh tb-sh-verde"
        data-q118-motion="sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="discount-sheet-title"
        data-testid="discount-sheet"
        data-sheet="desc"
        data-k="dlg-sheet"
        data-night={night ? 'true' : undefined}
      >
        <div className="grab" aria-hidden="true" />
        <div className="sh">
          <h2
            ref={titleRef}
            className="h2"
            id="discount-sheet-title"
            tabIndex={-1}
            data-k="sh-t"
          >
            {title}
          </h2>
          <button
            type="button"
            className="link"
            data-testid="discount-close"
            data-k="close"
            aria-label="Cerrar"
            onClick={close}
          >
            Cerrar
          </button>
        </div>

        {missingIndex !== null ? (
          <div className="fieldset">
            <p className="copy">Escribe el motivo del descuento.</p>
            <button
              type="button"
              className="fill"
              data-testid="discount-return"
              data-k="discount-return"
              onClick={close}
            >
              Volver a la opción {missingIndex}
            </button>
          </div>
        ) : (
          <>
            <div className="fieldset">
              <label className="f">
                Cuánto · MXN
                <input
                  ref={amountRef}
                  data-testid="discount-amount"
                  data-k="dd-amt"
                  inputMode="decimal"
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder="0.00"
                  aria-label="Descuento en pesos"
                  disabled={!applyAllowed}
                  aria-invalid={error.length > 0 ? 'true' : undefined}
                  aria-describedby={error.length > 0 ? 'discount-error' : undefined}
                  value={amount}
                  onChange={(event) => {
                    setAmount(event.target.value);
                    if (error.length > 0) setError('');
                  }}
                />
              </label>
              {error.length > 0 ? (
                <p className="err" id="discount-error" data-testid="discount-error" role="alert">
                  {error}
                </p>
              ) : (
                <div data-testid="discount-error" hidden />
              )}
              <p className="strong lbl2" id="discount-why">Por qué</p>
              <div className="picks" role="radiogroup" aria-labelledby="discount-why">
                {DISCOUNT_REASONS118.map((option) => {
                  const checked = selection === option;
                  const firstTab = selection === null && option === DISCOUNT_REASONS118[0];
                  return (
                    <button
                      key={option}
                      type="button"
                      className="pick"
                      role="radio"
                      aria-checked={checked}
                      tabIndex={checked || firstTab ? 0 : -1}
                      data-k={`dd-reason-${option}`}
                      disabled={!applyAllowed}
                      onClick={() => chooseReason(option)}
                    >
                      <span className="ck mk" aria-hidden="true">
                        <svg viewBox="0 0 24 24">
                          <path
                            className="mo"
                            d="M12.6 4.2c-4.6-.5-8.3 2.6-8.4 7.3-.1 4.6 3.4 8.2 7.9 8.3 4.5.1 8.1-3.3 8.1-7.8 0-3.9-2.7-6.9-6.3-7.6"
                          />
                          {checked ? (
                            <path
                              className="ms"
                              pathLength={1}
                              d="M12 3.4 14.2 9l6 .3-4.7 3.8 1.6 5.9-5.1-3.3-5 3.3 1.5-5.9-4.7-3.8 6-.3L12.3 3.9"
                            />
                          ) : null}
                        </svg>
                      </span>
                      <span className="grow">
                        <span className="w">{option}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              {selection === 'Otro' ? (
                <label className="f">
                  Motivo
                  <input
                    data-testid="discount-reason"
                    data-k="dd-reason-text"
                    type="text"
                    maxLength={500}
                    autoCapitalize="sentences"
                    autoCorrect="off"
                    aria-label="Motivo"
                    disabled={!applyAllowed}
                    value={customMotive}
                    onChange={(event) => {
                      setCustomMotive(event.target.value);
                      if (error.length > 0) setError('');
                    }}
                  />
                </label>
              ) : null}
            </div>
            <div className="foot">
              {showRemove ? (
                <div className="acts stack">
                  <button
                    type="button"
                    className="fill"
                    data-testid="discount-apply"
                    data-k="dd-save"
                    disabled={!applyAllowed}
                    aria-disabled={!applyAllowed ? 'true' : undefined}
                    onClick={submit}
                  >
                    Guardar descuento
                  </button>
                  <button
                    type="button"
                    className="sec"
                    data-testid="discount-clear"
                    data-k="dd-clear"
                    onClick={removeDiscount}
                  >
                    <span>{removeLabel}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="fill"
                  data-testid="discount-apply"
                  data-k="dd-save"
                  disabled={!applyAllowed}
                  aria-disabled={!applyAllowed ? 'true' : undefined}
                  onClick={submit}
                >
                  {discounted ? 'Guardar descuento' : 'Aplicar descuento'}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
