import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLayoutEffect } from 'react';
import { beginBouquet117, bouquetInput117 } from '../catalog/bouquetForm117';
import type { BouquetForm117, EditSize117 } from '../catalog/bouquetForm117';
import type { BouquetPort117 } from '../catalog/bouquetTypes117';
import type { MaterialRecord, ModelInput } from '../catalog/repository';
import type { RecipeLine } from '../../../shared/src/domain/catalog';
import { answerStyle117 } from './answerStyle117';
import { clientStyle117 } from './clientStyle117';
import { materialStyle117 } from './materialStyle117';
import { usePresentationView117 } from './usePresentationView117';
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

const extraCss117 = `
.answer117, .answer117 *{box-sizing:border-box}
.answer117{overflow-x:hidden}
.answer117 .wrap,.answer117 .panel,.answer117 .stack,.answer117 .clientForm{min-width:0}
.answer117 .split{display:grid;gap:16px;min-width:0}
@media(min-width:851px){.answer117 .split{grid-template-columns:minmax(240px,320px) minmax(0,1fr);align-items:start}}
@media(max-width:850px){.answer117 .split{grid-template-columns:minmax(0,1fr)}}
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
.answer117 .beRow{display:grid;grid-template-columns:minmax(0,1fr) 145px;gap:8px 14px;align-items:end;padding:12px 0;border-bottom:1px solid rgba(0,0,0,.08);min-width:0}
.answer117 .beRow select{min-width:145px;max-width:100%;box-sizing:border-box}
@media(max-width:1100px){.answer117 .beRow{grid-template-columns:minmax(0,1fr)}}
.answer117 .beLineInfo,.answer117 .beQtyWrap,.answer117 .beMeasure{display:grid;gap:2px;min-width:0}
.answer117 .beLineInfo{grid-column:1/-1}
.answer117 .beStepper{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.answer117.people117.stock117 .clientForm .beRow .beStepper{display:grid;grid-template-columns:48px minmax(0,1fr) 48px;align-items:center;gap:6px}
.answer117.people117.stock117 .clientForm .beRow .beStepper input{width:100%;min-width:0;min-height:48px;padding:2px;text-align:center;box-sizing:border-box}
.answer117 .beStepper .btn{min-width:48px;min-height:48px;padding:0;display:inline-flex;align-items:center;justify-content:center}
.answer117.people117.stock117 .clientForm .sizeTools .link{border:none}
.answer117 .beThumb{width:100%;aspect-ratio:4/3;border-radius:14px;overflow:hidden;display:grid;place-items:center;background:#edf3fa;color:#425267;border:1px solid #dddedc;min-width:0}
.answer117 .beThumb img{width:100%;height:100%;object-fit:cover}
.answer117 .beThumb span{font-size:.92rem;color:#425267}
.answer117 .recipeSizes,.answer117 .sizeTools{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.answer117 .chip{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:48px;min-width:48px;font-size:.89rem;padding:9px 17px;border-radius:30px;border:1px solid #dddedc;background:#fff;color:#425267;font-weight:400;line-height:1.2;cursor:pointer}
.answer117 .chip.on,.answer117 .chip.active{background:#183e76;color:#fff;font-weight:700;border-color:#183e76}
.answer117 .beChoices{display:grid;gap:8px;max-height:50vh;overflow:auto}
.answer117 .beError{min-height:20px;color:#a53235}
@media(max-width:560px){.answer117 .beRow{grid-template-columns:minmax(0,1fr)}}
.answer117 .beSheet{border:0;border-radius:16px;padding:0;width:min(92vw,440px);max-width:calc(100vw - 24px);box-shadow:0 20px 60px rgba(0,0,0,.25);box-sizing:border-box}
.answer117 .beSheet::backdrop{background:rgba(0,0,0,.45)}
.answer117 .beSheet .sheetBody{padding:20px;display:grid;gap:12px;min-width:0}
.answer117 .beSheet .sheetActions{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}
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
      <div className="answer117 people117 stock117">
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
  const [form, setForm] = useState<BouquetForm117>(initialForm);
  const [activeIdx, setActiveIdx] = useState<number>(() => sizeId === null ? 0 : Math.max(0, form.sizes.findIndex(s => s.id === sizeId)));
  const [undo, setUndo] = useState<Undo117 | null>(null);
  const [sizeDialog, setSizeDialog] = useState<SizeDialog117 | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [expandedAddId, setExpandedAddId] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const photoBusyRef = useRef(false);
  const savingRef = useRef(false);

  useLayoutEffect(() => {
    const leave = port.leaveRef;
    if (!leave) return;
    leave.current = () => {
      if (!savingRef.current) setConfirmDiscard(true);
    };
    return () => {
      leave.current = null;
    };
  }, [port.leaveRef]);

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
  }

  function dropSize() {
    if (!active || form.sizes.length <= 1) return;
    const sizes = form.sizes
      .filter((_, i) => i !== activeIdx)
      .map((s, i) => i === 0 ? { ...s, id: null } : s);
    const nextIdx = Math.max(0, Math.min(activeIdx, sizes.length - 1));
    setUndo({ form: cloneForm117(form), idx: activeIdx });
    setForm({ ...form, sizes });
    setActiveIdx(nextIdx);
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
    const d = sizeDialog;
    if (!d) return;
    const label = d.value.trim();
    if (!label) {
      setSizeDialog({ ...d, error: 'Escribe un nombre para el tamaño.' });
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
    setSizeDialog(null);
  }

  function addMaterial(materialId: string, presentationId: string | null = null) {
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
      if (!isValidPresentation(presentation)) return;
      savedPresentationId = presentation.id;
      colorId = presentation.colorId ?? null;
    } else if (presentationId !== null) {
      return;
    }
    const line: RecipeLine = {
      materialId,
      measure: 'unidad',
      qty: '1',
      alternatives: [],
      note: null,
      presentationId: savedPresentationId,
      colorId,
    };
    const sizes = form.sizes.map((s, i) => i === activeIdx ? { ...s, recipe: [...s.recipe, line] } : s);
    setUndo(null);
    setForm({ ...form, sizes });
    setAddOpen(false);
    setSearch('');
    setExpandedAddId(null);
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
      saved(id, activeIdx === 0 ? null : (active?.id ?? null));
    } catch (e) {
      const keep = 'Hay una cotización que usa este tamaño. Consérvalo en el ramo.';
      setError(e instanceof Error && e.message === keep ? keep : 'No se pudo guardar el ramo. Revisa los datos e intenta de nuevo.');
      savingRef.current = false;
      setBusy(false);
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
  const closeAdd = () => { setAddOpen(false); setSearch(''); setExpandedAddId(null); };

  return (
    <>
      <style>{answerStyle117 + clientStyle117 + materialStyle117 + extraCss117}</style>
      <div className="answer117 people117 stock117">
        <div className="wrap">
          <header className='head'>
            <button type='button' className='link' data-testid='model-back' onClick={() => { if (!busy) setConfirmDiscard(true); }}>Volver</button>
            <h1>Editar ramo</h1>
          </header>
          <div className="clientForm">
            <div className="split">
              <div className="panel stack">
                <div className="beThumb">
                  {photoSrc ? <img src={photoSrc} alt={form.name || 'Ramo'} /> : <span>Sin foto</span>}
                </div>
                <button type="button" className="btn light" data-testid="model-photo" onClick={changePhoto} disabled={photoBusy}>
                  {photoBusy ? 'Cargando foto…' : 'Cambiar foto'}
                </button>
                <label htmlFor="model-name-input">Nombre del ramo</label>
                <input
                  id="model-name-input"
                  data-testid="model-name"
                  type="text"
                  autoComplete="off"
                  value={form.name}
                  onChange={e => { setUndo(null); setForm({ ...form, name: e.target.value }); }}
                />
              </div>
              <div className="panel stack">
                <h2>Tamaños</h2>
                <div className="recipeSizes" role="group" aria-label="Tamaños">
                  {form.sizes.map((s, i) => (
                    <button
                      key={`${s.id ?? 'primary'}-${i}`}
                      type="button"
                      className={`chip${i === activeIdx ? ' on active' : ''}`}
                      data-testid={`model-size-${i}`}
                      aria-pressed={i === activeIdx}
                      onClick={() => setActiveIdx(i)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <button type="button" className="btn tint" data-testid="model-add-size" onClick={() => setSizeDialog({ mode: 'add', value: '', error: '' })}>
                  Añadir tamaño
                </button>
                <div className="sizeTools">
                  <button type="button" className="link" data-testid="model-rename" disabled={!active} onClick={() => active && setSizeDialog({ mode: 'rename', value: active.label, error: '' })}>
                    Renombrar
                  </button>
                  {form.sizes.length > 1 ? (
                    <button type="button" className="link red" data-testid="model-drop-size" onClick={dropSize}>
                      Quitar {active?.label ?? ''}
                    </button>
                  ) : null}
                </div>
                <h2>Receta · {active?.label ?? ''}</h2>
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
                    <div className="beRow" key={`${line.materialId}-${i}`}>
                      <div className="beLineInfo">
                        <strong>{name}</strong>
                        {mat?.kind ? <small>{mat.kind}</small> : null}
                        {presentationDetail ? <small>{presentationDetail}</small> : null}
                        {color && !colorInPresentation ? <small>{color.label}</small> : null}
                        {line.note ? <small>{line.note}</small> : null}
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
                {recipe.length === 0 ? <p className="muted">Sin flores ni insumos en esta receta.</p> : null}
                <button type="button" className="btn tint" data-testid="model-add-line" onClick={() => { setSearch(''); setExpandedAddId(null); setAddOpen(true); }}>
                  Añadir flores e insumos
                </button>
                <small>Los cambios se aplican a las nuevas cotizaciones. Los pedidos y las cotizaciones anteriores conservan su receta.</small>
                <div role="alert" id="err" className="beError">{error}</div>
                <div className="actions">
                  {undo ? <button type="button" className="link" data-testid="model-undo" onClick={undoLast}>Deshacer</button> : null}
                  <button type="button" className="btn light" data-testid="model-discard" onClick={() => { if (!busy) setConfirmDiscard(true); }} disabled={busy}>Descartar</button>
                  <button type="button" className="btn" data-testid="model-save" onClick={save} disabled={busy || photoBusy}>
                    {busy ? 'Guardando…' : 'Guardar cambios'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <Sheet117 open={sizeDialog !== null} title={sizeDialog?.mode === 'add' ? 'Añadir tamaño' : 'Renombrar tamaño'} onClose={() => setSizeDialog(null)}>
          {sizeDialog?.mode === 'add' ? <p>Partirás de la receta de <b>{active?.label ?? ''}</b>. Después puedes ajustar las cantidades.</p> : null}
          <label htmlFor="sizeText">Nombre del tamaño</label>
          <input
            id="sizeText"
            data-testid="model-size-text"
            type="text"
            maxLength={32}
            autoComplete="off"
            autoFocus
            placeholder="Ej. Chico"
            aria-describedby="sizeError"
            value={sizeDialog?.value ?? ''}
            onChange={e => setSizeDialog(d => d ? { ...d, value: e.target.value, error: '' } : d)}
          />
          <div id="sizeError" role="alert" className="beError">{sizeDialog?.error ?? ''}</div>
          <div className="sheetActions">
            <button type="button" className="btn light" onClick={() => setSizeDialog(null)}>Cancelar</button>
            <button type="button" className="btn" data-testid="model-size-apply" onClick={applySize}>
              {sizeDialog?.mode === 'add' ? 'Añadir tamaño' : 'Usar este nombre'}
            </button>
          </div>
        </Sheet117>

        <Sheet117 open={addOpen} title="Añadir flores e insumos" onClose={closeAdd}>
          <label htmlFor="model-find-input">Buscar</label>
          <input
            id="model-find-input"
            data-testid="model-find"
            type="search"
            autoFocus
            placeholder="Buscar por nombre o tipo"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <div className="beChoices">
            {choices.length === 0 ? <p>Sin resultados.</p> : choices.map(row => {
              const m = row.material;
              if (row.mode === 'base') {
                return (
                  <button key={m.id} type="button" className="btn light" onClick={() => addMaterial(m.id, null)}>
                    {m.name} · {m.kind}
                  </button>
                );
              }
              if (view === 'separate') {
                return (
                  <Fragment key={m.id}>
                    {row.options.map(option => {
                      const disabled = option.pending || !option.selectable;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          className="btn light"
                          disabled={disabled}
                          aria-disabled={disabled}
                          onClick={() => { if (!disabled) addMaterial(m.id, option.id); }}
                        >
                          {m.name} · {option.label} · {option.cost}
                        </button>
                      );
                    })}
                  </Fragment>
                );
              }
              if (row.mode === 'single' || row.mode === 'pending') {
                const option = row.options[0];
                if (!option) return null;
                const disabled = row.mode === 'pending' || !option.selectable;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className="btn light"
                    disabled={disabled}
                    aria-disabled={disabled}
                    onClick={() => { if (!disabled) addMaterial(m.id, option.id); }}
                  >
                    {m.name} · {option.label} · {option.cost}
                  </button>
                );
              }
              const expanded = expandedAddId === m.id;
              return (
                <div key={m.id} style={{ display: 'grid', gap: 8, minWidth: 0 }}>
                  <button
                    type="button"
                    className="btn light"
                    aria-expanded={expanded}
                    onClick={() => setExpandedAddId(current => current === m.id ? null : m.id)}
                  >
                    {m.name} · {m.kind} · {expanded ? 'Ocultar presentaciones' : `${row.options.length} presentaciones`}
                  </button>
                  {expanded ? (
                    <div
                      role="group"
                      aria-label={`Presentaciones de ${m.name}`}
                      style={{ display: 'grid', gap: 8, paddingLeft: 16, minWidth: 0 }}
                    >
                      {row.options.map(option => {
                        const disabled = option.pending || !option.selectable;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            className="btn light"
                            disabled={disabled}
                            aria-disabled={disabled}
                            onClick={() => { if (!disabled) addMaterial(m.id, option.id); }}
                          >
                            {option.label} · {option.cost}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
          <div role="alert" className="beError" />
          <div className="sheetActions">
            <button type="button" className="btn light" onClick={closeAdd}>Cancelar</button>
          </div>
        </Sheet117>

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
