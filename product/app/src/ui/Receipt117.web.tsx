import { useEffect, useMemo, useRef, useState } from 'react';
import type { AgendaItem117 } from '../order/orderTypes117';
import { splitItems545 } from '../order/bundle117';
import { money117 } from '../quote/publicCard117';
import { localDate } from '../../../shared/src/domain/quote';
import { shopTime } from '../order/state';
import { PAYMENT_NAMES } from '../order/payments';
import { receiptImage117 } from './receiptImage117';

type Row117 = { k: string; l: string; r: string };

type ShareNav117 = {
  share?: (data: { files: File[]; title?: string; text?: string }) => Promise<void>;
  canShare?: (data?: { files: File[]; title?: string; text?: string }) => boolean;
};

const CSS117 = `
.rcpt117{width:min(420px,calc(100vw - 24px));max-height:calc(100vh - 24px);margin:auto;padding:0;border:0;border-radius:16px;background:#fffbf2;color:#183551;box-shadow:0 24px 70px rgba(24,53,81,.30);overflow:auto;color-scheme:light;font-family:var(--sans,system-ui,-apple-system,'Segoe UI',sans-serif)}
.rcpt117::backdrop{background:rgba(24,53,81,.58)}
.rcpt117 *{box-sizing:border-box}
.rcptPanel117{display:grid;gap:14px;padding:18px}
.rcptHead117{display:flex;align-items:center;justify-content:space-between;gap:12px}
.rcptHead117 h2{font-family:var(--serif,Georgia,'Times New Roman',serif);margin:0;font-size:1.1rem;line-height:1.2}
.rcptClose117,.rcptBtn117{font:inherit;border:1px solid #6f7f8f;background:#fffbf2;color:#183551;border-radius:8px;min-width:48px;min-height:48px;padding:8px 12px;cursor:pointer}
.rcptClose117{font-size:.82rem;font-weight:600}
.rcptBtn117{flex:1 1 150px;font-size:.86rem;font-weight:600}
.rcpt117 .rcptBtn117.rcptBtnPrimary117{background:#204766;border-color:#204766;color:#fffbf2}
.rcptBtn117:disabled{opacity:.5;cursor:not-allowed}
.rcpt117 .rcptClose117:hover,.rcpt117 .rcptBtn117:hover{background:#f4eddf}
.rcpt117 .rcptBtn117.rcptBtnPrimary117:hover{background:#183551;border-color:#183551;color:#fffbf2}
.rcpt117 .rcptClose117:focus-visible,.rcpt117 .rcptBtn117:focus-visible{outline:3px solid #e9b44c;outline-offset:2px}
.rcptPaper117{display:grid;gap:6px;padding:14px;border:1px solid #e9b44c;border-radius:12px;background:#fffbf2}
.rcptRow117{display:flex;justify-content:space-between;gap:12px;font-size:.9rem;line-height:1.35}
.rcptRow117 span{min-width:0;overflow-wrap:anywhere}
.rcptRow117 b{font-variant-numeric:tabular-nums;white-space:nowrap}
.rcpt-logo,.rcpt-cap,.rcpt-greet,.rcpt-folio,.rcpt-date{justify-content:center;text-align:center}
.rcpt-logo{font-family:var(--serif,Georgia,'Times New Roman',serif);font-size:1.25rem;font-weight:800;letter-spacing:.22em}
.rcpt-cap{font-size:.68rem;font-weight:700;letter-spacing:.16em;color:#204766}
.rcpt-greet{font-size:.86rem;color:#183551}
.rcpt-folio{font-weight:700}
.rcpt-date{font-size:.8rem;color:#183551}
.rcpt-total{margin-top:4px;padding-top:8px;border-top:1px solid #e9b44c;font-weight:800}
.rcpt-paid{font-size:.82rem;color:#183551}
.rcpt-due{font-weight:700;color:#183551}
.rcpt-settled{justify-content:center;font-weight:700;color:#204766}
.rcptTools117{display:grid;gap:10px}
.rcptStatus117{margin:0;min-height:1.2em;font-size:.82rem;color:#183551}
.rcptActions117{display:flex;flex-wrap:wrap;gap:8px}
@media (max-width:430px){.rcptPanel117{padding:14px}.rcptPaper117{padding:12px}.rcptBtn117{flex-basis:100%}}
`;

function shopDate117(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return '';
  return localDate(date);
}

function time117(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return shopTime(date);
}

function dateTitle117(value: string, delivered: boolean, pickup: boolean): string {
  const date = shopDate117(value);
  const time = delivered ? time117(value) : '';
  const label = delivered ? (pickup ? 'Recogido en tienda' : 'Entregado') : 'Entrega prevista';
  return [label, date, time].filter((part) => part.length > 0).join(' · ');
}

function paymentDate117(payment: { effectiveDate: string; createdAt: string }): string {
  const value = payment.effectiveDate.trim() || payment.createdAt;
  return shopDate117(value);
}

function buildRows117(item: AgendaItem117): Row117[] {
  const order = item.order;
  const rows: Row117[] = [];
  const add = (k: string, l: string, r = '') => {
    rows.push({ k, l, r });
  };

  add('logo', 'MACA');
  add('cap', 'COMPROBANTE');
  add('greet', 'Gracias por elegirnos');
  add('folio', 'Pedido ' + order.folio);

  const deliveredAt = typeof order.fields.deliveredAt === 'string' ? order.fields.deliveredAt : '';
  const delivered = order.state === 'entregado';
  const when = delivered ? (deliveredAt || order.deliveryDate) : order.deliveryDate;
  add('date', dateTitle117(when, delivered, order.modality === 'recoleccion'));

  if (item.meta.extras?.length) {
    splitItems545(order.itemsCents, order.description, item.size ?? '', item.meta.extras).forEach((line) => add('line', line.label, line.free ? 'Regalo' : money117(line.price)));
  } else {
    add('line', 'Arreglo', money117(order.itemsCents));
  }
  if (order.shippingCents > 0) add('line', 'Envío', money117(order.shippingCents));
  add('total', 'Total MXN', money117(order.totalCents));

  const reversed = new Set<string>();
  const replaced = new Set<string>();
  for (const payment of item.payments) {
    if (payment.reverses) reversed.add(payment.reverses);
    if (payment.replaces) replaced.add(payment.replaces);
  }

  for (const payment of item.payments) {
    if (payment.amountCents <= 0 || payment.reverses || reversed.has(payment.id) || replaced.has(payment.id)) continue;
    const method = PAYMENT_NAMES[payment.method] ?? payment.method;
    const date = paymentDate117(payment);
    const label = ['Pago', method, date].filter((part) => part.length > 0).join(' · ');
    add('paid', label, money117(payment.amountCents));
  }

  if (item.balance > 0) add('due', 'Saldo pendiente', money117(item.balance));
  else if (item.balance < 0) add('due', 'Saldo a favor', money117(-item.balance));
  else add('settled', order.totalCents > 0 ? 'Pago completo' : 'Sin costo');

  return rows;
}

function receiptText117(rows: readonly Row117[]): string {
  return rows
    .map((row) => {
      if (row.k === 'logo') return 'MACA';
      return row.r ? `${row.l} · ${row.r}` : row.l;
    })
    .join('\n');
}

function printText117(text: string): void {
  if (typeof document === 'undefined') return;
  const frame = document.createElement('iframe');
  frame.setAttribute('aria-hidden', 'true');
  frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(frame);

  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) {
    frame.remove();
    return;
  }

  const pre = doc.createElement('pre');
  pre.textContent = text;
  pre.style.cssText = 'margin:0;padding:16px;white-space:pre-wrap;font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#111;';
  doc.body.style.margin = '0';
  doc.body.appendChild(pre);

  const cleanup = () => {
    frame.remove();
  };

  if (typeof win.addEventListener === 'function') {
    win.addEventListener('afterprint', cleanup, { once: true });
  }

  try {
    win.focus();
  } catch {
    // La impresión continúa aunque el foco no esté disponible.
  }

  try {
    win.print();
  } catch {
    cleanup();
    return;
  }

  setTimeout(cleanup, 1500);
}

export function Receipt117({ item, close }: { item: AgendaItem117; close: () => void }) {
  const hidden = item.blocked || item.order.folioReview || item.order.state === 'cancelado';
  const rows = useMemo<Row117[]>(() => (hidden ? [] : buildRows117(item)), [hidden, item]);

  const [blob, setBlob] = useState<Blob | null>(null);
  const [blobRows, setBlobRows] = useState<Row117[] | null>(null);
  const [canShare, setCanShare] = useState(false);
  const [status, setStatus] = useState('Preparando imagen…');
  const [busy, setBusy] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closedRef = useRef(false);

  useEffect(() => {
    if (hidden) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    closedRef.current = false;

    if (!dialog.open && typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch {
        // El diálogo ya no está disponible.
      }
    }

    return () => {
      if (dialog.open && typeof dialog.close === 'function') dialog.close();
    };
  }, [hidden]);

  useEffect(() => {
    if (hidden) return;
    let alive = true;
    setBlob(null);
    setBlobRows(null);
    setCanShare(false);
    setStatus('Preparando imagen…');

    receiptImage117(rows)
      .then((image) => {
        if (!alive) return;
        setBlob(image);
        setBlobRows(rows);

        const nav = navigator as unknown as ShareNav117;
        let supported = typeof nav.share === 'function' && typeof File === 'function';
        if (supported && typeof nav.canShare === 'function') {
          try {
            const file = new File([image], 'recibo-MACA.png', { type: image.type || 'image/png' });
            supported = nav.canShare({ files: [file] });
          } catch {
            supported = false;
          }
        }

        setCanShare(supported);
        setStatus('Comprobante listo.');
      })
      .catch(() => {
        if (alive) setStatus('No se pudo preparar la imagen.');
      });

    return () => {
      alive = false;
    };
  }, [hidden, rows]);

  const finishClose = () => {
    if (closedRef.current) return;
    closedRef.current = true;
    close();
  };

  const requestClose = () => {
    const dialog = dialogRef.current;
    if (dialog?.open && typeof dialog.close === 'function') dialog.close();
    finishClose();
  };

  const handleDownload = () => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'recibo-MACA.png';
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('Descarga iniciada.');
  };

  const handleShare = async () => {
    if (!blob || busy) return;
    const nav = navigator as unknown as ShareNav117;
    if (typeof nav.share !== 'function' || typeof File !== 'function') {
      setStatus('Este navegador no permite compartir. Descarga la imagen.');
      return;
    }

    const file = new File([blob], 'recibo-MACA.png', { type: blob.type || 'image/png' });
    if (typeof nav.canShare === 'function') {
      try {
        if (!nav.canShare({ files: [file] })) {
          setStatus('Este navegador no permite compartir. Descarga la imagen.');
          return;
        }
      } catch {
        setStatus('Este navegador no permite compartir. Descarga la imagen.');
        return;
      }
    }

    setBusy(true);
    try {
      await nav.share({ files: [file], title: 'Comprobante MACA' });
      setStatus('Comprobante compartido.');
    } catch (error) {
      const name =
        error && typeof error === 'object' && 'name' in error
          ? String((error as { name?: unknown }).name)
          : '';
      if (name !== 'AbortError') setStatus('No se pudo compartir.');
    } finally {
      setBusy(false);
    }
  };

  const handlePrint = () => {
    printText117(receiptText117(rows));
    setStatus('Ventana de impresión abierta.');
  };

  const handleCopy = async () => {
    const text = receiptText117(rows);
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        setStatus('No se pudo copiar.');
        return;
      }
      await navigator.clipboard.writeText(text);
      setStatus('Texto copiado.');
    } catch {
      setStatus('No se pudo copiar.');
    }
  };

  if (hidden) return null;

  const freshBlob = blob !== null && blobRows === rows ? blob : null;

  return (
    <dialog
      ref={dialogRef}
      className="rcpt117"
      data-testid="order-paper"
      aria-labelledby="rcptTitle117"
      onClose={finishClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
    >
      <style>{CSS117}</style>
      <div className="rcptPanel117">
        <div className="rcptHead117">
          <h2 id="rcptTitle117">Recibo</h2>
          <button
            type="button"
            className="rcptClose117"
            data-testid="receipt-close"
            aria-label="Cerrar recibo"
            onClick={requestClose}
          >
            Cerrar
          </button>
        </div>

        <div className="rcptPaper117">
          {rows.map((row, index) => (
            <div key={`${row.k}-${index}`} className={`rcptRow117 rcpt-${row.k}`}>
              <span>{row.l}</span>
              {row.r ? <b>{row.r}</b> : null}
            </div>
          ))}
        </div>

        <div className="rcptTools117">
          <p className="rcptStatus117" role="status">
            {status}
          </p>
          <div className="rcptActions117">
            {canShare && freshBlob ? (
              <button
                type="button"
                className="rcptBtn117 rcptBtnPrimary117"
                onClick={handleShare}
                disabled={busy}
              >
                Compartir por WhatsApp
              </button>
            ) : null}
            <button type="button" className="rcptBtn117" onClick={handleDownload} disabled={!freshBlob}>
              Descargar imagen
            </button>
            <button type="button" className="rcptBtn117" onClick={handlePrint}>
              Imprimir o guardar PDF
            </button>
            <button type="button" className="rcptBtn117" onClick={handleCopy}>
              Copiar texto con folio
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
