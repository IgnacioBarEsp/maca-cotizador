// Editor de cotización web v1.18 (P-134, W3). Mismo contrato que EditorScreen117.tsx:
// props { draft, night, textScale?, canBook?, onEvent } y eventos de editor117.ts sin tocar dominio.
// DOM + CSS exacto de v1.18; no importa EditorRecipe117/Price/Card/Client/Controls/Paper ni useFonts/TTF viejos.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { current117, event117 } from './editor117';
import type { Editor117, Event117, Kind117, Option117 } from './editor117';
import { safeHomePhoto117 } from './quoteHome117';
import { parseMoney } from '../../../shared/src/domain/money';
import type { DiscountState117 } from '../quote/discountV2_117';
import { kitPencil, kitReducedMotion } from '../platform/kitWeb';
import { editor118Style } from './editor118Style';
import {
  ArchArt118,
  CardArt118,
  Icon118,
  LineIcon118,
  Money118,
  PublicCard118,
  Roll118,
  Trazo118,
  addDays118,
  cardSummary118,
  formatMoney118,
  isoDate118,
  longDate118,
  normalizeMoneyText118,
  parseMoneyNumber118,
  type CardOptionView118,
  type CardView118,
} from './editorWeb118';

function useViewportWidth118(): number {
  const [width, setWidth] = useState<number>(() => (typeof window !== 'undefined' ? window.innerWidth : 1280));
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setWidth(window.innerWidth);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return width;
}

function splitDetail118(detail: string): [string, string] {
  const cut = detail.lastIndexOf(' · ');
  if (cut <= 0) return [detail, ''];
  return [detail.slice(0, cut), detail.slice(cut + 3)];
}

function unitFromDetail118(detail: string, fallback: string): string {
  const m = /\/\s*([^\s·]+)/.exec(detail);
  return m && m[1] ? m[1] : fallback;
}

type OptExt118 = Option117 & {
  stale?: boolean;
  costStale?: boolean;
  risen?: boolean;
  season?: boolean;
  percent?: number;
  depositPercent?: number;
  expiry?: string;
  how?: string;
  folio?: string | boolean | null;
};
type DraftExt118 = Editor117 & {
  season?: boolean;
  percent?: number;
  depositPercent?: number;
  expiry?: string;
  how?: string;
  folio?: string | boolean | null;
  sharedAt?: string | null;
  sharedLabel?: string;
  stale?: boolean;
};

function isWide118(width: number, scale: number): boolean {
  const s = Number.isFinite(scale) ? Math.min(2, Math.max(1, scale)) : 1;
  return width >= 1024 && width / s >= 1024;
}

function optionPriceLabel118(option: Option117): string {
  return option.final === null ? 'Revisar precio' : formatMoney118(option.final);
}

/** Campo web de precio: mismo valor real, siempre con dos decimales al abrir (240.5 -> 240.50). */
function formatPriceInput118(raw: string, finalCents: number | null): string {
  const trimmed = raw.trim();
  if (trimmed.length > 0) {
    const cents = parseMoney(trimmed);
    if (cents !== null) {
      const negative = cents < 0 ? '-' : '';
      const absolute = Math.abs(cents);
      return `${negative}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}`;
    }
    return trimmed;
  }
  if (finalCents === null) return '';
  const negative = finalCents < 0 ? '-' : '';
  const absolute = Math.abs(Math.round(finalCents));
  return `${negative}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}`;
}

/**
 * Props acordadas con W1 (controladas, sin estado local):
 * - seasonAvailable / season / onSeasonChange: temporada real por cotización (solo borrador editable).
 * - publicPhoto: foto pública real para la tarjeta (modelo/catálogo o selección pública explícita ya guardada
 *   por Share). Si falta, la tarjeta sale sin foto; nunca se usa `opt.photo` privada por defecto.
 * - publicPhotoLabel / publicPhotos: etiqueta y fotos públicas por opción cuando W1 las conozca.
 * El encabezado privado del editor sí puede mostrar la foto del taller (`opt.photo`).
 */
export function EditorScreen117({
  draft,
  night,
  textScale,
  canBook,
  onEvent,
  seasonAvailable,
  season: seasonProp,
  onSeasonChange,
  publicPhoto,
  publicPhotoLabel,
  publicPhotos,
  discountState,
  discountReviewMessage,
  discountReadOnly = false,
}: {
  draft: Editor117;
  night: boolean;
  textScale?: number;
  canBook?: boolean;
  onEvent: (e: Event117) => void;
  seasonAvailable?: boolean;
  season?: boolean;
  onSeasonChange?: (on: boolean) => void;
  publicPhoto?: string | null;
  publicPhotoLabel?: string;
  publicPhotos?: Readonly<Record<string, string | null>>;
  discountState?: DiscountState117 | null;
  discountReviewMessage?: string | null;
  discountReadOnly?: boolean;
}) {
  const viewportWidth = useViewportWidth118();
  const scale = Number.isFinite(textScale) ? Math.min(2, Math.max(1, textScale ?? 1)) : 1;
  const wide = isWide118(viewportWidth, scale);
  const reducedMotion = kitReducedMotion();
  const opt = current117(draft);
  const [editingPrice, setEditingPrice] = useState(false);
  const [priceDraft, setPriceDraft] = useState<string | null>(null);
  const [qtyDraft, setQtyDraft] = useState<{ id: string; text: string } | null>(null);
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const [failedPublicPhoto, setFailedPublicPhoto] = useState<string | null>(null);
  const priceInputRef = useRef<HTMLInputElement>(null);

  const resetKey = draft ? `${draft.sessionKey}\n${draft.workshop}\n${draft.proposal}\n${draft.active}` : '';
  useEffect(() => {
    setEditingPrice(false);
    setPriceDraft(null);
    setQtyDraft(null);
  }, [resetKey]);

  useEffect(() => {
    if (editingPrice && priceInputRef.current) {
      priceInputRef.current.focus();
      try {
        priceInputRef.current.select();
      } catch {
        /* sin selección */
      }
    }
  }, [editingPrice]);

  if (opt === null) return null;

  /* Canon v1.18: elegir talla/margen/opción dibuja el trazo con sonido de lápiz, sin vibración.
     Cantidad ±, abrir Compartir y demás acciones no emiten háptico ni firma aquí (W4 emite al CTA real). */
  const emit = (kind: Kind117, id?: string | null, value?: string, feedback?: 'pencil'): void => {
    const event = event117(draft, kind, id, value);
    if (event === null) return;
    if (feedback === 'pencil') kitPencil();
    onEvent(event);
  };

  const changeQty = (id: string, value: string): void => {
    if (value === '') {
      setQtyDraft({ id, text: value });
      return;
    }
    if (/^0(?:[.,]0{0,2})?$/.test(value)) {
      setQtyDraft({ id, text: value });
      return;
    }
    if (/^[1-9]\d{0,3}[.,]$/.test(value)) {
      setQtyDraft({ id, text: value });
      return;
    }
    const valid = /^(?:[1-9]\d{0,3}(?:[.,]\d{1,2})?|0[.,]\d{1,2})$/.test(value);
    const numeric = valid ? Number(value.replace(',', '.')) : NaN;
    if (!valid || !Number.isFinite(numeric) || numeric <= 0 || numeric > 9999) return;
    emit('qty', id, value);
    setQtyDraft((current) => (current?.id === id ? null : current));
  };

  const blurQty = (id: string): void => {
    if (qtyDraft?.id !== id) return;
    if (/^0(?:[.,]0{1,2})?$/.test(qtyDraft.text)) emit('qty', id, '0');
    setQtyDraft(null);
  };

  const draftExt = draft as DraftExt118;
  const optExt = opt as OptExt118;
  const heading = opt.name.trim() || draft.job.trim() || 'Ramo a medida';
  /* Foto privada del taller (encabezado del editor): puede mostrar la adjunta/modelo de `opt.photo`. */
  const photo = safeHomePhoto117(opt.photo ?? undefined) ?? null;
  const shownPhoto = photo !== null && photo !== failedPhoto ? photo : null;
  /* Foto pública de la tarjeta: solo prop explícita de W1 (modelo real o selección pública guardada por Share).
     `opt.photo` adjunta es referencia privada y nunca se filtra por defecto al preview público. */
  const publicPhotoSrc = safeHomePhoto117(publicPhoto ?? undefined) ?? null;
  const publicShown = publicPhotoSrc !== null && publicPhotoSrc !== failedPublicPhoto ? publicPhotoSrc : null;
  const photoLabel = publicShown !== null
    ? (typeof publicPhotoLabel === 'string' && publicPhotoLabel.trim().length > 0 ? publicPhotoLabel.trim() : 'Foto del ramo')
    : 'Sin foto';

  /* Tarjeta pública con datos reales del borrador. Campos de ajuste reales (porcentaje, vigencia, cómo comprar, folio)
     se leen si el controlador los expone; si no, se usan los valores por omisión del canon (50 %, 7 días, en el mensaje). */
  const finalCents = opt.final;
  const percentRaw = optExt.percent ?? optExt.depositPercent ?? draftExt.percent ?? draftExt.depositPercent;
  const percent = typeof percentRaw === 'number' && Number.isFinite(percentRaw) ? Math.round(percentRaw) : 50;
  const today = new Date();
  const expiry = typeof draftExt.expiry === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(draftExt.expiry)
    ? draftExt.expiry
    : isoDate118(addDays118(today, 7));
  const expiryLabel = longDate118(expiry);
  const rawHow = typeof draftExt.how === 'string' ? draftExt.how : 'En el mensaje';
  const how = rawHow === 'En la tarjeta' || rawHow === 'No incluir' ? rawHow : 'En el mensaje';
  const folioRaw = draftExt.folio;
  const folio = typeof folioRaw === 'string' && folioRaw.trim().length > 0 ? folioRaw : folioRaw === true ? 'D1-0042' : null;
  const priceCents = finalCents;
  const depositCents = priceCents === null ? null : Math.round((priceCents * percent) / 100);
  const cardOptions: CardOptionView118[] | undefined = draft.options.length === 2
    ? draft.options.map((option) => {
        const price = option.final;
        const opPublicRaw = option.id === opt.id
          ? (publicPhoto ?? publicPhotos?.[option.id] ?? null)
          : (publicPhotos?.[option.id] ?? null);
        const opPhotoSrc = safeHomePhoto117(opPublicRaw ?? undefined) ?? null;
        const opPhoto = opPhotoSrc !== null && opPhotoSrc !== failedPublicPhoto ? opPhotoSrc : null;
        return {
          name: option.name.trim() || 'Ramo a medida',
          size: option.size || 'Único',
          priceCents: price,
          depositCents: price === null ? null : Math.round((price * percent) / 100),
          image: opPhoto,
          description: option.description,
        };
      })
    : undefined;
  const cardView: CardView118 = {
    name: heading,
    size: opt.size || 'Único',
    priceCents,
    depositCents,
    percent,
    expiry,
    expiryLabel,
    how,
    folio,
    image: publicShown,
    options: cardOptions,
  };
  const summary = cardSummary118(cardView, photoLabel);

  const costCents = Number.isFinite(opt.cost) ? opt.cost : 0;
  const gainCents = finalCents === null ? 0 : finalCents - costCents;
  const losing = gainCents < 0;
  const stale = optExt.stale === true || optExt.costStale === true || optExt.risen === true || draftExt.stale === true;
  const season = seasonProp === true;
  const showSeason = seasonAvailable === true && typeof seasonProp === 'boolean' && typeof onSeasonChange === 'function';
  const discounted = discountState?.discounted ?? draft.discounted === true;
  const firstRef = opt.refs[0];
  const derivedDiscount = discountState?.amountCents ?? (
    discounted && firstRef && finalCents !== null && firstRef.cents > finalCents
      ? firstRef.cents - finalCents
      : discounted && finalCents !== null && finalCents < 0
        ? Math.abs(finalCents)
        : 0
  );

  const priceText = finalCents === null ? 'Revisar precio' : formatMoney118(finalCents);
  const editValue = priceDraft ?? formatPriceInput118(opt.price, finalCents);

  const showTabs = draft.options.length === 2;
  const bookIndex = showTabs ? draft.options.findIndex((option) => option.id === draft.active) : -1;
  const bookLabel = bookIndex >= 0 ? `Apartar opción ${bookIndex + 1}` : 'Apartar pedido';
  const bookOption = draft.options.find((option) => option.id === draft.active);
  const bookWhat = bookOption === undefined
    ? ''
    : [bookIndex >= 0 ? `Opción ${bookIndex + 1}` : '', bookOption.name.trim() || 'Ramo a medida', bookOption.size]
        .filter((part) => part.length > 0)
        .join(' · ');

  const priceControl = editingPrice ? (
    <input
      ref={priceInputRef}
      className="tlin"
      data-testid="editor-price"
      inputMode="decimal"
      aria-label="Precio final · MXN"
      aria-describedby="hint-price-118"
      value={editValue}
      onChange={(e) => {
        const value = e.target.value;
        setPriceDraft(value);
        emit('price', null, value);
      }}
      onBlur={() => {
        setEditingPrice(false);
        setPriceDraft(null);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          setEditingPrice(false);
          setPriceDraft(null);
          e.preventDefault();
        } else if (e.key === 'Enter') {
          setEditingPrice(false);
          setPriceDraft(null);
          e.preventDefault();
        }
      }}
    />
  ) : (
    <span className="tlv">
      {finalCents === null
        ? <span className="w-gold" data-testid="editor-total">{priceText}</span>
        : <Money118 text={priceText} testID="editor-total" />}
      <button
        type="button"
        className="pen"
        data-testid="editor-price-edit"
        data-k="edit-price"
        aria-label="Escribir otro precio"
        onClick={() => {
          setPriceDraft(null);
          setEditingPrice(true);
        }}
      >
        <Icon118 id="pen" />
      </button>
    </span>
  );

  const priceHint = editingPrice ? (
    <span className="sr" id="hint-price-118">
      Escribe el precio y pulsa Intro; Esc lo deja como estaba.
    </span>
  ) : null;

  const priceReviewRow = discountReviewMessage ? (
    <div className="review-row" data-testid="editor-review-price-row">
      <span className="review-msg">{discountReviewMessage}</span>
      <button
        type="button"
        className="link"
        data-testid="editor-change-discount"
        data-k="change-discount"
        onClick={() => emit('discount')}
      >
        Cambiar descuento
      </button>
    </div>
  ) : null;

  const receiptActions = (
    <div className="acts">
      <button
        type="button"
        className="sec"
        data-testid="editor-save"
        data-k="save"
        onClick={() => {
          setEditingPrice(false);
          setPriceDraft(null);
          emit('save');
        }}
      >
        <span>Guardar y salir</span>
      </button>
      {canBook === false ? null : (
        <button
          type="button"
          className="fill"
          data-testid="editor-book"
          data-k="reserve"
          aria-haspopup="dialog"
          onClick={() => {
            setEditingPrice(false);
            setPriceDraft(null);
            emit('book', null, bookWhat);
          }}
        >
          {bookLabel}
        </button>
      )}
    </div>
  );

  const totalBlock = (variant: 'desktop' | 'mobile') => {
    if (variant === 'desktop') {
      return (
        <div className="tbl-tabla only-d" data-testid="editor-footer">
          <span className="tbl-pinza" aria-hidden="true" />
          <span className="tbl-paso" aria-hidden="true">
            4
          </span>
          <div className="tbl-hoja tbl-recibo">
            <div className="total tb-enhoja only-d" role="region" aria-label="Precio y acciones">
              <div className="tl">
                <span className="strong">
                  <span className="sr">Paso 4: </span>Precio
                </span>
                {priceControl}
              </div>
              {priceReviewRow}
              {receiptActions}
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="total only-m tb-ticket" role="region" aria-label="Precio y acciones" data-testid="editor-footer">
        <span className="tbl-paso" aria-hidden="true">
          4
        </span>
        <div className="tl">
          <span className="strong">Precio</span>
          {priceControl}
        </div>
        {priceReviewRow}
        {receiptActions}
      </div>
    );
  };

  const sharedLabelRaw = typeof draftExt.sharedLabel === 'string' ? draftExt.sharedLabel.trim() : '';
  const hasSharedState = (typeof draftExt.sharedAt === 'string' && draftExt.sharedAt.trim().length > 0) || sharedLabelRaw.length > 0;
  /* Canon v1.18: una cotización ya compartida (incluida la escena enviada) vuelve a ofrecer «Compartir otra vez».
     Mismo testid/handler; solo cambia el texto visible. */
  const shareCtaLabel = hasSharedState ? 'Compartir otra vez' : 'Compartir cotización';
  const sharedWarning = /cambios sin compartir/i.test(sharedLabelRaw);
  const pillText = sharedLabelRaw.length > 0 ? sharedLabelRaw : hasSharedState ? 'Compartida' : 'Borrador';
  const pillClass = !hasSharedState || pillText === 'Borrador' ? 'pill quiet' : sharedWarning ? 'pill warn' : 'pill done';
  const head = (
    <div className="ramo">
      <span className="arch" aria-hidden="true">
        <ArchArt118 src={shownPhoto} onError={() => { if (photo !== null) setFailedPhoto(photo); }} />
      </span>
      <div className="grow">
        <h1 tabIndex={-1} data-testid="editor-title" data-k="h1">
          {heading}
        </h1>
        <p className="qst">
          <span className={pillClass}>
            {pillClass === 'pill done' ? <Icon118 id="check" /> : null}
            {pillText}
          </span>
        </p>
      </div>
    </div>
  );

  /* El catálogo puede traer dos entradas con la misma etiqueta (base y variante): se muestra una sola,
     conservando la entrada seleccionada para no romper la talla activa ni el evento size. */
  const uniqueSizes: { id: string | null; label: string }[] = [];
  for (const size of opt.sizes) {
    const key = size.label.trim().toLowerCase();
    const at = uniqueSizes.findIndex((candidate) => candidate.label.trim().toLowerCase() === key);
    if (at < 0) uniqueSizes.push(size);
    else if (opt.sizeId === size.id) uniqueSizes[at] = size;
  }
  /* Canon v1.18 ordena solo las tres tallas conocidas (Chico, Mediano, Grande) en DOM;
     cualquier otro nombre/variante conserva su posición y su id. */
  const knownSizeOrder = ['chico', 'mediano', 'grande'];
  const knownSizes = uniqueSizes
    .filter((size) => knownSizeOrder.includes(size.label.trim().toLowerCase()))
    .slice()
    .sort((a, b) => knownSizeOrder.indexOf(a.label.trim().toLowerCase()) - knownSizeOrder.indexOf(b.label.trim().toLowerCase()));
  let knownIndex = 0;
  const orderedSizes = uniqueSizes.map((size) =>
    knownSizeOrder.includes(size.label.trim().toLowerCase()) ? knownSizes[knownIndex++] ?? size : size,
  );
  const sizes = orderedSizes.length > 1 ? (
    <div className="segm" data-sizes="" role="radiogroup" aria-label="Tamaño">
      {orderedSizes.map((size, index) => {
        const selected = opt.sizeId === size.id;
        return (
          <button
            key={`${size.id ?? 'none'}-${index}`}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected || index === 0 ? 0 : -1}
            data-testid={`editor-size-${index}`}
            onClick={() => emit('size', size.id, undefined, 'pencil')}
          >
            <span className="w">
              {size.label}
              {selected ? <Trazo118 /> : null}
            </span>
          </button>
        );
      })}
    </div>
  ) : null;

  const optionTabs = showTabs ? (
    <>
      <div className="optabs" role="group" aria-label="Opciones de la cotización">
        {draft.options.map((option, index) => {
          const selected = option.id === draft.active;
          const label = `Opción ${index + 1}`;
          const price = optionPriceLabel118(option);
          return (
            <button
              key={option.id}
              type="button"
              className="optab"
              data-testid={`editor-option-${index}`}
              aria-pressed={selected}
              aria-label={`${label}, ${option.size.toLowerCase()}, ${price}`}
              onClick={() => emit('option', option.id, undefined, 'pencil')}
            >
              <span className="small strong">
                <span className="w">
                  {label}
                  {selected ? <Trazo118 /> : null}
                </span>
              </span>
              <Money118 text={price} />
            </button>
          );
        })}
      </div>
      <div className="optdel">
        <button
          type="button"
          className="link"
          data-testid="editor-removeOpt"
          onClick={() => emit('removeOpt')}
        >
          Quitar la opción {Math.max(1, draft.options.findIndex((option) => option.id === draft.active) + 1)}
        </button>
      </div>
    </>
  ) : null;

  const recipeSection = (
    <section className="blk" aria-labelledby="h-rec">
      <div className="blk-h">
        <h2 className="h2" id="h-rec" tabIndex={-1} data-k="h-rec">
          <span className="sr">Paso 1: </span>Receta
        </h2>
        <span className="right">
          <span className="small">
            {opt.lines.length === 1 ? '1 flor o insumo' : `${opt.lines.length} flores e insumos`}
          </span>
        </span>
      </div>
      {opt.lines.length === 0 ? (
        <p className="small">Elige las flores, el papel y los detalles.</p>
      ) : (
        opt.lines.map((line, index) => {
          const nameText = typeof line.recipeName === 'string' ? line.recipeName : line.name;
          const detailText = typeof line.recipeDetail === 'string'
            ? line.recipeDetail
            : typeof line.detail === 'string'
              ? line.detail
              : '';
          const [rawDetailLine, rawAmount] = splitDetail118(detailText);
          const detailLine = normalizeMoneyText118(rawDetailLine);
          const amountParsed = parseMoneyNumber118(rawAmount);
          const amountText = rawAmount.trim().length > 0
            ? normalizeMoneyText118(rawAmount.trim())
            : '';
          const unit = unitFromDetail118(rawDetailLine, 'unidad');
          return (
            <div className="rec" key={line.id}>
              <div className="l1">
                <span className="name">
                  <LineIcon118 name={nameText} />
                  {nameText}
                </span>
                {amountText.length > 0 ? (
                  <Money118 text={amountText} />
                ) : amountParsed !== null ? (
                  <Money118 cents={amountParsed} />
                ) : (
                  <span className="link small strong w-gold">Falta el costo</span>
                )}
              </div>
              <div className="l2">
                <span className="small">{detailLine.length > 0 ? detailLine : `${line.qty} ${unit}`}</span>
                <span className="step" role="group" aria-label={`Cantidad de ${nameText}`}>
                  <button
                    type="button"
                    data-testid={`editor-minus-${index}`}
                    aria-label={`Quitar ${unit} de ${nameText}`}
                    onClick={() => emit('minus', line.id)}
                  >
                    <Icon118 id="minus" />
                  </button>
                  <input
                    className="qtyin"
                    data-testid={`editor-qty-${index}`}
                    aria-label={`Cantidad de ${nameText}`}
                    inputMode="decimal"
                    autoComplete="off"
                    value={qtyDraft !== null && qtyDraft.id === line.id ? qtyDraft.text : line.qty}
                    onChange={(e) => changeQty(line.id, e.target.value)}
                    onBlur={(e) => blurQty(line.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        e.currentTarget.blur();
                      } else if (e.key === 'Escape') {
                        setQtyDraft(null);
                        e.preventDefault();
                        e.currentTarget.blur();
                      }
                    }}
                  />
                  <button
                    type="button"
                    data-testid={`editor-plus-${index}`}
                    aria-label={`Añadir ${unit} de ${nameText}`}
                    onClick={() => emit('plus', line.id)}
                  >
                    <Icon118 id="plus" />
                  </button>
                </span>
              </div>
            </div>
          );
        })
      )}
      <button
        type="button"
        className="sec flush"
        data-testid="editor-addLine"
        data-k="add"
        aria-haspopup="dialog"
        onClick={() => emit('addLine')}
      >
        <Icon118 id="plus" />
        <span>Añadir flores e insumos</span>
      </button>
    </section>
  );

  const refsBlock = (
    <>
      <p className="small strong lbl2" id="lbl-margen">
        Margen sobre el costo <span className="tb-pista" aria-hidden="true">· toca una etiqueta</span>
      </p>
      <div className="refs" role="group" aria-labelledby="lbl-margen" data-testid="editor-refs">
        {opt.refs.map((ref, index) => {
          const selected = opt.selected === ref.id;
          return (
            <button
              key={ref.id}
              type="button"
              className="ref"
              data-testid={`editor-rule-${index}`}
              data-i={index}
              aria-pressed={selected}
              aria-label={`${ref.label} sobre el costo, precio ${formatMoney118(ref.cents)}`}
              onClick={() => emit('rule', ref.id, undefined, 'pencil')}
            >
              <b className="w">
                {ref.label}
                {selected ? <Trazo118 /> : null}
              </b>
              <small className="ref-p" aria-hidden="true">
                {formatMoney118(ref.cents)}
              </small>
            </button>
          );
        })}
      </div>
    </>
  );

  const adjustments = (
    <div className="adj" role="group" aria-label="Ajustes">
      {showSeason ? (
        <label className="adjrow switch">
          <span className="grow">
            Precios de temporada
            {season ? <small>Aplicado en insumos con precio en temporada</small> : null}
          </span>
          <input
            type="checkbox"
            data-act="season"
            data-k="season"
            checked={season}
            onChange={(e) => {
              onSeasonChange?.(e.target.checked);
            }}
          />
          <i aria-hidden="true" />
        </label>
      ) : null}
      <button
        type="button"
        className="adjrow"
        id="editor-adjust"
        data-testid="editor-discount"
        data-k="desc-open"
        disabled={discountReadOnly}
        aria-haspopup="dialog"
        onClick={() => emit('discount')}
      >
        <span className="grow">
          Descuento
          {opt.reason.trim().length > 0 ? <small>{opt.reason}</small> : null}
        </span>
        {discounted ? (
          <>
            {discountState?.mode === 'legacy'
              ? <span>Aplicado</span>
              : <Money118 text={`− ${formatMoney118(derivedDiscount)}`} />}
            <Icon118 id="pen" className="pen-i" />
          </>
        ) : (
          <span className="add">Agregar</span>
        )}
      </button>
    </div>
  );

  const moneySection = (
    <section className="blk" aria-labelledby="h-pre">
      <div className="blk-h">
        <h2 className="h2" id="h-pre" tabIndex={-1} data-k="h-pre">
          <span className="sr">Paso 2: </span>Tu ganancia
        </h2>
      </div>
      {stale ? (
        <p className="hand small strong w-gold">
          Subió el costo de un insumo desde la última vez. Revisa el margen.
        </p>
      ) : null}
      <div className="pair">
        <div>
          <span className="small">Te cuesta</span>
          <Roll118 value={costCents} rollKey="cost" />
        </div>
        <div>
          <span className={`small strong ${losing ? 'w-red' : 'w-green'}`}>{losing ? 'Pierdes' : 'Ganas'}</span>
          <Money118 cents={Math.abs(gainCents)} />
        </div>
      </div>
      {refsBlock}
      {opt.manual ? (
        <p className="hand small">
          Precio escrito a mano: no cambia con la receta.{' '}
          <button
            type="button"
            className="link"
            data-testid="editor-auto"
            data-k="auto-price"
            onClick={() => emit('auto', undefined, undefined, 'pencil')}
          >
            Usar {opt.refs[0]?.label ?? 'precio automático'}
          </button>
        </p>
      ) : null}
      {adjustments}
    </section>
  );

  const desktopCardSection = (
    <section className="blk" aria-labelledby="h-card">
      <div className="blk-h">
        <h2 className="h2" id="h-card" tabIndex={-1} data-k="h-card">
          <span className="sr">Paso 3: </span>Tarjeta para la clienta
        </h2>
      </div>
      <div className="cardzone">
        <button
          type="button"
          className="tb-cardbtn"
          data-testid="editor-card-button"
          data-k="cardbtn"
          aria-haspopup="dialog"
          aria-label="Editar la tarjeta: foto, cómo comprar, validez y folio"
          onClick={() => emit('preview')}
        >
          <PublicCard118 card={cardView} testID="editor-card-preview" />
        </button>
        <span className="tb-nota" aria-hidden="true">
          <svg viewBox="0 0 44 32" aria-hidden="true">
            <path d="M41 27C30 28 17 24 9 7" />
            <path d="M9 7l.6 8.4M9 7l7.4 3.6" />
          </svg>
          toca para editar
        </span>
      </div>
      <div className="cardshare">
        <button
          type="button"
          className="sec"
          data-testid="editor-preview"
          data-k="share-d"
          aria-haspopup="dialog"
          onClick={() => emit('preview')}
        >
          <Icon118 id="share" />
          <span>{shareCtaLabel}</span>
        </button>
      </div>
    </section>
  );

  const mobileCardSection = (
    <section className="blk" aria-labelledby="h-cardm">
      <button
        type="button"
        className="cardrow"
        data-testid="editor-card-button"
        data-k="cardrow"
        aria-haspopup="dialog"
        onClick={() => emit('preview')}
      >
        <span className="mini" aria-hidden="true">
          <CardArt118
            src={publicShown}
            mini
            onError={() => { if (publicPhotoSrc !== null) setFailedPublicPhoto(publicPhotoSrc); }}
          />
        </span>
        <span className="grow">
          <span className="h3" id="h-cardm" style={{ display: 'block' }}>
            <span className="sr">Paso 3: </span>Tarjeta para la clienta
          </span>
          <span className="small" style={{ display: 'block' }}>
            {summary}
          </span>
        </span>
        <Icon118 id="chev" />
      </button>
      <div className="cardshare">
        <button
          type="button"
          className="sec"
          data-testid="editor-preview"
          data-k="share-m"
          aria-haspopup="dialog"
          onClick={() => emit('preview')}
        >
          <Icon118 id="share" />
          <span>{shareCtaLabel}</span>
        </button>
      </div>
    </section>
  );

  const tablita = (
    tone: 'blanca' | 'verde' | 'kraft' | 'recibo',
    step: number,
    testID: string,
    children: ReactNode,
    extraClass = '',
  ) => (
    <div className={`tbl-tabla ${extraClass}`.trim()} data-testid={testID}>
      <span className="tbl-pinza" aria-hidden="true" />
      <span className="tbl-paso" aria-hidden="true">
        {step}
      </span>
      <div className={`tbl-hoja tbl-${tone}`}>{children}</div>
    </div>
  );

  const rootStyle = {
    ['--m118-t' as string]: String(scale),
    ['--t' as string]: String(scale),
  } as CSSProperties;

  return (
    <div
      className="m118-editor"
      data-testid="editor-body"
      data-night={night ? 'true' : 'false'}
      data-wide={wide ? 'true' : 'false'}
      data-motion={reducedMotion ? 'reducido' : undefined}
      style={rootStyle}
    >
      <style>{editor118Style}</style>
      {head}
      {optionTabs}
      {sizes}
      <div className="cols c3">
        <div>{tablita('blanca', 1, 'editor-recipe-board', recipeSection)}</div>
        <div>
          {tablita('verde', 2, 'editor-price-board', moneySection)}
          {wide ? totalBlock('desktop') : null}
        </div>
        {wide ? <div>{tablita('kraft', 3, 'editor-card-board', desktopCardSection)}</div> : null}
      </div>
      {!wide ? (
        <>
          {tablita('kraft', 3, 'editor-card-board', mobileCardSection, 'only-m')}
          {totalBlock('mobile')}
        </>
      ) : null}
    </div>
  );
}
