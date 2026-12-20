import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useWindowDimensions } from 'react-native';
import { answerStyle117 } from './answerStyle117';
import { clientStyle117 } from './clientStyle117';
import { materialStyle117 } from './materialStyle117';
import { HomeCatalog117 } from './HomeCatalog117';
import { BouquetEdit117 } from './BouquetEdit117.web';
import type { BouquetPort117, BouquetsProps117, SaveBouquetProps117 } from '../catalog/bouquetTypes117';
import { modelFields, modelInputOf } from '../catalog/repository';
import type { ModelInput, ModelRecord } from '../catalog/repository';
import type { HomeAction117 } from './quoteHome117';
import type { Part117 } from '../../../shared/src/domain/quote-options117';
import { fromModel117, pricedSize117 } from '../../../shared/src/domain/bouquet-size117';
import { formatMoney } from '../catalog/format';
import { fromPart117 } from '../catalog/bouquetForm117';
import { binStyle555, useBinMove555 } from './MoveToBin555.web';
import { usePresentationView117 } from './usePresentationView117';

const pageClass = 'answer117 people117 stock117';
const styles117 = answerStyle117 + clientStyle117 + materialStyle117 + binStyle555 + `
.answer117, .answer117 *{box-sizing:border-box}
.answer117{overflow-x:hidden}
.answer117 .wrap,.answer117 .panel,.answer117 .stack{min-width:0}
.answer117 .head{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.answer117 .link{border:0;background:transparent;color:#183e76;font-size:.92rem;line-height:1.2;text-decoration:underline;text-underline-offset:2px;min-height:48px;min-width:48px;padding:0 6px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.answer117 button,.answer117 .link{min-height:48px;min-width:48px}
.answer117 .btn.tint{background:#edf3fa;color:#183e76;border-color:#edf3fa}
.answer117 .bouquetSplit{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;align-items:start;min-width:0}
.answer117 .bouquetSplit.noPhoto{grid-template-columns:minmax(0,1fr)}
.answer117 .beThumb{width:100%;aspect-ratio:4/3;border-radius:14px;overflow:hidden;display:grid;place-items:center;background:#edf3fa;color:#425267;border:1px solid #dddedc;min-width:0}
.answer117 .beThumb img{width:100%;height:100%;object-fit:cover}
.answer117 .beThumb span{font-size:.92rem;color:#425267}
.answer117 .modelSizes{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.answer117 .chip{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:48px;min-width:48px;font-size:.89rem;padding:9px 17px;border-radius:30px;border:1px solid #dddedc;background:#fff;color:#425267;font-weight:400;line-height:1.2;cursor:pointer}
.answer117 .chip.on,.answer117 .chip.active{background:#183e76;color:#fff;font-weight:700;border-color:#183e76}
.answer117 .priceRow{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap;min-width:0}
.answer117 .priceRow span{min-width:0;overflow-wrap:anywhere}
.answer117 .priceRow strong{white-space:nowrap}
@media(max-width:850px){.answer117 .bouquetSplit,.answer117 .bouquetSplit.noPhoto{grid-template-columns:minmax(0,1fr)}}
@media(max-width:360px){.answer117 .priceRow{flex-direction:column;align-items:flex-start;gap:4px}}
.answer117 .clientDialog{width:min(92vw,440px);max-width:calc(100vw - 24px);border:0;border-radius:16px;padding:0;box-sizing:border-box;overflow:auto}
.answer117 .clientDialog .clientForm{padding:20px;display:grid;gap:12px;min-width:0}
.answer117 .clientDialog .fieldStack{display:grid;gap:8px;min-width:0}
.answer117 .clientDialog .checkRow{display:flex;align-items:center;gap:10px;min-height:48px;cursor:pointer}
.answer117 .clientDialog input:not([type='checkbox']){min-height:48px;max-width:100%;box-sizing:border-box}
.answer117 .clientDialog .dialogActions{display:flex;flex-wrap:wrap;gap:10px;justify-content:flex-end}
.answer117 .clientDialog .dialogActions .btn{flex:1 1 140px;justify-content:center}
`;
const touch = { minHeight: 48, minWidth: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 } as const;
const inputStyle = { minHeight: 48, width: '100%', boxSizing: 'border-box' } as const;

type Detail117 = { id: string; sizeId: string | null };
type Notice117 = { id: string; text: string; expected: boolean };
type Edit117 = { base: ModelRecord; sizeId: string | null };
type PricedRecipeLine117 = { materialId?: unknown; presentationId?: unknown; recipeUnit?: unknown };

function nonEmptyText117(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null;
}

function pricedLineUnit117(
  pricedLine: PricedRecipeLine117 | undefined,
  line: { materialId: string; presentationId?: string | null },
): string | null {
  const matches =
    pricedLine !== undefined &&
    (pricedLine.materialId === undefined || pricedLine.materialId === line.materialId) &&
    (pricedLine.presentationId === undefined ||
      (pricedLine.presentationId ?? null) === (line.presentationId ?? null));
  return matches ? nonEmptyText117(pricedLine.recipeUnit) : null;
}

function recipeLineUnit117(
  measure: string,
  pricedUnit: string | null,
  presentationUnit: string | null,
  materialUnit: string | null | undefined,
): string {
  if (measure !== 'unidad') return 'paquete';
  return pricedUnit ?? presentationUnit ?? materialUnit ?? 'paquete';
}

export function Bouquets117({ port, back, quote, pending, stock, initialId, pageEdit }: BouquetsProps117) {
  const { width } = useWindowDimensions();
  const presentationView = usePresentationView117();
  const [detail, setDetail] = useState<Detail117 | null>(() => (initialId ? { id: initialId, sizeId: null } : null));
  const [edit, setEdit] = useState<Edit117 | null>(null);
  const [undo, setUndo] = useState<{ previous: ModelRecord; expected: ModelInput; sizeId: string | null } | null>(null);
  const [undoBusy, setUndoBusy] = useState(false);
  const [notice, setNotice] = useState<Notice117 | null>(null);
  const [undoAlert, setUndoAlert] = useState<string | null>(null);
  const [favBusy, setFavBusy] = useState(false);
  const modelsRef = useRef(port.models);
  modelsRef.current = port.models;
  const busyRef = useRef(false);
  const favSeq = useRef(0);
  const bin = useBinMove555(port.bin);
  useEffect(() => {
    if (bin.moved && detail?.id === bin.moved.id) setDetail(null);
  }, [bin.moved, detail]);
  const selectedSizeRef = useRef<HTMLButtonElement | null>(null);

  const toggleFavorite = async (id: string) => {
    if (busyRef.current) return;
    const model = modelsRef.current.find((m) => m.id === id);
    if (!model) return;
    const seq = ++favSeq.current;
    busyRef.current = true;
    setFavBusy(true);
    try {
      await port.favorite(model);
      if (favSeq.current !== seq) return;
      setNotice({ id, text: model.favorite ? 'Quitado de Favoritos' : 'En Favoritos', expected: !model.favorite });
    } catch {
      if (favSeq.current === seq) setNotice(null);
    } finally {
      if (favSeq.current === seq) {
        busyRef.current = false;
        setFavBusy(false);
      }
    }
  };

  const undoFavorite = async () => {
    if (!notice || busyRef.current) return;
    const latest = modelsRef.current.find((m) => m.id === notice.id);
    if (!latest) {
      setNotice(null);
      return;
    }
    if (Boolean(latest.favorite) !== notice.expected) {
      setNotice(null);
      return;
    }
    const seq = ++favSeq.current;
    busyRef.current = true;
    setFavBusy(true);
    try {
      await port.favorite(latest);
      if (favSeq.current === seq) setNotice(null);
    } catch {
      if (favSeq.current === seq) setNotice(null);
    } finally {
      if (favSeq.current === seq) {
        busyRef.current = false;
        setFavBusy(false);
      }
    }
  };

  const handleOpen = (action: HomeAction117) => {
    switch (action.kind) {
      case 'favorite':
        void toggleFavorite(action.id);
        break;
      case 'bouquet':
        setEdit(null);
        setDetail({ id: action.id, sizeId: action.sizeId });
        break;
      case 'options':
        setEdit(null);
        setDetail({ id: action.id, sizeId: null });
        break;
      case 'start':
        quote(null);
        break;
      case 'supply':
        stock();
        break;
      case 'pending':
        pending();
        break;
      default:
        break;
    }
  };

  useEffect(() => {
    if (edit) { setUndo(null); setUndoAlert(null); }
  }, [edit]);

  useEffect(() => {
    if (!detail || presentationView !== 'separate') return;
    const chip = selectedSizeRef.current;
    if (!chip) return;
    if (typeof chip.scrollIntoView === 'function') {
      chip.scrollIntoView({ block: 'nearest' });
    }
    chip.focus({ preventScroll: true });
  }, [detail, presentationView]);

  const undoEdit = async () => {
    if (!undo || undoBusy || !port.canEdit) return;
    const latest = modelsRef.current.find((m) => m.id === undo.previous.id);
    if (!latest) { setUndoAlert('No se pudo deshacer: el ramo ya no está disponible.'); return; }
    if (JSON.stringify(modelFields(modelInputOf(latest))) !== JSON.stringify(modelFields(undo.expected))) { setUndoAlert('No se pudo deshacer: el ramo cambió después de guardar.'); return; }
    setUndoAlert(null);
    setUndoBusy(true);
    try {
      await port.save(latest, modelInputOf(undo.previous));
      setUndo(null);
      setDetail({ id: undo.previous.id, sizeId: undo.sizeId ?? null });
    } catch {
      setUndoAlert('No se pudo deshacer el cambio.');
    } finally {
      setUndoBusy(false);
    }
  };

  if (edit) {
    return (
      <>
        <style>{styles117}</style>
        <BouquetEdit117
          port={{
            ...port,
            save: async (base: ModelRecord | null, input: ModelInput) => {
              if (!base) throw new Error('No hay ramo base para guardar.');
              const saved = await port.save(base, input);
              setUndo({ previous: base, expected: input, sizeId: detail?.sizeId ?? null });
              return saved;
            },
          }}
          base={edit.base}
          sizeId={edit.sizeId}
          close={() => setEdit(null)}
          saved={(id, sizeId) => {
            setEdit(null);
            setDetail({ id, sizeId });
          }}
        />
      </>
    );
  }
  if (detail) {
    const model = port.models.find((m) => m.id === detail.id);
    if (!model) {
      return (
        <>
          <style>{styles117}</style>
          <div className={pageClass}>
            <div className="wrap">
              <button type="button" data-testid="bouquet-back" onClick={() => setDetail(null)} style={touch}>
                Volver
              </button>
              <p role="alert">No se encontró el ramo.</p>
            </div>
          </div>
        </>
      );
    }

    const bouquet = fromModel117(model);
    const sizes = bouquet.sizes;
    let sizeIndex = 0;
    if (detail.sizeId === null) {
      const found = sizes.findIndex((s) => s.id === null);
      sizeIndex = found >= 0 ? found : 0;
    } else {
      const found = sizes.findIndex((s) => s.id === detail.sizeId);
      sizeIndex = found >= 0 ? found : 0;
    }
    const chosen = sizes[sizeIndex];
    const chosenId = chosen ? chosen.id : detail.sizeId;
    const priced = pricedSize117(bouquet, chosenId, port.data.supplies, port.data.factors, port.data.season);
    const photo = port.data.photos?.get(model.id) ?? null;
    const recipe = chosen?.recipe ?? [];

    return (
      <>
        <style>{styles117}</style>
        <div className={pageClass}>
          <div className='wrap'>
            <header className='head'>
              <button type='button' className='link' data-testid='bouquet-back' onClick={() => setDetail(null)} style={touch}>
                Volver
              </button>
              <h1>{model.name}</h1>
            </header>
            {undo && undo.previous.id === model.id ? (
              <>
                <p role='status'>Ramo actualizado en el catálogo</p>
                {undoAlert ? <p role='alert'>{undoAlert}</p> : null}
                <button
                  className='btn light'
                  type='button'
                  id='bouquet-undo'
                  data-testid='bouquet-undo'
                  onClick={() => { void undoEdit(); }}
                  disabled={undoBusy || !port.canEdit}
                  aria-busy={undoBusy}
                  style={touch}
                >
                  Deshacer
                </button>
              </>
            ) : null}
            {port.canEdit ? (
              <div className='links'>
                <button
                  type='button'
                  className='btn'
                  data-testid='bouquet-edit'
                  onClick={() => setEdit({ base: model, sizeId: chosenId })}
                  style={touch}
                >
                  Editar ramo
                </button>
                {pageEdit ? (
                  <button
                    type='button'
                    className='link'
                    data-testid='bouquet-page-edit'
                    onClick={() => pageEdit(model.id)}
                    style={touch}
                  >
                    Ver en Mi página
                  </button>
                ) : null}
              </div>
            ) : null}
            {port.canEdit && bin.available ? (
              <button type='button' className='link red' data-testid='bouquet-bin' onClick={() => bin.open('model', model.id, model.name)} style={touch}>
                Mover a la papelera
              </button>
            ) : null}
            {bin.sheet}
            <div className='bouquetSplit'>
              <div className='beThumb'>
                {photo ? <img src={photo} alt={model.name} /> : <span>Sin foto</span>}
              </div>
              <div className='panel stack'>
                <div className='modelSizes' role='group' aria-label='Tamaños'>
                  {sizes.map((s, index) => (
                    <button
                      key={s.id ?? `normal-${index}`}
                      ref={index === sizeIndex ? selectedSizeRef : undefined}
                      type='button'
                      className={`chip${index === sizeIndex ? ' on active' : ''}`}
                      data-testid={`bouquet-size-${index}`}
                      data-size-id={
                        presentationView === 'separate'
                          ? (s.id ?? '')
                          : undefined
                      }
                      aria-pressed={index === sizeIndex}
                      onClick={() => setDetail({ id: model.id, sizeId: s.id })}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                {priced ? (
                  <div className='stack'>
                    <div className='priceRow'>
                      <span>Precio · {port.data.factors.find(f => f.isBase)?.label ?? 'Normal'}</span> <strong>{formatMoney(priced.priceCents)}</strong>
                    </div>
                    <div className='priceRow'>
                      <span>Costo</span> <strong>{formatMoney(priced.costCents)}</strong>
                    </div>
                  </div>
                ) : (
                  <p role='alert'>Costo pendiente de confirmar.</p>
                )}
                <h2>¿Qué lleva este ramo?</h2>
                {recipe.length > 0 ? (
                  <ul>
                    {recipe.map((line, index) => {
                      const material = port.items.find((item) => item.id === line.materialId);
                      const name = material?.name ?? 'Insumo no disponible';
                      const pricedLine = priced?.lines[index];
                      const pricedRecord = pricedLine as unknown as PricedRecipeLine117 | undefined;
                      const pricedUnit = pricedLineUnit117(pricedRecord, line);
                      const presentation =
                        line.presentationId != null
                          ? material?.presentations?.find((entry) => entry.id === line.presentationId)
                          : undefined;
                      const presentationUnit = nonEmptyText117(presentation?.recipeUnit);
                      const presentationLabel = nonEmptyText117(presentation?.label);
                      const qty = pricedLine?.qty ?? line.qty;
                      const unit = recipeLineUnit117(
                        line.measure,
                        pricedUnit,
                        presentationUnit,
                        material?.recipeUnit,
                      );
                      return (
                        <li key={`${line.materialId}-${index}`}>
                          {name}: {qty} {unit}{presentationLabel ? ` · ${presentationLabel}` : ''}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p>Sin flores ni insumos.</p>
                )}
                <button
                  type='button'
                  className='btn light'
                  data-testid='bouquet-quote'
                  disabled={!priced}
                  onClick={() => quote({ id: model.id, sizeId: chosenId })}
                  style={touch}
                >
                  Cotizar este ramo
                </button>
                <small>En la cotización podrás ajustar la receta y guardarla como otro ramo.</small>
              </div>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <style>{styles117}</style>
      <div className={pageClass}>
        <div className="wrap">
          <header className='head'>
            <button type='button' className='link' data-testid='bouquet-back' onClick={back} style={touch}>
              Volver
            </button>
            <h1>Administrar ramos</h1>
            {port.canEdit ? (
              <button type='button' className='btn' data-testid='bouquet-new' onClick={() => quote(null)} style={touch}>
                Nuevo ramo
              </button>
            ) : null}
          </header>
          {bin.notice}
          {notice ? (
            <div role='status' aria-live='polite'>
              <span>{notice.text}</span>
              <button
                type='button'
                className='link'
                data-testid='bouquet-undo'
                onClick={() => {
                  void undoFavorite();
                }}
                disabled={favBusy}
                style={touch}
              >
                Deshacer
              </button>
            </div>
          ) : null}
          <HomeCatalog117
            admin={true}
            look={{ night: false, width: Math.max(320, width - 40), scale: 1, fonts: true }}
            data={port.data}
            onOpen={handleOpen}
          />
        </div>
      </div>
    </>
  );
}

export function SaveBouquet117({ port, part, initialName, close, done }: SaveBouquetProps117) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [name, setName] = useState(initialName ? `${initialName} especial` : '');
  const [usePhoto, setUsePhoto] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open && typeof dialog.showModal === 'function') dialog.showModal();
    const onCancel = (event: Event) => {
      event.preventDefault();
      close();
    };
    dialog.addEventListener('cancel', onCancel);
    return () => dialog.removeEventListener('cancel', onCancel);
  }, [close]);

  const sourceModel = part.model ? (port.models.find((m) => m.id === part.model) ?? null) : null;
  const sizeLabel = (() => {
    if (!sourceModel) return 'Único';
    return fromModel117(sourceModel).sizes.find((s) => s.id === part.size)?.label ?? 'Normal';
  })();
  const photoKey = usePhoto && part.photoKey ? part.photoKey : (sourceModel?.photoKey ?? null);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const input = fromPart117(part, name, photoKey, sizeLabel);
      const id = await port.save(null, input);
      done(id, name.trim());
    } catch {
      setError('No se pudo guardar el ramo. Inténtalo de nuevo. Si el nombre ya existe o está duplicado, elige otro.');
      setSaving(false);
    }
  };

  return (
    <>
      <style>{styles117}</style>
      <div className={pageClass}>
        <dialog ref={dialogRef} className='clientDialog' aria-labelledby='bouquet-save-title'>
          <form
            className='clientForm stack'
            onSubmit={(event) => {
              void submit(event);
            }}
          >
            <h2 id='bouquet-save-title'>Guardar en Ramos</h2>
            <label className='fieldStack'>
              <span>Nombre nuevo</span>
              <input
                data-testid='bouquet-name-new'
                value={name}
                onChange={(event) => setName(event.target.value)}
                style={inputStyle}
                autoFocus
              />
            </label>
            {part.photoKey ? (
              <label className='checkRow'>
                <input
                  type='checkbox'
                  data-testid='bouquet-use-photo'
                  checked={usePhoto}
                  onChange={(event) => setUsePhoto(event.target.checked)}
                  style={{ width: 20, height: 20, margin: 0, flex: '0 0 auto' }}
                />
                <span>Usar la referencia como foto de catálogo</span>
              </label>
            ) : null}
            <div role='alert'>{error}</div>
            <div className='dialogActions'>
              <button type='button' className='btn light' onClick={close} style={touch}>
                Cancelar
              </button>
              <button type='submit' className='btn' data-testid='bouquet-save-new' disabled={saving} style={touch}>
                Guardar ramo
              </button>
            </div>
          </form>
        </dialog>
      </div>
    </>
  );
}
