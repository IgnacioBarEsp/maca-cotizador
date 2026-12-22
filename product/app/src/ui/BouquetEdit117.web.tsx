import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';
import { beginBouquet117, bouquetInput117 } from '../catalog/bouquetForm117';
import type { BouquetForm117, EditSize117 } from '../catalog/bouquetForm117';
import type { BouquetPort117 } from '../catalog/bouquetTypes117';
import type { MaterialRecord, ModelInput } from '../catalog/repository';
import type { Model, RecipeLine, Variant } from '../../../shared/src/domain/catalog';
import { fromModel117, pricedSize117 } from '../../../shared/src/domain/bouquet-size117';
import { answerStyle117 } from './answerStyle117';
import { clientStyle117 } from './clientStyle117';
import { materialStyle117 } from './materialStyle117';
import { catalogoV118Style } from './catalogoV118Style';
import { usePresentationView117 } from './usePresentationView117';
import { BouquetPhotoV118 } from './BouquetPhotoV118';
import { BouquetSizeDrawing118, EyeGlyph118 } from './BouquetSizeDrawing118';
import { MaterialIcon118, kindKey118, kindLabel118, KIND_ORDER_118 } from './MaterialGlyph118';
import {
  isPendingPresentation,
  isValidPresentation,
  MAX_UNITS_PER_PACKAGE,
  type MaterialPresentation,
} from '../../../shared/src/domain/material-presentations';

type SizeDialog117 = { mode: 'add' | 'rename'; value: string; error: string };
type Undo117 = { form: BouquetForm117; idx: number };
type PresentationView117 = {
  id: string;
  label: string;
  pending: boolean;
  selectable: boolean;
  cost: string;
  colorId: string | null;
};
type MaterialChoice117 =
  | { material: MaterialRecord; mode: 'base'; options: PresentationView117[] }
  | { material: MaterialRecord; mode: 'single'; options: PresentationView117[] }
  | { material: MaterialRecord; mode: 'pending'; options: PresentationView117[] }
  | { material: MaterialRecord; mode: 'multiple'; options: PresentationView117[] };
type PanelOption118 = {
  key: string;
  material: MaterialRecord;
  presentationId: string | null;
  label: string;
  detail: string;
  pending: boolean;
  selectable: boolean;
};
type PanelGroup118 = {
  key: string;
  family: string;
  kind: string;
  materialIds: Set<string>;
  materialNames: string[];
  options: PanelOption118[];
};
type LastAdded118 = { materialId: string; presentationId: string | null };

const extraCss117 = `
.answer117, .answer117 *{box-sizing:border-box}
.answer117{overflow-x:hidden}
.answer117 .wrap,.answer117 .panel,.answer117 .stack,.answer117 .clientForm{min-width:0}
.answer117 .head{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.answer117 .link{border:0;background:transparent;color:#183e76;font-size:.92rem;line-height:1.2;text-decoration:underline;text-underline-offset:2px;min-height:48px;min-width:48px;padding:0 6px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.answer117 .link.red{color:#a53235}
.answer117 button,.answer117 .link{min-height:48px;min-width:48px}
.answer117 .btn.tint{background:#edf3fa;color:#183e76;border-color:#edf3fa}
.answer117 .actions{position:sticky;bottom:0;z-index:5;display:flex;gap:10px;align-items:center;justify-content:flex-end;flex-wrap:wrap;padding:10px 0;background:#fff;border-top:1px solid rgba(0,0,0,.1)}
.answer117 .actions .link{margin-right:auto}
@media(max-width:850px){.answer117 .actions{position:static;background:transparent;border-top:0;padding:14px 0 0;justify-content:stretch}.answer117 .actions .btn{flex:1 1 140px}.answer117 .actions .link{margin-right:0;flex:1 1 100%}}
.answer117 .clientForm label,.answer117 .beSheet label{min-height:48px}
.answer117 .clientForm input:not([type='checkbox']),.answer117 .clientForm select{min-height:48px;max-width:100%;box-sizing:border-box}
.answer117 .beLineInfo,.answer117 .beQtyWrap,.answer117 .beMeasure{display:grid;gap:2px;min-width:0}
.answer117 .beLineInfo strong{overflow-wrap:anywhere}
.answer117 .beStepper{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.answer117 .beStepper .btn{min-width:48px;min-height:48px;padding:0;display:inline-flex;align-items:center;justify-content:center}
.answer117 .beThumb{width:100%;aspect-ratio:4/3;border-radius:14px;overflow:hidden;display:grid;place-items:center;background:#edf3fa;color:#425267;border:1px solid #dddedc;min-width:0}
.answer117 .beThumb img{width:100%;height:100%;object-fit:cover}
.answer117 .beThumb span{font-size:.92rem;color:#425267}
.answer117 .beChoices{display:grid;gap:8px;max-height:50vh;overflow:auto}
.answer117 .beError{min-height:20px;color:#a53235}
.answer117 .beSheet{border:0;border-radius:16px;padding:0;width:min(92vw,440px);max-width:calc(100vw - 24px);box-shadow:0 20px 60px rgba(0,0,0,.25);box-sizing:border-box}
.answer117 .beSheet::backdrop{background:rgba(0,0,0,.45)}
.answer117 .beSheet .sheetBody{padding:20px;display:grid;gap:12px;min-width:0}
.answer117 .beSheet .sheetActions{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}
.ck118.k18-overlay118{position:fixed;inset:0;z-index:1200;min-height:0;background:transparent;pointer-events:none}
.ck118.k18-overlay118>.k18-panel{pointer-events:auto}
.ck118 .k18-izq{min-width:0}
.ck118 .k8-edit{display:grid;gap:16px;min-width:0}
.ck118 .actions{position:sticky;bottom:0;z-index:5;background:var(--k-bg);border-top:1px solid var(--k-rule);padding:10px 0 max(10px,env(safe-area-inset-bottom))}
.ck118 .clientDialog{background:var(--k-raised);color:var(--k-ink);border:1px solid var(--k-rule)}
.ck118 .k8-edit .k18-head-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px 14px}
.ck118 .k8-edit .k18-head-row h1{flex:1 1 100%}
.ck118 .k18-ayuda{font-size:.9rem;color:var(--k-dim)}
.ck118 .k18-tams-s{display:grid;gap:10px}
.ck118 .k18-tams-s .k2-grp{margin-top:0}
.ck118 .k18-acc{display:flex;flex-wrap:wrap;gap:2px 14px;align-items:center}
.ck118 .k18-ab{appearance:none;border:0;background:none;padding:0;min-height:48px;min-width:48px;display:inline-flex;align-items:center;gap:6px;color:var(--k-link);font:inherit;font-weight:600;text-decoration:underline;text-underline-offset:3px}
.ck118 .k18-ab.k18-rojo{color:var(--k-red)}
.ck118 .k18-ic{width:1.1rem;height:1.1rem;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.ck118 .k18-escribe{align-content:start;justify-items:stretch;text-align:left;gap:6px;padding:10px;cursor:default}
.ck118 .k18-escribe .k18-campo{display:grid;gap:4px;font-size:.86rem;color:var(--k-dim);font-weight:600}
.ck118 .k18-escribe .k18-dos{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.ck118 .k18-nuevo{border-style:dashed}
.ck118 .k18-panel .k18-ph{display:grid;gap:8px}
.ck118 .k18-panel .k18-ph h2{font-size:1.4rem}
.ck118 .k18-panel .k18-q input{border:0!important;background:none!important;padding:8px 0!important;box-shadow:none!important}
.ck118 .k18-panel .k18-pl .k2-grp{font:500 1.2rem/1.2 "Libre Caslon Text",Caslon,Georgia,serif;margin:12px 0 4px}
.ck118 .k18-panel .k18-pl .k18-nueva{margin-top:10px}
.ck118 .k18-panel .k18-panel-foot{flex-wrap:wrap}
.ck118 .k18-panel .k18-panel-foot .k18-ult{flex:1 1 100%;min-height:48px}
.ck118 .k18-panel .k18-panel-foot .ck-btn{min-width:7rem}
@media(max-width:850px){
  .ck118 .k18-panel{height:100dvh;max-height:100dvh}
  .ck118 .k18-panel-foot{padding-bottom:max(12px,env(safe-area-inset-bottom));flex:none}
}
.ck118 .k18-fam-h .ico{width:2rem;height:2rem;flex:none}
.ck118 .k18-it .k2-name{font-size:1rem}
.ck118 .k18-it .ico{width:2.1rem;height:2.1rem;flex:none}
.ck118 .k18-tam-mas .k18-mas{width:2.2rem;height:2.2rem;border-radius:50%;border:1.5px solid currentColor;display:grid;place-items:center;font-size:1.4rem;line-height:1}
@media(max-width:560px){.ck118 .k18-libreta .beRow{grid-template-columns:minmax(0,1fr)}}
`;

function presentationsOf117(material: unknown): MaterialPresentation[] {
  if (material === null || material === undefined) return [];
  const raw = (material as { presentations?: unknown }).presentations;
  return Array.isArray(raw) ? (raw as MaterialPresentation[]) : [];
}

function colorsOf117(material: unknown): { id: string; label?: string; active: boolean }[] {
  if (material === null || material === undefined) return [];
  const raw = (material as { colors?: unknown }).colors;
  return Array.isArray(raw)
    ? (raw as { id: string; label?: string; active: boolean }[])
    : [];
}

function presentationLabel117(
  material: unknown,
  presentation: MaterialPresentation,
  includeColor = false,
): string {
  const base = typeof presentation.label === 'string' ? presentation.label.trim() : '';
  const label = base.length > 0 ? base : presentation.id;
  const parts = [label];
  const size = typeof presentation.size === 'string' ? presentation.size.trim() : '';
  if (size.length > 0 && !label.includes(size)) {
    parts.push(size);
  }
  if (includeColor && presentation.colorId != null) {
    const color = colorsOf117(material).find(entry => entry && entry.id === presentation.colorId);
    const colorLabel = color && typeof color.label === 'string' ? color.label.trim() : '';
    if (colorLabel.length > 0 && !label.includes(colorLabel) && !parts.includes(colorLabel)) {
      parts.push(colorLabel);
    }
  }
  return parts.join(' · ');
}

function visiblePresentation117(
  material: unknown,
  presentation: MaterialPresentation,
): boolean {
  if (!presentation || presentation.active !== true) return false;
  if (
    presentation.colorId != null &&
    !colorsOf117(material).some(
      color => color && color.id === presentation.colorId && color.active === true,
    )
  ) {
    return false;
  }
  if (isValidPresentation(presentation)) return true;
  return (
    isPendingPresentation(presentation) &&
    Number.isSafeInteger(presentation.unitsPerPackage) &&
    presentation.unitsPerPackage >= 1 &&
    presentation.unitsPerPackage <= MAX_UNITS_PER_PACKAGE
  );
}

function normalize117(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function matchesComposite117(
  parts: readonly (string | null | undefined)[],
  query: string,
): boolean {
  const tokens = normalize117(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = normalize117(
    parts.filter((part): part is string => typeof part === 'string').join(' '),
  );
  return tokens.every(token => haystack.includes(token));
}

function groupThousands117(integerText: string): string {
  return integerText.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatMoney117(cents: number): string {
  const rounded = Math.round(cents);
  const whole = Math.floor(rounded / 100);
  const fraction = rounded % 100;
  const wholeText = groupThousands117(String(whole));
  return fraction === 0 ? `$${wholeText}` : `$${wholeText}.${String(fraction).padStart(2, '0')}`;
}

function roundedUnitCents117(packagePriceCents: number, unitsPerPackage: number): number {
  const units = unitsPerPackage > 0 ? unitsPerPackage : 1;
  const price = BigInt(packagePriceCents);
  const count = BigInt(units);
  return Number((BigInt(2) * price + count) / (BigInt(2) * count));
}

function costOfPresentation117(
  material: { recipeUnit: string },
  presentation: MaterialPresentation,
): string {
  if (presentation.packagePriceCents === null || !isValidPresentation(presentation)) {
    return 'Costo pendiente';
  }
  const unitCents = roundedUnitCents117(
    presentation.packagePriceCents,
    presentation.unitsPerPackage,
  );
  return `${formatMoney117(unitCents)} / ${presentation.recipeUnit ?? material.recipeUnit}`;
}

function cloneRecipe117(recipe: readonly RecipeLine[]): RecipeLine[] {
  return recipe.map(l => ({ ...l, alternatives: [...l.alternatives] }));
}

function cloneForm117(form: BouquetForm117): BouquetForm117 {
  return {
    name: form.name,
    photoKey: form.photoKey,
    sizes: form.sizes.map(s => ({ ...s, recipe: cloneRecipe117(s.recipe) })),
  };
}

function qtyText117(raw: string): string | null {
  const t = raw.replace(',', '.');
  return /^\d*(?:\.\d{0,3})?$/.test(t) ? t : null;
}

function formatQty117(n: number): string {
  return String(Math.round(n * 1000) / 1000);
}

function Sheet117({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open) {
      if (!d.open) d.showModal();
    } else if (d.open) {
      d.close();
    }
  }, [open]);
  return (
    <dialog ref={ref} className="beSheet" aria-label={title} onClose={onClose} onCancel={onClose}>
      {open ? <div className="sheetBody"><h2>{title}</h2>{children}</div> : null}
    </dialog>
  );
}

function PanelHost118({ portal, children }: { portal: boolean; children: ReactNode }) {
  if (!portal || typeof document === 'undefined') return <>{children}</>;
  try {
    const reactDom = require('react-dom') as {
      createPortal?: (node: ReactNode, container: Element) => ReactNode;
    };
    if (typeof reactDom.createPortal === 'function') {
      return <>{reactDom.createPortal(<div className="ck118 k18-overlay118">{children}</div>, document.body)}</>;
    }
  } catch {
    // SSR or non-web bundle: keep the panel in place.
  }
  return <>{children}</>;
}

export function BouquetEdit117({ port, base, sizeId, close, saved }: {
  port: BouquetPort117;
  base: import('../catalog/repository').ModelRecord;
  sizeId: string | null;
  close: () => void;
  saved: (id: string, sizeId: string | null) => void;
}) {
  const [initialForm] = useState<BouquetForm117 | null>(() => {
    try {
      return beginBouquet117(base);
    } catch {
      return null;
    }
  });
  if (initialForm === null) {
    return (
      <div className="answer117 people117 stock117 ck118">
        <div className="panel stack">
          <p role="alert">Este ramo tiene cantidades que no se pueden editar aquí. Tu receta sigue guardada.</p>
          <button type="button" onClick={close}>Volver</button>
        </div>
      </div>
    );
  }
  return <BouquetEdit117Inner port={port} base={base} sizeId={sizeId} close={close} saved={saved} initialForm={initialForm} />;
}

function BouquetEdit117Inner({ port, base, sizeId, close, saved, initialForm }: {
  port: BouquetPort117;
  base: import('../catalog/repository').ModelRecord;
  sizeId: string | null;
  close: () => void;
  saved: (id: string, sizeId: string | null) => void;
  initialForm: BouquetForm117;
}) {
  const view = usePresentationView117();
  const { width } = useWindowDimensions();
  const mobilePanel118 = width <= 850;
  const [form, setForm] = useState<BouquetForm117>(initialForm);
  const [activeIdx, setActiveIdx] = useState<number>(() => sizeId === null ? 0 : Math.max(0, form.sizes.findIndex(s => s.id === sizeId)));
  const [undo, setUndo] = useState<Undo117 | null>(null);
  const [inlineSize, setInlineSize] = useState<SizeDialog117 | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [lastAdded, setLastAdded] = useState<LastAdded118 | null>(null);
  const [addedIds, setAddedIds] = useState<string[]>([]);
  const [glowIds, setGlowIds] = useState<string[]>([]);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const photoBusyRef = useRef(false);
  const savingRef = useRef(false);
  const addTriggerRef = useRef<HTMLButtonElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const wasAddOpenRef = useRef(false);
  const wasConfirmRef = useRef(false);
  const discardTriggerRef = useRef<HTMLElement | null>(null);

  const requestDiscard = () => {
    if (busy) return;
    discardTriggerRef.current = typeof document !== 'undefined' ? (document.activeElement as HTMLElement | null) : null;
    setConfirmDiscard(true);
  };

  useLayoutEffect(() => {
    const leave = port.leaveRef;
    if (!leave) return;
    leave.current = () => {
      if (!savingRef.current) {
        discardTriggerRef.current = null;
        setConfirmDiscard(true);
      }
    };
    return () => {
      leave.current = null;
    };
  }, [port.leaveRef]);

  useEffect(() => {
    if (confirmDiscard) {
      wasConfirmRef.current = true;
    } else if (wasConfirmRef.current) {
      wasConfirmRef.current = false;
      discardTriggerRef.current?.focus?.({ preventScroll: true });
    }
  }, [confirmDiscard]);

  const active = form.sizes[activeIdx] ?? form.sizes[0];
  const recipe = active?.recipe ?? [];
  const materialName = (id: string) => port.items.find(m => m.id === id)?.name ?? id;

  useEffect(() => {
    let alive = true;
    const key = form.photoKey;
    if (!key) {
      setPhotoSrc(null);
      return;
    }
    setPhotoSrc(null);
    port.photos.preview(key).then(url => { if (alive) setPhotoSrc(url); }).catch(() => { if (alive) setPhotoSrc(null); });
    return () => { alive = false; };
  }, [form.photoKey, port.photos]);

  useEffect(() => {
    if (addOpen) {
      wasAddOpenRef.current = true;
      const timer = setTimeout(() => {
        searchRef.current?.focus({ preventScroll: true });
      }, 30);
      return () => clearTimeout(timer);
    }
    if (wasAddOpenRef.current) {
      wasAddOpenRef.current = false;
      addTriggerRef.current?.focus?.({ preventScroll: true });
      if (glowIds.length > 0 && typeof document !== 'undefined') {
        const first = glowIds[0];
        const rows = Array.from(document.querySelectorAll<HTMLElement>('[data-k8l]'));
        const row = rows.find((node) => node.getAttribute('data-k8l') === first);
        if (row && typeof row.scrollIntoView === 'function') {
          row.scrollIntoView({ block: 'nearest' });
        }
      }
    }
    return undefined;
  }, [addOpen, glowIds]);

  async function changePhoto() {
    if (photoBusyRef.current) return;
    photoBusyRef.current = true;
    setPhotoBusy(true);
    setError('');
    try {
      const res = await port.photos.pick();
      if ('cancelled' in res) return;
      if ('image' in res) {
        const key = port.photos.stage(res.image);
        setUndo(null);
        setForm(prev => ({ ...prev, photoKey: key }));
      } else {
        setError('No se pudo cambiar la foto. Intenta de nuevo.');
      }
    } catch {
      setError('No se pudo cambiar la foto. Intenta de nuevo.');
    } finally {
      photoBusyRef.current = false;
      setPhotoBusy(false);
    }
  }

  function patchLine(index: number, patch: (line: RecipeLine) => RecipeLine) {
    if (!active || !active.recipe[index]) return;
    const sizes = form.sizes.map((s, si) =>
      si === activeIdx ? { ...s, recipe: s.recipe.map((l, li) => li === index ? patch(l) : l) } : s,
    );
    setUndo(null);
    setForm({ ...form, sizes });
    setError('');
  }

  function stepLine(index: number, dir: 1 | -1) {
    if (!active) return;
    const line = active.recipe[index];
    if (!line) return;
    const n = Number(line.qty.replace(',', '.'));
    const baseQty = Number.isFinite(n) ? n : 0;
    const next = Math.round((baseQty + dir) * 1000) / 1000;
    if (next > 0) {
      patchLine(index, l => ({ ...l, qty: formatQty117(next) }));
      return;
    }
    const sizes = form.sizes.map((s, si) =>
      si === activeIdx ? { ...s, recipe: s.recipe.filter((_, li) => li !== index) } : s,
    );
    setUndo({ form: cloneForm117(form), idx: activeIdx });
    setForm({ ...form, sizes });
    setError('');
  }

  function dropSize() {
    if (!active || form.sizes.length <= 1) return;
    const sizes = form.sizes
      .filter((_, i) => i !== activeIdx)
      .map((s, i) => i === 0 ? { ...s, id: null } : s);
    if (sizes.every((size) => size.hidden === true)) {
      setError('Siempre queda una talla a la venta.');
      return;
    }
    const nextIdx = Math.max(0, Math.min(activeIdx, sizes.length - 1));
    setUndo({ form: cloneForm117(form), idx: activeIdx });
    setForm({ ...form, sizes });
    setActiveIdx(nextIdx);
    setInlineSize(null);
    setError('');
  }

  function toggleHiddenSize() {
    if (!active) return;
    const visibleCount = form.sizes.filter((size) => size.hidden !== true).length;
    if (active.hidden !== true && visibleCount <= 1) {
      setError('Siempre queda una talla a la venta.');
      return;
    }
    const nextHidden = active.hidden !== true;
    setUndo({ form: cloneForm117(form), idx: activeIdx });
    const sizes = form.sizes.map((s, i) =>
      i === activeIdx ? { ...s, hidden: nextHidden } : s,
    );
    setForm({ ...form, sizes });
    setError('');
  }

  function undoLast() {
    if (!undo) return;
    const next = cloneForm117(undo.form);
    setForm(next);
    setActiveIdx(Math.max(0, Math.min(undo.idx, next.sizes.length - 1)));
    setUndo(null);
    setError('');
  }

  function applySize() {
    const d = inlineSize;
    if (!d) return;
    const label = d.value.trim();
    if (!label) {
      setInlineSize({ ...d, error: 'Escribe un nombre para el tamaño.' });
      return;
    }
    if (d.mode === 'add') {
      if (!active) return;
      const next: EditSize117 = { id: port.newId(), label, recipe: cloneRecipe117(active.recipe) };
      const sizes = [...form.sizes, next];
      setUndo(null);
      setForm({ ...form, sizes });
      setActiveIdx(sizes.length - 1);
    } else {
      if (!active) return;
      setUndo(null);
      setForm({ ...form, sizes: form.sizes.map((s, i) => i === activeIdx ? { ...s, label } : s) });
    }
    setInlineSize(null);
    setError('');
  }

  function lineMatches(line: RecipeLine, materialId: string, presentationId: string | null, colorId: string | null): boolean {
    return line.materialId === materialId
      && (line.presentationId ?? null) === presentationId
      && (line.colorId ?? null) === (colorId ?? line.colorId ?? null);
  }

  function existingQty(materialId: string, presentationId: string | null): number {
    if (!active) return 0;
    let total = 0;
    for (const line of active.recipe) {
      if (line.materialId === materialId && (line.presentationId ?? null) === presentationId) {
        const n = Number(line.qty.replace(',', '.'));
        if (Number.isFinite(n)) total += n;
      }
    }
    return total;
  }

  function changeChoice(materialId: string, presentationId: string | null, delta: number) {
    if (!active) return;
    const material = port.items.find(m => m.id === materialId);
    if (!material || !material.active) return;
    const configured = presentationsOf117(material);
    let savedPresentationId: string | null = null;
    let colorId: string | null = null;
    if (configured.length > 0) {
      if (presentationId === null) return;
      const matches = configured.filter(presentation => presentation && presentation.id === presentationId);
      if (matches.length !== 1) return;
      const presentation = matches[0];
      if (!presentation) return;
      if (!visiblePresentation117(material, presentation)) return;
      if (!isValidPresentation(presentation) || isPendingPresentation(presentation)) return;
      savedPresentationId = presentation.id;
      colorId = presentation.colorId ?? null;
    } else if (presentationId !== null) {
      return;
    }
    const matchIndex = active.recipe.findIndex((line) =>
      lineMatches(line, materialId, savedPresentationId, colorId),
    );
    let nextRecipe: RecipeLine[];
    if (matchIndex >= 0) {
      const currentLine = active.recipe[matchIndex]!;
      const currentQty = Number(currentLine.qty.replace(',', '.'));
      const baseQty = Number.isFinite(currentQty) ? currentQty : 1;
      const nextQty = Math.round((baseQty + delta) * 1000) / 1000;
      if (nextQty <= 0) {
        setUndo({ form: cloneForm117(form), idx: activeIdx });
        nextRecipe = active.recipe.filter((_, i) => i !== matchIndex);
      } else {
        nextRecipe = active.recipe.map((line, i) =>
          i === matchIndex ? { ...line, qty: formatQty117(nextQty) } : line,
        );
      }
    } else if (delta > 0) {
      nextRecipe = [...active.recipe, {
        materialId,
        measure: 'unidad',
        qty: '1',
        alternatives: [],
        note: null,
        presentationId: savedPresentationId,
        colorId,
      }];
    } else {
      return;
    }
    setForm({ ...form, sizes: form.sizes.map((s, si) => si === activeIdx ? { ...s, recipe: nextRecipe } : s) });
    setError('');
    if (delta > 0) {
      setLastAdded({ materialId, presentationId: savedPresentationId });
      setAddedIds(prev => prev.includes(materialId) ? prev : [...prev, materialId]);
    }
  }

  function openAdd() {
    setSearch('');
    setLastAdded(null);
    setAddedIds([]);
    setGlowIds([]);
    setAddOpen(true);
    setError('');
  }

  function closeAdd() {
    const changed = [...new Set(addedIds)];
    setAddOpen(false);
    setSearch('');
    setLastAdded(null);
    setAddedIds([]);
    setGlowIds(changed);
  }

  async function save() {
    if (savingRef.current) return;
    savingRef.current = true;
    setBusy(true);
    setError('');
    let input: ModelInput;
    try {
      input = bouquetInput117(form, base);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Revisa los datos del ramo.');
      savingRef.current = false;
      setBusy(false);
      return;
    }
    try {
      const id = await port.save(base, input);
      savingRef.current = false;
      setBusy(false);
      setInlineSize(null);
      setAddOpen(false);
      saved(id, activeIdx === 0 ? null : (active?.id ?? null));
    } catch (e) {
      const keep = 'Hay una cotización que usa este tamaño. Consérvalo en el ramo.';
      setError(e instanceof Error && e.message === keep ? keep : 'No se pudo guardar el ramo. Revisa los datos e intenta de nuevo.');
      savingRef.current = false;
      setBusy(false);
    }
  }

  function priceForSize(index: number, size: EditSize117): number | null {
    try {
      const baseRecipe = form.sizes[0]?.recipe ?? [];
      const variants: Variant[] = form.sizes.slice(1).flatMap((entry) => (
        entry.id && entry.recipe.length > 0
          ? [{ id: entry.id, label: entry.label || 'Talla', multiplier: '1', recipe117: entry.recipe }]
          : []
      ));
      const model: Model = {
        id: base.id,
        name: form.name.trim() || base.name,
        recipe: baseRecipe,
        variants,
        active: true,
      };
      const bouquet = fromModel117(model);
      const targetId = index === 0 ? null : size.id;
      return pricedSize117(bouquet, targetId, port.data.supplies, port.data.factors, port.data.season)?.priceCents ?? null;
    } catch {
      return null;
    }
  }

  const choices: MaterialChoice117[] = port.items
    .filter(m => m.active)
    .flatMap((m): MaterialChoice117[] => {
      const configured = presentationsOf117(m);
      if (configured.length > 0) {
        const seen = new Set<string>();
        const options: PresentationView117[] = [];
        for (const presentation of configured) {
          if (
            !presentation ||
            typeof presentation.id !== 'string' ||
            presentation.id.trim().length === 0 ||
            seen.has(presentation.id)
          ) {
            continue;
          }
          if (!visiblePresentation117(m, presentation)) continue;
          seen.add(presentation.id);
          const label = presentationLabel117(m, presentation, true);
          const size =
            typeof presentation.size === 'string' ? presentation.size : '';
          if (
            !matchesComposite117(
              [m.name, m.kind, ...(m.synonyms ?? []), label, size],
              search,
            )
          ) {
            continue;
          }
          const pending = isPendingPresentation(presentation);
          options.push({
            id: presentation.id,
            label,
            pending,
            selectable: !pending && isValidPresentation(presentation),
            cost: costOfPresentation117(m, presentation),
            colorId: presentation.colorId ?? null,
          });
        }
        if (options.length === 0) return [];
        if (options.length === 1) {
          const option = options[0];
          if (!option) return [];
          if (option.pending) return [{ material: m, mode: 'pending', options }];
          return [{ material: m, mode: 'single', options }];
        }
        return [{ material: m, mode: 'multiple', options }];
      }
      if (
        !matchesComposite117(
          [m.name, m.kind, ...(m.synonyms ?? [])],
          search,
        )
      ) {
        return [];
      }
      return [{ material: m, mode: 'base', options: [] }];
    });

  const panelGroupsMap = new Map<string, PanelGroup118>();
  for (const choice of choices) {
    const m = choice.material;
    const kind = kindKey118(m.kind);
    const words = m.name.trim().split(/\s+/);
    const family = (m.kind === 'flor' || m.kind === 'follaje') && words.length > 1
      ? words[0] ?? m.name
      : m.name;
    const key = `${kind}|${normalize117(family)}`;
    let group = panelGroupsMap.get(key);
    if (!group) {
      group = { key, family, kind: m.kind, materialIds: new Set(), materialNames: [], options: [] };
      panelGroupsMap.set(key, group);
    }
    if (!group.materialIds.has(m.id)) {
      group.materialIds.add(m.id);
      group.materialNames.push(m.name);
    }
    const pack = m.unitsPerPackage > 1 ? ` · paquete de ${m.unitsPerPackage}` : '';
    const unitCents = roundedUnitCents117(m.packagePriceCents, Math.max(1, m.unitsPerPackage));
    if (choice.mode === 'base') {
      group.options.push({
        key: `${m.id}|`,
        material: m,
        presentationId: null,
        label: group.materialIds.size > 1 && words.length > 1 ? words.slice(1).join(' ') : m.name,
        detail: `${formatMoney117(unitCents)} / ${m.recipeUnit || 'pieza'}${pack}${!m.applyFactor ? ' · se cobra a su precio' : ''}`,
        pending: false,
        selectable: true,
      });
    } else if (choice.mode === 'multiple') {
      for (const option of choice.options) {
        group.options.push({
          key: `${m.id}|${option.id}`,
          material: m,
          presentationId: option.id,
          label: option.label,
          detail: option.cost,
          pending: option.pending || !option.selectable,
          selectable: option.selectable && !option.pending,
        });
      }
    } else {
      const option = choice.options[0];
      if (!option) continue;
      const rest = (m.kind === 'flor' || m.kind === 'follaje') && words.length > 1 ? words.slice(1).join(' ') : m.name;
      group.options.push({
        key: `${m.id}|${option.id}`,
        material: m,
        presentationId: option.id,
        label: rest,
        detail: `${option.cost} · ${option.label}`,
        pending: choice.mode === 'pending' || option.pending || !option.selectable,
        selectable: choice.mode !== 'pending' && option.selectable && !option.pending,
      });
    }
  }
  const panelGroups = [...panelGroupsMap.values()].sort((a, b) => {
    const ka = KIND_ORDER_118.indexOf(kindKey118(a.kind));
    const kb = KIND_ORDER_118.indexOf(kindKey118(b.kind));
    if (ka !== kb) return ka - kb;
    return a.family.localeCompare(b.family, 'es');
  });
  const panelGroupsByKind = KIND_ORDER_118
    .map((kind) => ({ kind, groups: panelGroups.filter((group) => kindKey118(group.kind) === kind) }))
    .filter((entry) => entry.groups.length > 0);

  const lastMaterial = lastAdded ? port.items.find((m) => m.id === lastAdded.materialId) : undefined;
  const lastQty = lastAdded ? existingQty(lastAdded.materialId, lastAdded.presentationId) : 0;

  return (
    <>
      <style>{answerStyle117 + clientStyle117 + materialStyle117 + catalogoV118Style + extraCss117}</style>
      <div className="answer117 people117 stock117 ck118">
        <div className="ck-wrap">
          <div className={`k18-ed${addOpen ? ' k18-abierto' : ''}`}>
            <div className="k18-izq">
              <div className="k8-edit">
                <div className="k18-head-row">
                  <button type="button" className="ck-link" data-testid="model-back" onClick={requestDiscard}>Volver</button>
                  <h1>Editar ramo</h1>
                </div>
                <div className="k18-ficha">
                  <div className="k18-info">
                    <div className="k18-who">
                      <BouquetPhotoV118
                        className="k18-mini"
                        src={photoSrc}
                        alt={form.name || 'Ramo'}
                      />
                      <div className="k18-whof">
                        <label htmlFor="model-name-input" className="ck-field">
                          <span>Nombre del ramo</span>
                          <input
                            id="model-name-input"
                            data-testid="model-name"
                            type="text"
                            autoComplete="off"
                            value={form.name}
                            onChange={e => { setUndo(null); setForm({ ...form, name: e.target.value }); }}
                          />
                        </label>
                        <div className="ck-actions">
                          <button type="button" className="ck-link" data-testid="model-photo" onClick={changePhoto} disabled={photoBusy}>
                            {photoBusy ? 'Cargando foto…' : 'Cambiar foto'}
                          </button>
                        </div>
                      </div>
                    </div>

                    <section className="k18-tams-s" aria-labelledby="k18-th">
                      <h2 className="ck-grp" id="k18-th" style={{ marginTop: 0 }}>
                        Tamaños <small>{form.sizes.length}</small>
                      </h2>
                      <p className="k18-ayuda">Toca uno para ver y cambiar su receta. Los ocultos no salen al cotizar.</p>
                      <div className="k18-tams" role="radiogroup" aria-label="Tamaño que editas">
                        {form.sizes.map((s, i) => {
                          const selected = i === activeIdx;
                          if (selected && inlineSize?.mode === 'rename') {
                            return (
                              <div key={`rename-${s.id ?? 'primary'}-${i}`} className="k18-tam k18-sel k18-escribe">
                                <BouquetSizeDrawing118 index={i} total={form.sizes.length} hidden={s.hidden} />
                                <label className="k18-campo">
                                  <span>Nuevo nombre</span>
                                  <input
                                    id="sizeText"
                                    data-testid="model-size-text"
                                    type="text"
                                    maxLength={32}
                                    autoComplete="off"
                                    autoFocus
                                    aria-describedby="sizeError"
                                    value={inlineSize.value}
                                    onChange={(e) => setInlineSize((d) => d ? { ...d, value: e.target.value, error: '' } : d)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                        e.preventDefault();
                                        applySize();
                                      } else if (e.key === 'Escape') {
                                        e.preventDefault();
                                        setInlineSize(null);
                                      }
                                    }}
                                  />
                                </label>
                                <div id="sizeError" role="alert" className="beError">{inlineSize.error}</div>
                                <span className="k18-dos">
                                  <button type="button" className="ck-btn ck-small" data-testid="model-size-apply" onClick={applySize}>Usar</button>
                                  <button type="button" className="ck-link" onClick={() => setInlineSize(null)}>Cancelar</button>
                                </span>
                              </div>
                            );
                          }
                          return (
                            <button
                              key={`${s.id ?? 'primary'}-${i}`}
                              type="button"
                              role="radio"
                              className={`k18-tam${selected ? ' k18-sel' : ''}${s.hidden === true ? ' k18-off' : ''}`}
                              data-testid={`model-size-${i}`}
                              aria-checked={selected}
                              aria-pressed={selected}
                              aria-label={`${s.label}${s.hidden === true ? ', oculto' : ''}`}
                              onClick={() => {
                                setActiveIdx(i);
                                setInlineSize(null);
                                setError('');
                              }}
                            >
                              <BouquetSizeDrawing118 index={i} total={form.sizes.length} hidden={s.hidden} />
                              <span className="kw">{s.label}</span>
                              <span className="k18-tam-p">
                                {priceForSize(i, s) !== null ? formatMoney117(priceForSize(i, s) ?? 0) : 'Sin receta'}
                              </span>
                              <span className="k18-tam-e">
                                {s.hidden === true ? <EyeGlyph118 open={false} /> : null}
                                {s.hidden === true ? 'Oculto' : 'A la venta'}
                              </span>
                            </button>
                          );
                        })}
                        {inlineSize?.mode === 'add' ? (
                          <div className="k18-tam k18-escribe k18-nuevo">
                            <BouquetSizeDrawing118 index={form.sizes.length} total={form.sizes.length + 1} />
                            <label className="k18-campo">
                              <span>Tamaño nuevo</span>
                              <input
                                id="sizeText"
                                data-testid="model-size-text"
                                type="text"
                                maxLength={32}
                                autoComplete="off"
                                autoFocus
                                placeholder="Ej. Jumbo"
                                aria-describedby="sizeError k18-parte"
                                value={inlineSize.value}
                                onChange={(e) => setInlineSize((d) => d ? { ...d, value: e.target.value, error: '' } : d)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                                    e.preventDefault();
                                    applySize();
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    setInlineSize(null);
                                  }
                                }}
                              />
                            </label>
                            <small id="k18-parte">Parte de la receta de {active?.label ?? ''}</small>
                            <div id="sizeError" role="alert" className="beError">{inlineSize.error}</div>
                            <span className="k18-dos">
                              <button type="button" className="ck-btn ck-small" data-testid="model-size-apply" onClick={applySize}>Añadir</button>
                              <button type="button" className="ck-link" onClick={() => setInlineSize(null)}>Cancelar</button>
                            </span>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="k18-tam k18-tam-mas"
                            data-testid="model-add-size"
                            onClick={() => {
                              setInlineSize({ mode: 'add', value: '', error: '' });
                              setError('');
                            }}
                          >
                            <span className="k18-mas" aria-hidden="true">+</span>
                            <span>Tamaño</span>
                          </button>
                        )}
                      </div>
                      {inlineSize === null ? (
                        <div className="k18-acc" role="group" aria-label={active?.label ?? 'Tamaño'}>
                          <button
                            type="button"
                            className="k18-ab"
                            data-testid="model-rename"
                            disabled={!active}
                            onClick={() => active && setInlineSize({ mode: 'rename', value: active.label, error: '' })}
                          >
                            <svg className="k18-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5 4 20Z" /><path d="M13.5 7l3 3" /></svg>
                            <span>Renombrar</span>
                          </button>
                          <button
                            type="button"
                            className="k18-ab"
                            data-testid="model-hide-size"
                            disabled={!active}
                            onClick={toggleHiddenSize}
                          >
                            <EyeGlyph118 open={active?.hidden === true} />
                            <span>{active?.hidden === true ? 'Poner a la venta' : 'Ocultar al cotizar'}</span>
                          </button>
                          {form.sizes.length > 1 ? (
                            <button
                              type="button"
                              className="k18-ab k18-rojo"
                              data-testid="model-drop-size"
                              onClick={dropSize}
                            >
                              <svg className="k18-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l1 12.6c.1.8.7 1.4 1.5 1.4h6c.8 0 1.4-.6 1.5-1.4L17.5 7M10 11v6M14 11v6" /></svg>
                              <span>Quitar {active?.label ?? ''}</span>
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </section>

                    <section className="k18-libreta k18-lib-ed" aria-labelledby="k18-rh">
                      <h2 className="k18-lib-h" id="k18-rh">
                        <span>Receta del ramo</span>
                        <small>{active?.label ?? ''} · {recipe.length} {recipe.length === 1 ? 'cosa' : 'cosas'}</small>
                      </h2>
                      <div className="k8-lines">
                        {recipe.map((line, i) => {
                          const mat = port.items.find(m => m.id === line.materialId);
                          const name = mat?.name ?? materialName(line.materialId);
                          const qtyId = `be-qty-${activeIdx}-${i}`;
                          const presentation = line.presentationId == null
                            ? undefined
                            : presentationsOf117(mat).find(entry => entry && entry.id === line.presentationId);
                          const colorId = line.colorId ?? presentation?.colorId;
                          const color = colorId ? mat?.colors?.find(c => c.id === colorId) : undefined;
                          const presentationLabel = presentation && mat
                            ? presentationLabel117(mat, presentation, true)
                            : null;
                          const presentationCost = presentation && mat
                            ? costOfPresentation117(mat, presentation)
                            : null;
                          const presentationDetail = presentationCost !== null
                            ? (presentationLabel ? `${presentationCost} · ${presentationLabel}` : presentationCost)
                            : null;
                          const colorText = typeof color?.label === 'string' ? color.label.trim() : '';
                          const colorInPresentation =
                            presentationLabel !== null && colorText.length > 0 && presentationLabel.includes(colorText);
                          const rowLabel = presentationLabel ? `${name} · ${presentationLabel}` : name;
                          return (
                            <div className={`beRow k8-line${glowIds.includes(line.materialId) ? ' k8-glow' : ''}`} key={`${line.materialId}-${i}`} data-k8l={line.materialId}>
                              <div className="beLineInfo">
                                <MaterialIcon118 kind={mat?.kind} name={name} icon={mat?.icon} color={mat?.color} />
                                <span className="beText">
                                  <strong>{name}</strong>
                                  {mat?.kind ? <small>{mat.kind}</small> : null}
                                  {presentationDetail ? <small>{presentationDetail}</small> : null}
                                  {color && !colorInPresentation ? <small>{color.label}</small> : null}
                                  {line.note ? <small>{line.note}</small> : null}
                                </span>
                              </div>
                              <div className="beQtyWrap">
                                <label htmlFor={qtyId}>Cantidad · {name}</label>
                                <div className="beStepper">
                                  <button type="button" className="btn light" aria-label={`Restar ${rowLabel}`} onClick={() => stepLine(i, -1)}>−</button>
                                  <input
                                    id={qtyId}
                                    data-testid={`model-qty-${i}`}
                                    aria-label={`Cantidad de ${rowLabel}`}
                                    type="text"
                                    inputMode="decimal"
                                    value={line.qty}
                                    onChange={e => { const t = qtyText117(e.target.value); if (t !== null) patchLine(i, l => ({ ...l, qty: t })); }}
                                  />
                                  <button type="button" className="btn light" aria-label={`Sumar ${rowLabel}`} onClick={() => stepLine(i, 1)}>+</button>
                                </div>
                              </div>
                              <label className="beMeasure">
                                Medida
                                <select
                                  aria-label={`Medida de ${rowLabel}`}
                                  value={line.measure}
                                  onChange={e => { const measure = e.target.value === 'paquete' ? 'paquete' : 'unidad'; patchLine(i, l => ({ ...l, measure })); }}
                                >
                                  <option value="unidad">Unidad</option>
                                  <option value="paquete">Paquete</option>
                                </select>
                              </label>
                            </div>
                          );
                        })}
                        {recipe.length === 0 ? <p className="k2-none">Este tamaño aún no lleva nada.</p> : null}
                      </div>
                      <button
                        ref={addTriggerRef}
                        type="button"
                        className="ck-link k8-add k18-add"
                        data-testid="model-add-line"
                        aria-expanded={addOpen}
                        onClick={() => { if (addOpen) closeAdd(); else openAdd(); }}
                      >
                        <span aria-hidden="true">+</span>
                        <span>Añadir flores e insumos</span>
                      </button>
                    </section>

                    <small>Los cambios se aplican a las nuevas cotizaciones. Los pedidos y las cotizaciones anteriores conservan su receta.</small>
                    <div role="alert" id="err" className="beError">{error}</div>
                    <div className="actions">
                      {undo ? <button type="button" className="ck-link" data-testid="model-undo" onClick={undoLast}>Deshacer</button> : null}
                      <button type="button" className="ck-btn ck-secondary" data-testid="model-discard" onClick={requestDiscard} disabled={busy}>Descartar</button>
                      <button type="button" className="ck-btn" data-testid="model-save" onClick={save} disabled={busy || photoBusy}>
                        {busy ? 'Guardando…' : 'Guardar ramo'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {addOpen ? (
              <PanelHost118 portal={mobilePanel118}>
              <aside
                className="k18-panel k18-entra"
                id="k18-panel"
                role="region"
                aria-label={`Añadir flores e insumos a ${active?.label ?? 'este tamaño'}`}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.preventDefault();
                    event.stopPropagation();
                    closeAdd();
                  }
                }}
              >
                <div className="k18-ph">
                  <button type="button" className="k18-volver" onClick={closeAdd}>
                    <span aria-hidden="true">←</span>
                    <span>Volver a la receta</span>
                  </button>
                  <h2>Añadir flores e insumos</h2>
                  <label className="k18-q">
                    <span aria-hidden="true">⌕</span>
                    <input
                      ref={searchRef}
                      data-testid="model-find"
                      type="search"
                      aria-label="Buscar flor o insumo"
                      placeholder="Busca una flor o un insumo"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                </div>
                <div className="k18-pl" id="k18-pl">
                  {panelGroupsByKind.length === 0 ? (
                    <div className="ck-empty">
                      <p>No encontramos flores ni insumos con «{search.trim()}».</p>
                      <button type="button" className="ck-link" onClick={() => setSearch('')}>Limpiar búsqueda</button>
                    </div>
                  ) : panelGroupsByKind.map(({ kind, groups }) => (
                    <Fragment key={kind}>
                      <h3 className="k2-grp">{kindLabel118(kind)}</h3>
                      {groups.map((group) => {
                        if (group.options.length === 1) {
                          const option = group.options[0]!;
                          const qty = existingQty(option.material.id, option.presentationId);
                          return (
                            <button
                              key={group.key}
                              type="button"
                              className={`k18-it${qty > 0 ? ' k18-lleva' : ''}`}
                              data-testid={`model-add-choice-${option.material.id}-${option.presentationId ?? 'base'}`}
                              disabled={!option.selectable}
                              aria-label={`Sumar ${option.material.name}${qty > 0 ? `, lleva ${formatQty117(qty)} ${option.material.recipeUnit}` : ''}`}
                              onClick={() => changeChoice(option.material.id, option.presentationId, 1)}
                            >
                              <MaterialIcon118 kind={option.material.kind} name={option.material.name} icon={option.material.icon} color={option.material.color} />
                              <span className="k18-it-main">
                                <span className="k2-name">{option.material.name}</span>
                                <small>{option.pending ? 'Costo pendiente' : option.detail}</small>
                              </span>
                              {qty > 0 ? <b className="k18-cuenta">{formatQty117(qty)}</b> : null}
                              <span className="k18-plus" aria-hidden="true">+</span>
                            </button>
                          );
                        }
                        const header = group.materialIds.size === 1
                          ? group.materialNames[0] ?? group.family
                          : group.family;
                        return (
                          <div key={group.key} className="k18-fam" role="group" aria-label={header}>
                            <p className="k18-fam-h">
                              <MaterialIcon118 kind={group.kind} name={header} />
                              <span className="k2-mid">
                                <span className="k2-name">{header}</span>
                                <small>{group.options.length} {group.options.length === 1 ? 'opción' : 'opciones'}</small>
                              </span>
                            </p>
                            <div className="k18-sws">
                              {group.options.map((option) => {
                                const qty = existingQty(option.material.id, option.presentationId);
                                return (
                                  <button
                                    key={option.key}
                                    type="button"
                                    className={`k18-sw${qty > 0 ? ' k18-lleva' : ''}`}
                                    data-testid={`model-add-choice-${option.material.id}-${option.presentationId ?? 'base'}`}
                                    disabled={!option.selectable}
                                    aria-label={`Sumar ${option.material.name}${option.label && option.label !== option.material.name ? ` · ${option.label}` : ''}${qty > 0 ? `, lleva ${formatQty117(qty)} ${option.material.recipeUnit}` : ''}`}
                                    onClick={() => changeChoice(option.material.id, option.presentationId, 1)}
                                  >
                                    <MaterialIcon118 kind={option.material.kind} name={option.material.name} icon={option.material.icon} color={option.material.color} />
                                    <span className="k18-sw-t">{option.label}</span>
                                    {qty > 0 ? <b className="k18-cuenta">{formatQty117(qty)}</b> : null}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </Fragment>
                  ))}
                </div>
                <div className="k18-panel-foot">
                  {lastMaterial ? (
                    <p className="k18-ult" aria-live="polite">
                      <MaterialIcon118 kind={lastMaterial.kind} name={lastMaterial.name} icon={lastMaterial.icon} color={lastMaterial.color} />
                      <span>
                        <b>{lastMaterial.name}</b>
                        <small>{lastQty > 0 ? `Lleva ${formatQty117(lastQty)} ${lastMaterial.recipeUnit}` : 'Ya no lleva'}</small>
                      </span>
                      <span className="k3-step k18-ust">
                        <button
                          type="button"
                          className="k3-b"
                          aria-label={`Uno menos de ${lastMaterial.name}`}
                          onClick={() => lastAdded && changeChoice(lastAdded.materialId, lastAdded.presentationId, -1)}
                        >
                          −
                        </button>
                        <button
                          type="button"
                          className="k3-b"
                          aria-label={`Uno más de ${lastMaterial.name}`}
                          onClick={() => lastAdded && changeChoice(lastAdded.materialId, lastAdded.presentationId, 1)}
                        >
                          +
                        </button>
                      </span>
                    </p>
                  ) : (
                    <p className="k18-ult k18-vacio">Toca una flor o un insumo: cada toque suma uno a {active?.label ?? ''}.</p>
                  )}
                  <button type="button" className="ck-btn" data-testid="model-add-done" onClick={closeAdd}>
                    Listo
                  </button>
                </div>
              </aside>
              </PanelHost118>
            ) : null}
          </div>
        </div>

        <Sheet117 open={confirmDiscard} title="Descartar cambios" onClose={() => setConfirmDiscard(false)}>
          <p>¿Descartar los cambios sin guardar?</p>
          <div role="alert" className="beError" />
          <div className="sheetActions">
            <button type="button" className="btn light" onClick={() => setConfirmDiscard(false)}>Cancelar</button>
            <button type="button" className="btn red" data-testid="model-confirm-discard" onClick={() => { if (!busy) close(); }} disabled={busy}>Descartar</button>
          </div>
        </Sheet117>
      </div>
    </>
  );
}
