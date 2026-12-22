// Hoja Añadir flores e insumos v1.18 en overlay web privado (W3).
// Usa datos reales de findSupplies117/ctx.data.supplies; exporta los mismos nombres que SupplyPicker117.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { kitHaptic } from '../platform/kitWeb';
import type { Binding117, Catalog117 } from '../quote/openEditor117';
import { findSupplies117, type Choice117 } from '../quote/pickSupply117';
import type { BouquetChoice117 } from '../quote/secondBouquet117';
import { formatMoney118, LineIcon118 } from './editorWeb118';
import { supply118Style } from './supply118Style';

type SupplyProps = {
  state: Binding117;
  ctx: Catalog117;
  night: boolean;
  textScale?: number;
  onPick: (choice: Choice117, qty: string) => boolean;
  onClose: () => void;
  onCreate: () => void;
  seasonLabel?: (id: string) => string | null;
};

type SecondProps = {
  state: Binding117;
  ctx: Catalog117;
  night: boolean;
  textScale?: number;
  onPick: (choice: BouquetChoice117) => boolean;
  onClose: () => void;
};

const CATEGORY_ORDER = ['Flores', 'Follaje y relleno', 'Envoltura', 'Bases y extras', 'Otros'] as const;

const COLOR_WORDS: Readonly<Record<string, { label: string; rank: number }>> = {
  roja: { label: 'Roja', rank: 1 }, rojo: { label: 'Rojo', rank: 1 },
  blanca: { label: 'Blanca', rank: 2 }, blanco: { label: 'Blanco', rank: 2 },
  rosa: { label: 'Rosa', rank: 3 },
  lila: { label: 'Lila', rank: 4 },
  naranja: { label: 'Naranja', rank: 5 },
  amarilla: { label: 'Amarilla', rank: 6 }, amarillo: { label: 'Amarillo', rank: 6 },
  morada: { label: 'Morada', rank: 7 }, morado: { label: 'Morado', rank: 7 },
  azul: { label: 'Azul', rank: 8 },
  verde: { label: 'Verde', rank: 9 },
  negra: { label: 'Negra', rank: 10 }, negro: { label: 'Negro', rank: 10 },
  beige: { label: 'Beige', rank: 11 },
  durazno: { label: 'Durazno', rank: 12 },
  vino: { label: 'Vino', rank: 13 },
  café: { label: 'Café', rank: 14 }, cafe: { label: 'Café', rank: 14 },
  dorada: { label: 'Dorada', rank: 15 }, dorado: { label: 'Dorado', rank: 15 },
};

function norm(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function splitName(name: string): { base: string; color: string | null } {
  const clean = name.trim();
  const tokens = clean.split(/\s+/).filter(Boolean);
  if (tokens.length < 2) return { base: clean, color: null };
  const last = tokens[tokens.length - 1] ?? '';
  const hit = COLOR_WORDS[norm(last)];
  if (!hit) return { base: clean, color: null };
  return { base: tokens.slice(0, -1).join(' '), color: hit.label };
}

function categoryOf(choice: Choice117, ctx: Catalog117, base: string): string {
  const supply = ctx.data.supplies.get(choice.id);
  if (supply && typeof supply.family === 'string' && supply.family.trim().length > 0) return supply.family.trim();
  const kind = norm(choice.kind);
  const unit = norm(choice.recipeUnit);
  if (kind === 'follaje') return 'Follaje y relleno';
  if (kind === 'flor' || kind === 'surtido') {
    if (unit === 'paquete' || unit === 'manojo') return 'Follaje y relleno';
    return 'Flores';
  }
  if (kind === 'insumo' || kind === 'adicional') {
    if (unit === 'pliego' || unit === 'metro' || unit === 'cuadro' || unit === 'rollo') return 'Envoltura';
    if (/papel|liston|cinta|tela|malla/i.test(norm(base))) return 'Envoltura';
    return 'Bases y extras';
  }
  return 'Otros';
}

function isMeasurement(label: string): boolean {
  return /^\d+(?:[.,]\d+)?\s*(cm|mm|m|metro|metros)$/i.test(label.trim());
}

function roundedUnitCents(packagePriceCents: number, unitsPerPackage: number): number {
  const units = unitsPerPackage > 0 ? unitsPerPackage : 1;
  const price = BigInt(packagePriceCents);
  const count = BigInt(units);
  return Number((BigInt(2) * price + count) / (BigInt(2) * count));
}

function groupShortMoney(cents: number): string {
  const rounded = Math.round(Number.isFinite(cents) ? cents : 0);
  const whole = Math.floor(rounded / 100);
  const fraction = rounded % 100;
  return `$${whole.toLocaleString('en-US')}${fraction ? '.' + String(fraction).padStart(2, '0') : ''}`;
}

function countLabel(value: number): string {
  const n = Math.round(value);
  return Number.isFinite(value) && Math.abs(value - n) < 1e-9 ? String(n) : String(value);
}

function presentationText(choice: Choice117): string {
  const parts: string[] = [];
  const label = typeof choice.presentationLabel === 'string' ? choice.presentationLabel.trim() : '';
  if (label.length > 0) parts.push(label);
  const size = typeof choice.presentationSize === 'string' ? choice.presentationSize.trim() : '';
  if (size.length > 0 && !parts.some((part) => part.includes(size))) parts.push(size);
  return parts.join(' · ');
}

function choicePending(choice: Choice117): boolean {
  return choice.pending === true || choice.presentationPending === true || choice.packagePriceCents === null || choice.unitsPerPackage === null;
}

function choiceDisabled(choice: Choice117): boolean {
  return choicePending(choice) || choice.disabled === true || choice.selectable === false;
}

function optionDetail(choice: Choice117, seasonLabel?: (id: string) => string | null): string {
  const presentation = presentationText(choice);
  const prefix = presentation.length > 0 ? `${presentation} · ` : '';
  if (choice.presentations && choice.presentations.length > 1) return 'Elige una presentación';
  if (choicePending(choice)) return `${prefix}Costo pendiente`;
  const packagePrice = choice.packagePriceCents as number;
  const units = choice.unitsPerPackage as number;
  const unit = roundedUnitCents(packagePrice, units);
  let detail = `${prefix}${groupShortMoney(unit)} / ${choice.recipeUnit}`;
  if (units > 1) detail += ` · ${groupShortMoney(packagePrice)} por paquete de ${countLabel(units)}`;
  if (choice.seasonApplied) {
    const end = seasonLabel ? seasonLabel(choice.id) : null;
    detail += typeof end === 'string' && end.trim().length > 0 ? ` · Temporada hasta ${end}` : ' · Temporada';
  }
  if (!choice.applyFactor) detail += ' · Se cobra a su precio';
  return detail;
}

function unitCentsOf(choice: Choice117): number | null {
  if (choicePending(choice)) return null;
  return roundedUnitCents(choice.packagePriceCents as number, choice.unitsPerPackage as number);
}

function colorLabelFor(ctx: Catalog117, supplyId: string, colorId: string | null | undefined): string | null {
  if (colorId == null) return null;
  const supply = ctx.data.supplies.get(supplyId);
  const hit = supply?.colors?.find((color) => color.id === colorId);
  return hit && typeof hit.label === 'string' && hit.label.trim().length > 0 ? hit.label.trim() : colorId;
}

type Variant = { choice: Choice117; name: string; color: string | null };
type PickerGroup =
  | { kind: 'variants'; key: string; category: string; base: string; variants: Variant[]; testID: string; ord: number }
  | { kind: 'presentations'; key: string; category: string; base: string; parent: Choice117; options: Choice117[]; testID: string; ord: number };

/* Orden de diseño conocido del canon; datos nuevos caen después en su orden real estable. */
const CANON_GROUP_ORDER: Readonly<Record<string, readonly string[]>> = {
  Flores: ['rosa', 'girasol', 'gerbera', 'lili'],
  'Follaje y relleno': ['nube', 'eucalipto'],
  Envoltura: ['papel coreano', 'pellon', 'liston'],
  'Bases y extras': ['caja redonda', 'chocolates'],
};

function groupChoices(listed: readonly Choice117[], ctx: Catalog117): PickerGroup[] {
  const map = new Map<string, Extract<PickerGroup, { kind: 'variants' }>>();
  const presentations: PickerGroup[] = [];
  let seq = 0;
  for (const choice of listed) {
    if (Array.isArray(choice.presentations) && choice.presentations.length > 1) {
      const split = splitName(choice.name);
      const options = choice.presentations;
      const category = categoryOf(options[0] ?? choice, ctx, split.base);
      presentations.push({
        kind: 'presentations',
        key: `pres:${choice.id}:${category}:${norm(split.base)}`,
        category,
        base: split.base,
        parent: choice,
        options,
        testID: `supply-row-${choice.id}`,
        ord: seq++,
      });
      continue;
    }
    const split = splitName(choice.name);
    const category = categoryOf(choice, ctx, split.base);
    const key = `var:${category}:${norm(split.base)}`;
    let group = map.get(key);
    if (!group) {
      group = { kind: 'variants', key, category, base: split.base, variants: [], testID: `supply-row-${choice.id}`, ord: seq++ };
      map.set(key, group);
    }
    if (!group.variants.some((variant) => variant.choice.id === choice.id)) {
      group.variants.push({ choice, name: choice.name, color: split.color });
    }
  }
  for (const group of map.values()) {
    group.variants.sort((a, b) => {
      const ra = a.color ? COLOR_WORDS[norm(a.color)]?.rank ?? 50 : 50;
      const rb = b.color ? COLOR_WORDS[norm(b.color)]?.rank ?? 50 : 50;
      if (ra !== rb) return ra - rb;
      return a.name.localeCompare(b.name, 'es');
    });
    group.testID = `supply-row-${group.variants[0]?.choice.id ?? ''}`;
  }
  const all = [...presentations, ...map.values()];
  const rankOf = (group: PickerGroup): number => {
    const list = CANON_GROUP_ORDER[group.category];
    if (!list) return -1;
    const at = list.indexOf(norm(group.base));
    return at >= 0 ? at : -1;
  };
  all.sort((a, b) => {
    const ca = CATEGORY_ORDER.indexOf(a.category as (typeof CATEGORY_ORDER)[number]);
    const cb = CATEGORY_ORDER.indexOf(b.category as (typeof CATEGORY_ORDER)[number]);
    const cd = (ca < 0 ? 99 : ca) - (cb < 0 ? 99 : cb);
    if (cd !== 0) return cd;
    const ra = rankOf(a), rb = rankOf(b);
    if (ra >= 0 && rb >= 0 && ra !== rb) return ra - rb;
    if (ra >= 0 && rb < 0) return -1;
    if (ra < 0 && rb >= 0) return 1;
    return a.ord - b.ord;
  });
  return all;
}

function groupColors(group: PickerGroup, ctx: Catalog117): { id: string; label: string }[] {
  const seen = new Map<string, string>();
  if (group.kind === 'variants') {
    for (const variant of group.variants) {
      if (variant.color) seen.set(variant.color, variant.color);
    }
  } else {
    for (const option of group.options) {
      const label = colorLabelFor(ctx, option.id, option.colorId);
      if (label && option.colorId) seen.set(option.colorId, label);
    }
  }
  return [...seen.entries()].map(([id, label]) => ({ id, label }));
}

function SearchIcon(): ReactNode {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="m15.5 15.5 4.2 4.2" />
    </svg>
  );
}

function ChevronIcon({ open }: { open: boolean }): ReactNode {
  return (
    <svg className={`i${open ? ' rot' : ''}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

function PlusIcon(): ReactNode {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function SupplyPicker117(props: SupplyProps) {
  const { state, ctx, night, onClose, onCreate, onPick, seasonLabel, textScale } = props;
  const scale = Number.isFinite(textScale) ? Math.min(2, Math.max(1, textScale ?? 1)) : 1;
  const [query, setQuery] = useState('');
  const [rejected, setRejected] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [variantPick, setVariantPick] = useState<Record<string, string>>({});
  const [colorPick, setColorPick] = useState<Record<string, string | null>>({});
  const guardRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<Element | null>(typeof document !== 'undefined' ? document.activeElement : null);
  const identityRef = useRef<{ scope: unknown; ctx: unknown; session: unknown } | null>(null);

  const session = state.pair.scope.session;
  const scope = state.pair.scope;
  let identity = identityRef.current;
  if (identity === null) {
    identity = { scope, ctx, session };
    identityRef.current = identity;
  }
  const bindingSame = identity.scope === scope && identity.ctx === ctx && Object.is(identity.session, session);
  const listed = bindingSame ? findSupplies117(state, ctx, scope, query) : null;
  const invalid = !bindingSame || listed === null;

  const closeOnce = useCallback(() => {
    if (guardRef.current) return;
    guardRef.current = true;
    onClose();
  }, [onClose]);

  const commitChoice = useCallback((choice: Choice117) => {
    if (guardRef.current) return;
    guardRef.current = true;
    if (onPick(choice, String(qty))) {
      onClose();
      return;
    }
    guardRef.current = false;
    const overLimit = state.pair.parts.some((part) =>
      part.id === choice.scope.option &&
      part.recipe.rows
        .filter((row) => row.line.materialId === choice.id)
        .reduce((total, row) => total + Number.parseFloat(String(row.line.qty).replace(',', '.')), 0) + qty > 9999,
    );
    setRejected(overLimit ? 'Escribe una cantidad menor que 10,000.' : 'Revisa los insumos');
    kitHaptic('error');
  }, [onPick, onClose, qty, state]);

  const commitCreate = useCallback(() => {
    if (guardRef.current) return;
    guardRef.current = true;
    onCreate?.();
    onClose();
  }, [onCreate, onClose]);

  useEffect(() => {
    if (!invalid) return;
    closeOnce();
  }, [invalid, closeOnce]);

  useEffect(() => {
    const trigger = triggerRef.current;
    searchRef.current?.focus();
    const doc = typeof document !== 'undefined' ? document : null;
    return () => {
      if (!doc) return;
      const target = trigger as HTMLElement | null;
      if (target && target.isConnected && !doc.activeElement?.closest('[role="dialog"]') && typeof target.focus === 'function') {
        try { target.focus(); } catch { /* sin foco previo */ }
      }
    };
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const doc = document;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (dialogRef.current?.closest('[inert]')) return;
      if (event.key === 'Escape' || event.key === 'Esc') {
        if (!dialogRef.current) return;
        event.preventDefault();
        event.stopPropagation();
        closeOnce();
        return;
      }
      if (event.key !== 'Tab') return;
      const root = dialogRef.current;
      if (!root) return;
      const active = doc.activeElement as HTMLElement | null;
      if (!active || !root.contains(active)) return;
      const candidates = Array.from(root.querySelectorAll<HTMLElement>('button, [role="button"], input, select, textarea, a[href], [tabindex]'))
        .filter((el) => {
          if (el.tabIndex < 0) return false;
          if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return false;
          if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
          const style = doc.defaultView?.getComputedStyle(el);
          if (style && (style.display === 'none' || style.visibility === 'hidden')) return false;
          return el.getClientRects().length > 0;
        });
      if (candidates.length === 0) return;
      event.preventDefault();
      event.stopPropagation();
      const current = candidates.indexOf(active);
      const next = event.shiftKey
        ? candidates[(current <= 0 ? candidates.length : current) - 1]
        : candidates[(current + 1) % candidates.length];
      next?.focus();
    };
    doc.addEventListener('keydown', onKeyDown, true);
    return () => doc.removeEventListener('keydown', onKeyDown, true);
  }, [closeOnce]);

  const groups = useMemo(() => (listed === null ? [] : groupChoices(listed, ctx)), [listed, ctx]);

  if (invalid || listed === null) return null;

  const rootStyle = {
    ['--m118-t' as string]: String(scale),
    ['--m118-td' as string]: String(scale),
  } as CSSProperties;

  const renderMoney = (cents: number | null) => (cents === null ? <span className="w-gold strong">Falta el costo</span> : <>{formatMoney118(cents)}</>);

  const groupSummary = (group: PickerGroup): ReactNode => {
    const colors = group.kind === 'variants'
      ? group.variants.map((variant) => variant.color).filter((color): color is string => color !== null)
      : groupColors(group, ctx).map((color) => color.label);
    const units: number[] = [];
    let recipeUnit = '';
    if (group.kind === 'variants') {
      for (const variant of group.variants) {
        const unit = unitCentsOf(variant.choice);
        if (unit !== null) units.push(unit);
        if (!recipeUnit) recipeUnit = variant.choice.recipeUnit;
      }
    } else {
      for (const option of group.options) {
        const unit = unitCentsOf(option);
        if (unit !== null) units.push(unit);
        if (!recipeUnit) recipeUnit = option.recipeUnit;
      }
    }
    const price = units.length > 0
      ? <>desde {formatMoney118(Math.min(...units))} / {recipeUnit}</>
      : <span className="w-gold strong">Falta el costo</span>;
    return <>{colors.length > 0 ? `${colors.join(' · ')} · ` : ''}{price}</>;
  };

  const addControls = (choice: Choice117 | undefined, unit: string, why?: string): ReactNode => {
    const step = unit === 'metro' ? 0.5 : 1;
    const word = qty === 1 ? unit : `${unit}s`;
    return (
      <div className="mrow">
        <span className="mp-step" role="group" aria-label="Cantidad">
          <button type="button" aria-label="Reducir cantidad" data-testid="supply-qty-less"
            disabled={qty <= step} onClick={() => setQty(value => Math.max(step, value - step))}>−</button>
          <output data-testid="supply-qty" aria-live="polite" aria-atomic="true">{qty}</output>
          <button type="button" aria-label="Aumentar cantidad" data-testid="supply-qty-more"
            disabled={qty >= 9999} onClick={() => setQty(value => Math.min(9999, value + step))}>+</button>
        </span>
        <span className="small">{word}</span>
        <button
          type="button" className="fill" data-testid="supply-add" data-k="mp-add"
          disabled={!choice || choiceDisabled(choice)} aria-describedby={why}
          onClick={() => { if (choice) commitChoice(choice); }}
        >
          Añadir
        </button>
      </div>
    );
  };

  const renderPanel = (group: PickerGroup): ReactNode => {
    if (group.kind === 'presentations') {
      const colors = groupColors(group, ctx);
      const selectedColor = colorPick[group.key] ?? null;
      const visible = selectedColor === null
        ? group.options
        : group.options.filter((option) => option.colorId === selectedColor);
      const labels = colors.map((color) => color.label);
      const useMeasure = labels.length > 0 && labels.every(isMeasurement);
      const selected = visible.find(option => option.presentationId === variantPick[group.key])
        ?? (visible.length === 1 ? visible[0] : undefined);
      const missingColor = colors.length > 0 && selectedColor === null;
      const why = `mp-why-${group.parent.id}`;
      return (
        <div className="mpanel" id={`mp-${group.parent.id}`}>
          {colors.length > 0 ? (
            <>
              <p className="lbl2" id={`mv-l-${group.parent.id}`}>{useMeasure ? 'Medida' : 'Color'}</p>
              <div className="segm" role="radiogroup" aria-label={useMeasure ? 'Medida' : 'Color'} aria-labelledby={`mv-l-${group.parent.id}`}>
                {colors.map((color) => {
                  const checked = selectedColor === color.id;
                  return (
                    <button
                      key={color.id}
                      type="button"
                      role="radio"
                      aria-checked={checked}
                      tabIndex={checked || (selectedColor === null && colors[0]?.id === color.id) ? 0 : -1}
                      data-testid={`supply-color-${group.parent.id}-${color.id}`}
                      data-k={`mp-vr-${color.label}`}
                      onClick={() => {
                        setColorPick((current) => ({ ...current, [group.key]: current[group.key] === color.id ? null : color.id }));
                        setRejected(null);
                      }}
                    >
                      <span className="w">{color.label}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : null}
          <div className="picks" role="radiogroup" aria-label="Cómo lo compras">
            {visible.map((option) => {
              const disabled = choiceDisabled(option);
              const label = presentationText(option) || option.name;
              const detail = optionDetail(option, seasonLabel);
              return (
                <button
                  key={`${option.id}-${option.presentationId ?? 'base'}`}
                  type="button"
                  className="pick"
                  role="radio"
                      aria-checked={selected === option}
                  aria-label={`${label} ${detail}`}
                  aria-disabled={disabled ? 'true' : undefined}
                  disabled={disabled}
                  data-testid={`supply-presentation-${option.id}-${option.presentationId ?? 'base'}`}
                  data-k={`mp-pres-${option.presentationId ?? 'base'}`}
                  onClick={() => {
                    if (disabled) return;
                    setVariantPick(current => ({ ...current, [group.key]: option.presentationId ?? 'base' }));
                    setRejected(null);
                  }}
                  style={disabled ? { opacity: 0.55, cursor: 'not-allowed' } : undefined}
                >
                  <span className="grow">
                    <span className="strong">{label}</span>
                    <span className="small">{detail}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {addControls(missingColor ? undefined : selected, selected?.recipeUnit ?? group.parent.recipeUnit, missingColor ? why : undefined)}
          {missingColor ? <p className="mp-why" id={why}>Elige {useMeasure ? 'la medida' : 'el color'}.</p> : null}
        </div>
      );
    }

    const colors = groupColors(group, ctx);
    const labels = colors.map((color) => color.label);
    const useMeasure = labels.length > 0 && labels.every(isMeasurement);
    const selectedId = variantPick[group.key] ?? null;
    const selected = selectedId === null ? undefined : group.variants.find((variant) => variant.choice.id === selectedId);
    const current = selected ?? group.variants[0];
    const unit = current ? unitCentsOf(current.choice) : null;
    const requiresColor = group.variants.length > 1 && group.variants.some((variant) => variant.color !== null);
    return (
      <div className="mpanel" id={`mp-${group.variants[0]?.choice.id ?? ''}`}>
        {group.variants.length > 1 ? (
          <>
            <p className="lbl2" id={`mv-l-${group.variants[0]?.choice.id ?? ''}`}>{useMeasure ? 'Medida' : requiresColor ? 'Color' : 'Opción'}</p>
            <div className="segm" role="radiogroup" aria-label={useMeasure ? 'Medida' : requiresColor ? 'Color' : 'Opción'} aria-labelledby={`mv-l-${group.variants[0]?.choice.id ?? ''}`}>
              {group.variants.map((variant, index) => {
                const checked = selectedId === variant.choice.id;
                const text = variant.color ?? variant.choice.presentationLabel ?? variant.name;
                return (
                  <button
                    key={variant.choice.id}
                    type="button"
                    role="radio"
                    aria-checked={checked}
                    tabIndex={checked || (selectedId === null && index === 0) ? 0 : -1}
                    data-testid={`supply-color-${variant.choice.id}`}
                    data-k={`mp-vr-${text}`}
                    onClick={() => {
                      setVariantPick((stateNow) => ({ ...stateNow, [group.key]: variant.choice.id }));
                      setRejected(null);
                    }}
                  >
                    <span className="w">{text}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : null}
        <p className="mp-unit">{unit === null ? 'Sin costo todavía: al añadirlo, ponlo en la receta.' : `${formatMoney118(unit)} por ${current?.choice.recipeUnit ?? ''}`}</p>
        {addControls(requiresColor && !selected ? undefined : current?.choice, current?.choice.recipeUnit ?? '',
          requiresColor && !selected ? `mp-why-${group.variants[0]?.choice.id ?? ''}` : undefined)}
        {requiresColor && !selected ? <p className="mp-why" id={`mp-why-${group.variants[0]?.choice.id ?? ''}`}>Elige {useMeasure ? 'la medida' : 'el color'}.</p> : null}
      </div>
    );
  };

  const renderGroups = (): ReactNode => {
    if (groups.length === 0) {
      return (
        <div className="supply-empty" data-testid="supply-empty">
          <p>
            {query.trim().length > 0
              ? `No encontré «${query.trim()}». Revisa cómo se escribe o búscalo por su familia (flores, envoltura).`
              : 'No hay flores e insumos en el catálogo.'}
          </p>
          <button type="button" className="link create-link" data-testid="supply-create-empty" onClick={commitCreate}>Añadir insumo</button>
        </div>
      );
    }
    const out: ReactNode[] = [];
    let lastCategory = '';
    for (const group of groups) {
      if (group.category !== lastCategory) {
        lastCategory = group.category;
        out.push(<h3 key={`cat-${group.category}`} className="small strong lbl3">{group.category}</h3>);
      }
      const open = expanded === group.key;
      const primary = group.kind === 'variants' ? group.variants[0]?.choice : group.parent;
      if (!primary) continue;
      const rowLabel = group.base;
      out.push(
        <button
          key={`row-${group.key}`}
          type="button"
          className="opt"
          data-testid={group.testID}
          data-k={`mp-${primary.id}`}
          aria-expanded={open}
          aria-controls={open ? `mp-${primary.id}` : undefined}
          onClick={() => {
            setExpanded((current) => current === group.key ? null : group.key);
            setQty(1);
            setRejected(null);
          }}
        >
          <LineIcon118 name={group.base} />
          <span className="grow">
            <span style={{ display: 'block' }}>{rowLabel}</span>
            <span className="small">{groupSummary(group)}</span>
            {group.kind === 'variants' ? (
              <span className="sr">{group.variants.map((variant) => `${variant.name} ${optionDetail(variant.choice, seasonLabel)}`).join(' · ')}</span>
            ) : (
              <span className="sr">{group.options.map((option) => `${option.name} ${optionDetail(option, seasonLabel)}`).join(' · ')}</span>
            )}
          </span>
          <ChevronIcon open={open} />
        </button>,
      );
      if (open) out.push(<div key={`panel-${group.key}`}>{renderPanel(group)}</div>);
    }
    return out;
  };

  return (
    <div className="m118-supply" data-night={night ? 'true' : 'false'} style={rootStyle}>
      <style>{supply118Style}</style>
      <div className="scrim" data-q118-motion="veil" aria-hidden="true" onClick={closeOnce} />
      <div
        ref={dialogRef}
        className="sheet clsheet tb-sh"
        data-q118-motion="sheet"
        data-sheet="mats"
        role="dialog"
        aria-modal="true"
        aria-label="Flores e insumos"
        data-testid="supply-dialog"
        tabIndex={-1}
      >
        <div className="grab" aria-hidden="true" />
        <div className="clhead">
          <div className="sh">
            <h2 className="h2" id="sh-t" tabIndex={-1} data-k="sh-t">Añadir flores e insumos</h2>
            <button
              ref={closeRef}
              type="button"
              className="link"
              data-testid="supply-close"
              data-k="close"
              aria-label="Cerrar"
              onClick={closeOnce}
            >
              Cerrar
            </button>
          </div>
          <label className="search">
            <span className="sr">Buscar flor o insumo</span>
            <SearchIcon />
            <input
              ref={searchRef}
              type="search"
              data-testid="supply-search"
              data-k="mp-q"
              placeholder="Flor, color o insumo"
              autoComplete="off"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setRejected(null);
              }}
            />
          </label>
          {rejected !== null ? (
            <p className="supply-alert" role="alert" data-testid="supply-rejected">{rejected}</p>
          ) : null}
        </div>
        <div className="list" id="clist">
          {renderGroups()}
          <button type="button" className="create-end" data-testid="supply-create" onClick={commitCreate}>
            <PlusIcon />
            <span>Nueva flor o insumo</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* Preserva la hoja «Elige otra opción» fuera del editor: el componente nativo sigue siendo el dueño. */
// @ts-ignore require explícito al .tsx base para no resolver este .web.tsx otra vez.
const NativePicker = require('./SupplyPicker117.tsx') as { SecondPicker117: (props: SecondProps) => ReactNode };
export function SecondPicker117(props: SecondProps) {
  return <NativePicker.SecondPicker117 {...props} />;
}
