// Escena web v1.18 de cotización enviada (P-134, W3/W1).
// Reutiliza el render canónico del editor de cuatro portapapeles, pero la
// representación se calcula sólo desde el snapshot enviado y jamás se escribe.
// No monta marco, no crea Binding editable, no reserva folio y no muta estado.
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type SyntheticEvent } from 'react';
import type { ReviewProps117 } from './reviewProps117';
import { EditorScreen117 } from './EditorScreen117.web';
import { ReviewQuote117 } from './ReviewQuote117.web';
import { QuoteMotion118 } from './QuoteMotion118.web';
import { Answer117 } from './Answer117.web';
import { safeHomePhoto117 } from './quoteHome117';
import type { Editor117, Event117, Option117 } from './editor117';
import type { Binding117 } from '../quote/openEditor117';
import type { Head117 } from '../quote/readEditor117';
import { read117 } from '../quote/readEditor117';
import { readSentFields117 } from '../../../shared/src/domain/sent-fields117';
import { localDate } from '../../../shared/src/domain/quote';
import type { Answer117 as SentAnswer117 } from '../../../shared/src/domain/answer117';

export type SentQuoteScene118Props = ReviewProps117 & {
  /** Volver real de W1; por omisión usa `props.close('sent')`. */
  onBack?: () => void;
  /** Menú real de W1; por omisión abre el menú local de solo lectura. */
  onMenu?: () => void;
  /** Compartir real de W1; por omisión abre ReviewQuote117 con las mismas props. */
  onShare?: () => void;
  /** Apartar real de W1; sólo se habilita si `canWrite('pedidos')` también es verdadero. */
  onBook?: () => void;
  /** Etiqueta de Volver en la barra de respaldo. */
  backLabel?: string;
  /** Escala de texto del marco W1; el editor la recibe si se proporciona. */
  textScale?: number;
};

type SentQuoteDraft118 = Editor117 & {
  season?: boolean;
  percent?: number;
  expiry?: string;
  how?: string;
  folio?: string | null;
  sharedLabel?: string;
  sharedAt?: string | null;
  discounted?: boolean;
  stale?: boolean;
};

type SentQuotePhotoPlan118 = {
  optionId: string;
  savedKey: string | null;
  fallbackModel: string | null;
  savedPrivate: boolean;
};

type SentQuoteBuild118 =
  | {
      ok: true;
      draft: SentQuoteDraft118;
      photoPlans: readonly SentQuotePhotoPlan118[];
      privateKeys: ReadonlySet<string>;
    }
  | { ok: false; message: string };

const SENT_QUOTE_MONTHS_118 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'] as const;

const SENT_QUOTE_ALLOWED_CONTROL_118 = [
  '[data-testid="editor-card-button"]',
  '[data-testid="editor-preview"]',
  '[data-testid^="editor-option-"]',
].join(',');

const SENT_QUOTE_BOOK_CONTROL_118 = '[data-testid="editor-book"]';

function SentQuoteAllowedControls118(bookAllowed: boolean): string {
  return bookAllowed
    ? `${SENT_QUOTE_ALLOWED_CONTROL_118},${SENT_QUOTE_BOOK_CONTROL_118}`
    : SENT_QUOTE_ALLOWED_CONTROL_118;
}

const SENT_QUOTE_READ_ONLY_MESSAGE_118 = 'La cotización enviada es de solo lectura. Para cambiarla, haz una copia desde el taller.';

function SentQuoteShortDate118(isoDay: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDay);
  if (match === null) return isoDay;
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1) return isoDay;
  return `${day} ${SENT_QUOTE_MONTHS_118[month - 1]}`;
}

function SentQuoteSharedLabel118(sentAt: string, answer: SentAnswer117 | null): string {
  let when = '';
  if (sentAt.trim().length > 0) {
    const instant = new Date(sentAt);
    if (!Number.isNaN(instant.getTime())) {
      try {
        when = SentQuoteShortDate118(localDate(instant));
      } catch {
        when = SentQuoteShortDate118(sentAt.slice(0, 10));
      }
    }
  }
  const suffix = when.length > 0 ? ` · ${when}` : '';
  if (answer?.kind === 'accepted') return `Aceptada${suffix}`;
  if (answer?.kind === 'declined') return `Sin interés${suffix}`;
  return `Compartida${suffix}`;
}

function SentQuoteText118(fields: Record<string, unknown>, key: string): string {
  const value = fields[key];
  return typeof value === 'string' ? value : '';
}

function SentQuoteBoolean118(fields: Record<string, unknown>, key: string): boolean {
  return fields[key] === true;
}

function SentQuoteModelPhotoUri118(ctx: ReviewProps117['ctx'], modelId: string | null): string | null {
  if (modelId === null) return null;
  try {
    const photos = ctx.data.photos;
    if (!(photos instanceof Map) && typeof (photos as { get?: unknown } | undefined)?.get !== 'function') return null;
    const value = photos?.get(modelId);
    if (typeof value !== 'string') return null;
    return safeHomePhoto117(value) ?? null;
  } catch {
    return null;
  }
}

function SentQuoteBuildDraft118(props: ReviewProps117): SentQuoteBuild118 {
  try {
    const owner = {
      workshop: props.ctx.data.workshop,
      session: props.ctx.data.sessionKey,
      proposal: props.proposal,
    };
    const sent = readSentFields117(props.base, owner);
    if (sent === null) {
      return {
        ok: false,
        message: 'No se pudo abrir la cotización enviada: los datos guardados no son válidos o no pertenecen a esta sesión y taller.',
      };
    }
    const pair = sent.pair;
    if (!Array.isArray(pair.parts) || pair.parts.length < 1 || pair.parts.length > 2) {
      return { ok: false, message: 'No se pudo abrir la cotización enviada: falta la opción guardada.' };
    }
    if (sent.confirmation.options.length !== pair.parts.length) {
      return { ok: false, message: 'No se pudo abrir la cotización enviada: las opciones guardadas no coinciden con la receta.' };
    }

    // Binding de solo lectura para calcular la representación con el snapshot
    // congelado (pair.parts[].recipe, pair.factors, part.intent). Nunca se guarda.
    const binding: Binding117 = { pair, catalogKey: props.ctx.key, typed: new Map<string, string>() };
    const details = pair.details;
    const head: Head117 = {
      job: details?.job ?? '',
      clientName: null,
      channel: details?.channel ?? '',
      channels: details?.channel ? [details.channel] : [],
    };
    const read = read117(binding, props.ctx, pair.scope, head);
    if (read === null) {
      return {
        ok: false,
        message: 'No se pudo reconstruir la cotización enviada con el catálogo actual. Falta el ramo, su talla o algún insumo de la receta guardada.',
      };
    }

    const names = new Map<string, string>();
    for (const entry of details?.names ?? []) {
      if (entry.option.trim().length > 0 && entry.name.trim().length > 0) names.set(entry.option, entry.name);
    }
    const selectionByOption = new Map(sent.confirmation.options.map((selection) => [selection.option, selection]));
    const partById = new Map(pair.parts.map((part) => [part.id, part]));
    const privateKeys = new Set<string>();
    for (const part of pair.parts) {
      if (typeof part.photoKey === 'string' && part.photoKey.length > 0) privateKeys.add(part.photoKey);
    }
    for (const selection of sent.confirmation.options) {
      if ((selection.source === 'chosen' || selection.source === 'attached') && typeof selection.key === 'string') {
        privateKeys.add(selection.key);
      }
    }

    const photoPlans: SentQuotePhotoPlan118[] = [];
    const options: Option117[] = read.options.map((option) => {
      const part = partById.get(option.id);
      const selection = selectionByOption.get(option.id);
      if (part === undefined || selection === undefined) {
        throw new Error('sent-option-missing');
      }
      const modelPhoto = SentQuoteModelPhotoUri118(props.ctx, part.model);
      let initialPhoto: string | null = null;
      let plan: SentQuotePhotoPlan118 | null = null;
      if (selection.source === 'chosen' || selection.source === 'attached') {
        if (typeof selection.key === 'string' && selection.key.length > 0) {
          plan = { optionId: part.id, savedKey: selection.key, fallbackModel: null, savedPrivate: true };
        }
      } else if (selection.source === 'catalog') {
        if (typeof selection.key === 'string' && selection.key.length > 0) {
          // La llave de catálogo quedó congelada al enviar; se prefiere a la foto actual del modelo.
          plan = { optionId: part.id, savedKey: selection.key, fallbackModel: part.model, savedPrivate: false };
        } else if (part.model !== null) {
          initialPhoto = modelPhoto;
          plan = { optionId: part.id, savedKey: null, fallbackModel: part.model, savedPrivate: false };
        }
      } else if (selection.source === 'none' && part.model !== null) {
        // La tarjeta v1.18 usa la foto real del ramo cuando no hay foto elegida.
        initialPhoto = modelPhoto;
        plan = { optionId: part.id, savedKey: null, fallbackModel: part.model, savedPrivate: false };
      }
      if (plan !== null) photoPlans.push(plan);

      const frozenName = names.get(part.id) ?? option.name;
      const frozenSize = selection.size.trim().length > 0 ? selection.size : option.size;
      return { ...option, name: frozenName, size: frozenSize, photo: initialPhoto };
    });

    const active = pair.scope.option;
    if (!options.some((option) => option.id === active)) {
      return { ok: false, message: 'No se pudo abrir la cotización enviada: la opción activa no está en la receta guardada.' };
    }
    const activePart = pair.parts.find((part) => part.id === active);
    const discounted = activePart?.intent.kind === 'fixed'
      && (activePart.intent.source === 'discount' || activePart.intent.source === 'promo');

    const sentAt = SentQuoteText118(props.base, 'sentAt');
    const expiry = SentQuoteText118(props.base, 'validUntil');
    const sharedLabel = SentQuoteSharedLabel118(sentAt, sent.answer);
    const draft: SentQuoteDraft118 = {
      ...read,
      options,
      active,
      season: SentQuoteBoolean118(props.base, 'useSeasonPrices'),
      discounted,
      percent: sent.confirmation.percent,
      expiry,
      how: sent.confirmation.how,
      folio: sent.confirmation.folio,
      sharedLabel,
      sharedAt: sentAt.length > 0 ? sentAt : null,
      stale: false,
    };
    return { ok: true, draft, photoPlans, privateKeys };
  } catch {
    return {
      ok: false,
      message: 'No se pudo abrir la cotización enviada: los datos guardados están incompletos o dañados.',
    };
  }
}

function SentQuotePreview118(props: ReviewProps117, key: string): Promise<string | null> {
  if (!props.current()) return Promise.resolve(null);
  const photos = props.photos;
  if (!photos || typeof photos.preview !== 'function') return Promise.resolve(null);
  return photos.preview(key).then(
    (uri) => {
      if (!props.current()) return null;
      return safeHomePhoto117(uri ?? undefined) ?? null;
    },
    () => null,
  );
}

async function SentQuoteModelPhoto118(
  props: ReviewProps117,
  modelId: string,
  privateKeys: ReadonlySet<string>,
): Promise<string | null> {
  try {
    if (!props.current()) return null;
    const mapped = SentQuoteModelPhotoUri118(props.ctx, modelId);
    if (mapped !== null) return mapped;
    if (!props.current()) return null;
    const record = await props.port.deps.store.getRecord('model', modelId);
    if (!props.current()) return null;
    if (!record) return null;
    const source = record as unknown as { deleted?: unknown; fields?: unknown };
    if (source.deleted === true) return null;
    const fields = source.fields;
    if (typeof fields !== 'object' || fields === null || Array.isArray(fields)) return null;
    const key = (fields as Record<string, unknown>).photoKey;
    if (typeof key !== 'string' || !/^[0-9a-f]{32}$/i.test(key) || privateKeys.has(key)) return null;
    return await SentQuotePreview118(props, key);
  } catch {
    return null;
  }
}

async function SentQuoteResolvePhoto118(
  plan: SentQuotePhotoPlan118,
  props: ReviewProps117,
  privateKeys: ReadonlySet<string>,
): Promise<string | null> {
  if (!props.current()) return null;
  if (plan.savedKey !== null) {
    const saved = await SentQuotePreview118(props, plan.savedKey);
    if (saved !== null) return saved;
    // Una foto privada elegida/adjunta no se sustituye por otra: se muestra el arte canónico.
    if (plan.savedPrivate) return null;
  }
  if (plan.fallbackModel !== null) {
    return await SentQuoteModelPhoto118(props, plan.fallbackModel, privateKeys);
  }
  return null;
}

function SentQuoteEditorStyle118(): string {
  return `
.m118-sent-scene{position:relative;width:100%;min-width:0}
.m118-sent-scene .m118-sent-top{display:flex;align-items:center;justify-content:space-between;gap:.5rem;min-height:3.75rem;margin:.25rem 0 0 -.5rem;padding-right:.25rem;font-family:var(--m118-sans,"MFranklin","Segoe UI",system-ui,sans-serif)}
.m118-sent-scene .m118-sent-top .m118-back{display:inline-flex;align-items:center;gap:.4rem;min-height:3rem;min-width:3rem;padding:0 .5rem 0 .25rem;border:0;border-radius:10px;background:none;color:var(--m118-link,var(--m118-ink,#204766));font:600 .95rem/1.5 var(--m118-sans,"MFranklin","Segoe UI",system-ui,sans-serif);text-align:left;cursor:pointer}
.m118-sent-scene .m118-sent-top .m118-back svg{width:1.25rem;height:1.25rem;flex:none;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;display:block}
.m118-sent-scene .m118-sent-top .m118-kebab{width:3rem;height:3rem;min-width:3rem;min-height:3rem;display:grid;place-items:center;border:0;border-radius:10px;background:none;color:var(--m118-ink,#183551);padding:0;cursor:pointer}
.m118-sent-scene .m118-sent-top .m118-kebab svg{width:1.25rem;height:1.25rem;display:block;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.m118-frame:has(.m118-appbar) .m118-sent-top{display:none!important}
.m118-sent-scene .m118-sent-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.m118-sent-scene .m118-sent-error{box-sizing:border-box;max-width:42rem;margin:1.5rem auto;padding:1.5rem;border:1px solid var(--m118-rule,#e1d9ca);border-radius:18px;background:var(--m118-raised,#fffdf8);color:var(--m118-ink,#183551);font-family:var(--m118-sans,"MFranklin","Segoe UI",system-ui,sans-serif)}
.m118-sent-scene .m118-sent-error h1{margin:0 0 .75rem;font:400 1.75rem/1.15 var(--m118-serif,"MCaslon",Georgia,serif)}
.m118-sent-scene .m118-sent-error p{margin:0 0 1rem;line-height:1.5}
.m118-sent-scene .m118-sent-error button{min-height:3rem;padding:.5rem 1rem;border:1px solid var(--m118-rule2,#8e8474);border-radius:12px;background:none;color:inherit;font:600 1rem/1.3 var(--m118-sans,"MFranklin","Segoe UI",system-ui,sans-serif);cursor:pointer}
.m118-sent-scene .m118-sent-answer-overlay{position:fixed;inset:0;z-index:78;overflow:auto;background:var(--m118-bg,#fbf8f1);color:var(--m118-ink,#183551)}
.m118-sent-scene .m118-sent-menu-layer{position:fixed;inset:0;z-index:82;display:grid;place-items:center;padding:1rem;background:rgba(24,40,58,.42)}
.m118-sent-scene .m118-sent-menu{width:100%;max-width:26rem;box-sizing:border-box;display:grid;gap:.625rem;padding:1.125rem;border:1px solid var(--m118-rule2,#8e8474);border-radius:20px;background:var(--m118-raised,#fffdf8);color:var(--m118-ink,#183551);font-family:var(--m118-sans,"MFranklin","Segoe UI",system-ui,sans-serif)}
.m118-sent-scene .m118-sent-menu-head{display:flex;align-items:center;justify-content:space-between;gap:.75rem}
.m118-sent-scene .m118-sent-menu-head h2{margin:0;font:400 1.5rem/1.25 var(--m118-serif,"MCaslon",Georgia,serif)}
.m118-sent-scene .m118-sent-menu button{min-height:3rem;padding:.625rem .875rem;border:1px solid var(--m118-rule2,#8e8474);border-radius:14px;background:none;color:inherit;font:600 1rem/1.3 var(--m118-sans,"MFranklin","Segoe UI",system-ui,sans-serif);text-align:left;cursor:pointer}
.m118-sent-scene .m118-sent-menu .m118-sent-menu-close{min-height:2.75rem;padding:.5rem .75rem;text-align:center}
@media (max-width:850px){
.m118-sent-scene .m118-sent-top .m118-kebab{margin-right:-16px}
}
@media (min-width:851px){
.m118-sent-scene{padding-top:12px}
}
`;
}

export function SentQuoteScene118(props: SentQuoteScene118Props): React.ReactElement {
  const built = useMemo(
    () => SentQuoteBuildDraft118(props),
    [props.base, props.ctx, props.ctx.key, props.proposal],
  );
  const [frameNight, setFrameNight] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [photoMap, setPhotoMap] = useState<Readonly<Record<string, string>>>({});
  const [notice, setNotice] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [answerOpen, setAnswerOpen] = useState(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;

  const sceneKey = `${props.proposal}\n${props.ctx.key}\n${SentQuoteText118(props.base, 'sentAt')}\n${SentQuoteText118(props.base, 'validUntil')}`;
  const effectiveNight = props.night || frameNight;

  useLayoutEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const frame = hostRef.current?.closest('.m118-frame') ?? hostRef.current?.closest('.m118-sent-scene')?.parentElement?.closest('.m118-frame') ?? null;
    const sync = (): void => {
      const next = frame !== null && frame.classList.contains('m118-night');
      setFrameNight((previous) => (previous === next ? previous : next));
    };
    sync();
    if (frame === null || typeof MutationObserver === 'undefined') return undefined;
    const observer = new MutationObserver(sync);
    observer.observe(frame, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setActiveId(null);
    setPhotoMap({});
    setNotice('');
    setMenuOpen(false);
    setShareOpen(false);
    setAnswerOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneKey]);

  useEffect(() => {
    if (!built.ok) return undefined;
    let cancelled = false;
    const currentProps = propsRef.current;
    const plans = built.photoPlans;
    if (plans.length === 0) return undefined;
    void Promise.all(
      plans.map(async (plan) => {
        const uri = await SentQuoteResolvePhoto118(plan, currentProps, built.privateKeys);
        return [plan.optionId, uri] as const;
      }),
    ).then((entries) => {
      if (cancelled || !propsRef.current.current()) return;
      let changed = false;
      const next: Record<string, string> = {};
      for (const [optionId, uri] of entries) {
        if (uri !== null && uri.length > 0) {
          next[optionId] = uri;
          changed = true;
        }
      }
      if (changed) setPhotoMap(next);
    }).catch(() => { /* sin foto: el arte canónico queda visible */ });
    return () => { cancelled = true; };
  }, [built, props.photos, props.ctx.key, props.proposal]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [menuOpen]);

  const displayDraft = useMemo<SentQuoteDraft118 | null>(() => {
    if (!built.ok) return null;
    const baseDraft = built.draft;
    const active = activeId !== null && baseDraft.options.some((option) => option.id === activeId)
      ? activeId
      : baseDraft.active;
    let photoChanged = false;
    const options = baseDraft.options.map((option) => {
      const resolved = photoMap[option.id];
      if (resolved !== undefined && resolved !== option.photo) {
        photoChanged = true;
        return { ...option, photo: resolved };
      }
      return option;
    });
    if (active === baseDraft.active && !photoChanged) return baseDraft;
    return { ...baseDraft, active, options };
  }, [built, activeId, photoMap]);

  const canBook = props.canWrite !== undefined ? props.canWrite('pedidos') : undefined;
  const bookAllowed = props.onBook !== undefined && canBook === true;
  const allowedControls = SentQuoteAllowedControls118(bookAllowed);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const controls = host.querySelectorAll<HTMLElement>(
      'button,input,select,textarea,[role="button"],[role="radio"],[role="switch"]',
    );
    for (const control of Array.from(controls)) {
      if (control.matches(allowedControls)) {
        control.removeAttribute('aria-disabled');
        control.removeAttribute('data-sent-readonly');
      } else {
        control.setAttribute('aria-disabled', 'true');
        control.setAttribute('data-sent-readonly', 'true');
      }
    }
  }, [displayDraft, allowedControls]);

  const handleBack = (): void => {
    if (!props.current()) return;
    setMenuOpen(false);
    if (props.onBack !== undefined) {
      props.onBack();
      return;
    }
    props.close('sent');
  };

  const openShare = (): void => {
    if (!props.current()) return;
    setMenuOpen(false);
    if (props.onShare !== undefined) {
      props.onShare();
      return;
    }
    setShareOpen(true);
  };

  const handleShareClick = (): void => {
    if (!props.current()) return;
    setMenuOpen(false);
    openShare();
  };

  const handleMenuClick = (): void => {
    if (!props.current()) return;
    if (props.onMenu !== undefined) {
      props.onMenu();
      return;
    }
    setMenuOpen((open) => !open);
  };

  const handleEditorEvent = (event: Event117): void => {
    if (!props.current()) return;
    switch (event.kind) {
      case 'back':
        handleBack();
        break;
      case 'menu':
        handleMenuClick();
        break;
      case 'preview':
        openShare();
        break;
      case 'option': {
        if (typeof event.id === 'string' && built.ok && built.draft.options.some((option) => option.id === event.id)) {
          setNotice('');
          setActiveId(event.id);
        }
        break;
      }
      case 'book':
        if (bookAllowed && props.onBook !== undefined) {
          setNotice('');
          props.onBook();
        } else {
          setNotice(SENT_QUOTE_READ_ONLY_MESSAGE_118);
        }
        break;
      default:
        // Una enviada no se edita: nunca se emite precio, receta, talla, folio ni estado.
        setNotice(SENT_QUOTE_READ_ONLY_MESSAGE_118);
        break;
    }
  };

  const guardEditor = (event: SyntheticEvent<HTMLDivElement>): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const control = target.closest(
      'button,input,select,textarea,a,summary,label,[role="button"],[role="radio"],[role="switch"]',
    );
    if (control === null) return;
    if (control.matches(allowedControls)) return;
    event.preventDefault();
    event.stopPropagation();
    setNotice(SENT_QUOTE_READ_ONLY_MESSAGE_118);
  };

  const styleVars = {
    ['--m118-t' as string]: String(Number.isFinite(props.textScale) ? Math.min(2, Math.max(1, props.textScale ?? 1)) : 1),
    ['--t' as string]: String(Number.isFinite(props.textScale) ? Math.min(2, Math.max(1, props.textScale ?? 1)) : 1),
  } as CSSProperties;

  if (!built.ok || displayDraft === null) {
    const message = built.ok
      ? 'No se pudo abrir la cotización enviada: los datos guardados están incompletos o dañados.'
      : built.message;
    return (
      <div className="m118-sent-scene" data-testid="sent-scene-118" style={styleVars}>
        <style>{SentQuoteEditorStyle118()}</style>
        <div className="m118-sent-error" role="alert" data-testid="sent-scene-error">
          <h1>Cotización enviada</h1>
          <p>{message}</p>
          <button type="button" data-testid="sent-scene-error-back" onClick={handleBack}>Volver</button>
        </div>
      </div>
    );
  }

  const backLabel = props.backLabel ?? 'Cotizaciones';

  return (
    <div
      className="m118-sent-scene"
      data-testid="sent-scene-118"
      data-sent-scene="118"
      style={styleVars}
    >
      <style>{SentQuoteEditorStyle118()}</style>
      <div className="m118-sent-top" data-testid="sent-scene-top">
        <button type="button" className="m118-back" data-testid="editor-back" onClick={handleBack}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 12H5m6-6-6 6 6 6" />
          </svg>
          {backLabel}
        </button>
        <button
          type="button"
          className="m118-kebab"
          data-testid="editor-menu"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          aria-label="Más acciones"
          onClick={handleMenuClick}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="5" r="1.3" fill="currentColor" />
            <circle cx="12" cy="12" r="1.3" fill="currentColor" />
            <circle cx="12" cy="19" r="1.3" fill="currentColor" />
          </svg>
        </button>
      </div>

      <div
        ref={hostRef}
        data-sent-readonly-host="true"
        onClickCapture={guardEditor}
        onChangeCapture={guardEditor}
        onInputCapture={guardEditor}
      >
        <EditorScreen117
          draft={displayDraft}
          night={effectiveNight}
          publicPhoto={displayDraft.options.find((option) => option.id === displayDraft.active)?.photo ?? null}
          publicPhotos={Object.fromEntries(displayDraft.options.map((option) => [option.id, option.photo]))}
          discountReadOnly
          {...(props.textScale !== undefined ? { textScale: props.textScale } : {})}
          {...(canBook !== undefined ? { canBook } : {})}
          onEvent={handleEditorEvent}
        />
      </div>

      <p className="m118-sent-sr" role="status" aria-live="polite" data-testid="sent-scene-notice">
        {notice}
      </p>

      <QuoteMotion118 kind="menu" allowExit={props.current()}>
        {menuOpen ? (
          <div
            className="m118-sent-menu-layer"
            role="presentation"
            onClick={(event) => {
              if (event.target === event.currentTarget) setMenuOpen(false);
            }}
          >
            <div
              className="m118-sent-menu"
              data-q118-motion="menu"
              role="dialog"
              aria-modal="true"
              aria-label="Opciones de la cotización enviada"
              data-testid="sent-scene-menu"
            >
              <div className="m118-sent-menu-head">
                <h2>Opciones de la cotización</h2>
                <button
                  type="button"
                  className="m118-sent-menu-close"
                  data-testid="sent-scene-menu-close"
                  onClick={() => setMenuOpen(false)}
                >
                  Cerrar
                </button>
              </div>
              <button
                type="button"
                data-testid="sent-scene-share"
                onClick={handleShareClick}
              >
                Volver a compartir
              </button>
              <button
                type="button"
                data-testid="sent-scene-answer"
                onClick={() => {
                  setMenuOpen(false);
                  setAnswerOpen(true);
                }}
              >
                Respuesta de la clienta
              </button>
            </div>
          </div>
        ) : null}
      </QuoteMotion118>

      <QuoteMotion118 kind="sheet" allowExit={props.current()}>
        {shareOpen && props.onShare === undefined ? (
          <ReviewQuote117
            {...props}
            close={(result) => {
              if (result === 'undo' || result === 'answered' || result === 'draft') {
                props.close(result);
                return;
              }
              setShareOpen(false);
            }}
          />
        ) : null}
      </QuoteMotion118>

      {answerOpen ? (
        <div className="m118-sent-answer-overlay" data-testid="sent-scene-answer-layer">
          <Answer117
            {...props}
            close={(result) => {
              if (result === 'sent') {
                setAnswerOpen(false);
                return;
              }
              props.close(result);
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
