import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useWindowDimensions } from 'react-native';
import { answerStyle117 } from './answerStyle117';
import { clientStyle117 } from './clientStyle117';
import { materialStyle117 } from './materialStyle117';
import { BouquetEdit117 } from './BouquetEdit117.web';
import type { BouquetPort117, BouquetsProps117, SaveBouquetProps117 } from '../catalog/bouquetTypes117';
import { modelFields, modelInputOf } from '../catalog/repository';
import type { ModelInput, ModelRecord } from '../catalog/repository';
import type { HomeAction117 } from './quoteHome117';
import type { Part117 } from '../../../shared/src/domain/quote-options117';
import { fromModel117, pricedSize117, visibleSizes118 } from '../../../shared/src/domain/bouquet-size117';
import type { Bouquet117, Size117 } from '../../../shared/src/domain/bouquet-size117';
import { normalizeName } from '../../../shared/src/domain/catalog';
import { formatMoney } from '../catalog/format';
import { fromPart117 } from '../catalog/bouquetForm117';
import { binStyle555, useBinMove555 } from './MoveToBin555.web';
import { usePresentationView117 } from './usePresentationView117';
import { catalogoV118Style } from './catalogoV118Style';
import { BouquetPhotoV118 } from './BouquetPhotoV118';
import { BouquetSizeDrawing118, EyeGlyph118 } from './BouquetSizeDrawing118';
import { MaterialIcon118 } from './MaterialGlyph118';
import { registrarFilaGestos118 } from './gestosWeb118';
import { activarControlHermano118, controlHermano118, hayDomGestos118 } from './gestosAdaptadores118';
import { crearSpecRamoAdmin118 } from './gestosFilas118';

const pageClass = 'answer117 people117 stock117 ck118';
const styles117 = answerStyle117 + clientStyle117 + materialStyle117 + binStyle555 + catalogoV118Style + `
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
.ck118 .k18-rd .k18-tallo{fill:none;stroke:#6a7a62;stroke-width:1.6;stroke-linecap:round}
.ck118 .k18-rd .k18-fl0{fill:#d98b9a}.ck118 .k18-rd .k18-fl1{fill:#e8b86a}.ck118 .k18-rd .k18-fl2{fill:#e9d8c4}
.ck118 .k18-rd .k18-fc{fill:#fff8ec}
.ck118 .k18-rd .k18-pap{fill:#f3e3cc;stroke:#cbb896;stroke-width:1.2}
.ck118 .k18-rd .k18-lazo{fill:none;stroke:#b96e7b;stroke-width:1.3;stroke-linecap:round}
.ck118 .k18-rd-off{opacity:.55}
.ck118 .k18-ojo{width:1.1em;height:1.1em;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}
.ck118 .k18-aviso .k18-ojo{color:var(--k-gold);margin-top:2px}
.ck118 .k18-ed{display:grid;gap:16px;min-width:0}
@media(min-width:851px){
  .ck118 .k18-ed{grid-template-columns:minmax(0,1fr)}
  .ck118 .k18-ed.k18-abierto{grid-template-columns:minmax(0,1fr) minmax(280px,360px);align-items:start}
  .ck118 .k18-ed.k18-abierto .k18-panel{position:sticky;inset:auto;left:auto;right:auto;width:auto;height:auto;max-height:calc(100vh - 40px);border:1px solid var(--k-rule);border-radius:16px;overflow:hidden}
}
.ck118 .k18-fam{display:grid;gap:6px;padding:8px 0;border-bottom:1px solid var(--k-rule)}
.ck118 .k18-fam-h{display:flex;align-items:center;gap:10px;min-width:0}
.ck118 .k18-fam-h .k2-mid{flex:1;min-width:0;display:grid;gap:2px}
.ck118 .k18-sws{display:flex;flex-wrap:wrap;gap:6px}
.ck118 .k18-sw{position:relative;appearance:none;display:inline-flex;align-items:center;gap:6px;min-height:48px;max-width:100%;padding:6px 12px;border:1px solid var(--k-edge);border-radius:10px;background:var(--k-raised);color:var(--k-ink);font:inherit;font-weight:600}
.ck118 .k18-sw-t{overflow-wrap:anywhere;text-align:left}
.ck118 .k18-sw.k18-lleva,.ck118 .k18-it.k18-lleva{background:color-mix(in srgb,var(--k-sel) 10%,transparent)}
.ck118 .k18-cuenta{flex:none;min-width:1.7rem;text-align:center;font-variant-numeric:tabular-nums;color:var(--k-gold)}
.ck118 .k18-it .ico{width:2rem;height:2rem}
.ck118 .k18-it .k18-mas{flex:none;width:2rem;height:2rem;border-radius:50%;border:1px solid var(--k-rule);display:grid;place-items:center;font-size:1.15rem;line-height:1}
.ck118 .k18-ult{display:flex;align-items:center;gap:10px;min-width:0}
.ck118 .k18-ult>span:not(.ico){flex:1;min-width:0;display:grid;gap:1px}
.ck118 .k18-ult small{color:var(--k-dim);font-size:.85rem}
.ck118 .k18-volver{appearance:none;border:0;background:none;padding:0;min-height:48px;display:inline-flex;align-items:center;gap:6px;color:var(--k-link);font:inherit;font-weight:600}
.ck118 .k18-nueva{padding-top:8px}
.ck118 .k18-photo-url .beThumb{aspect-ratio:4/3}
.ck118 .k18-card{min-width:0}
.ck118 .k18-card .k18-card-main{gap:6px}
.ck118 .k18-card .k18-pr b{font-weight:600;color:var(--k-ink)}
.ck118 .k18-sel .k18-rd{transform:scale(1.05)}
.ck118 .k18-tam.k18-sel{box-shadow:0 0 0 1.5px var(--k-ink),0 8px 16px -12px #18355155;transform:translateY(-2px)}
.ck118 .k18-tam{display:grid;justify-items:center;align-content:start;gap:2px;min-height:8.8rem;padding:.6rem .4rem .65rem;border-radius:12px;background:var(--k-raised);box-shadow:0 0 0 1px var(--k-rule);color:var(--k-ink);font:inherit;cursor:pointer}
.ck118 .k18-tam.k18-off{opacity:.75}
.ck118 .k18-tam .kw{font:500 1.02rem/1.2 "Libre Caslon Text",Caslon,Georgia,serif;overflow-wrap:anywhere}
.ck118 .k18-tam-p{font-size:.88rem;font-variant-numeric:tabular-nums}
.ck118 .k18-tam-e{display:inline-flex;align-items:center;gap:4px;font-size:.72rem;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--k-green)}
.ck118 .k18-tam.k18-off .k18-tam-e{color:var(--k-dim)}
.ck118 .k18-tam.k18-tam-mas{border:1.5px dashed var(--k-rule2);box-shadow:none;background:none;place-content:center;color:var(--k-dim);font-weight:600}
.ck118 .k18-tams{display:grid;grid-template-columns:repeat(auto-fill,minmax(6.8rem,1fr));gap:10px}
.ck118 .k18-rd{width:3.6rem;height:3.6rem;fill:none;overflow:visible}
.ck118 .k18-libreta .k8-line .k8-amt{flex:none;font-variant-numeric:tabular-nums;font-size:.95rem}
.ck118 .k18-libreta .beRow{display:grid;grid-template-columns:minmax(0,1fr) 145px;gap:8px 14px;align-items:end;padding:10px 0;border-bottom:1px solid #d9e2ec;min-width:0}
@media(max-width:1100px){.ck118 .k18-libreta .beRow{grid-template-columns:minmax(0,1fr)}}
.ck118 .k18-libreta .beRow .beLineInfo{grid-column:1/-1;display:flex;gap:8px;align-items:flex-start;min-width:0}
.ck118 .k18-libreta .beRow .beLineInfo .beText{display:grid;gap:2px;min-width:0;flex:1}
.ck118 .k18-libreta .beRow .beLineInfo .ico{flex:none}
.ck118 .k18-libreta .beRow .beQtyWrap,.ck118 .k18-libreta .beRow .beMeasure{display:grid;gap:2px;min-width:0}
.ck118 .k18-libreta .beRow .beMeasure select{width:100%}
.ck118 .k18-libreta .beRow .beStepper{display:flex;align-items:center;gap:4px;flex-wrap:nowrap}
.ck118 .k18-libreta .beRow .beStepper .btn{min-width:48px;min-height:48px;padding:0;display:inline-flex;align-items:center;justify-content:center}
.ck118 .k18-libreta .beRow .beStepper input{width:100%;min-width:0;text-align:center;padding:6px}
.ck118 .k18-ficha .k18-photo{max-width:360px;width:100%}
.ck118 .k18-ficha .k8-top{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start}
.ck118 .k18-ficha .k18-nums{flex:1;min-width:min(100%,12rem);display:grid;gap:8px}
.ck118 .k8-edit .k18-who{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-start}
.ck118 .k18-whof{flex:1;min-width:min(100%,12rem);display:grid;gap:8px}
.ck118 .k8-edit .k18-mini{width:7.5rem;flex:none}
.ck118 .k18-edit-tools{margin-top:2px}
`;

const touch = { minHeight: 48, minWidth: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 } as const;
const inputStyle = { minHeight: 48, width: '100%', boxSizing: 'border-box' } as const;

type Detail117 = { id: string; sizeId: string | null };
type Notice117 = { id: string; text: string; expected: boolean };
type Edit117 = { base: ModelRecord; sizeId: string | null };
type PricedRecipeLine117 = { materialId?: unknown; presentationId?: unknown; recipeUnit?: unknown };
type AdminFilter118 = { kind: 'all' } | { kind: 'favorites' } | { kind: 'review' } | { kind: 'flower'; key: string };
type AdminItem118 = {
  model: ModelRecord;
  bouquet: Bouquet117;
  visible: Size117[];
  hiddenCount: number;
  review: boolean;
  minCents: number | null;
  families: Set<string>;
  search: string;
};
type Family118 = { key: string; name: string; count: number };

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

function familyLabel118(key: string): string {
  return key === '*mix' ? 'Dos o más flores' : key.replace(/^f:/, '');
}

function FlowerPicker118({
  families,
  selected,
  onChoose,
  onClose,
}: {
  families: readonly Family118[];
  selected: string | null;
  onChoose: (key: string) => void;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    return () => {
      if (!dialog.open) return;
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    };
  }, []);
  return (
    <dialog
      ref={dialogRef}
      className="k18-dialog"
      aria-labelledby="flowerPickerTitle"
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="k18-dialog-box">
        <h2 id="flowerPickerTitle">Filtrar por flor</h2>
        <div className="k2-list">
          {families.map((family) => (
            <button
              key={family.key}
              type="button"
              className="k3-opt"
              role="radio"
              aria-checked={selected === family.key}
              onClick={() => { onChoose(family.key); onClose(); }}
            >
              <span>{familyLabel118(family.key)}</span>
              <small>{family.count}</small>
            </button>
          ))}
        </div>
        <div className="k18-dialog-actions">
          <button type="button" className="ck-btn ck-secondary" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </dialog>
  );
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
  const [adminQuery, setAdminQuery] = useState('');
  const [adminFilter, setAdminFilter] = useState<AdminFilter118>({ kind: 'all' });
  const [flowerOpen, setFlowerOpen] = useState(false);
  const flowerTriggerRef = useRef<HTMLButtonElement | null>(null);
  const modelsRef = useRef(port.models);
  modelsRef.current = port.models;
  const quoteRef = useRef(quote);
  quoteRef.current = quote;
  const busyRef = useRef(false);
  const favSeq = useRef(0);
  const bin = useBinMove555(port.bin);
  const portRef = useRef(port);
  portRef.current = port;
  const pageEditRef = useRef(pageEdit);
  pageEditRef.current = pageEdit;
  const binOpenRef = useRef(bin.open);
  binOpenRef.current = bin.open;
  const binDisponibleRef = useRef(bin.available);
  binDisponibleRef.current = bin.available;
  const binSheetRef = useRef(bin.sheet !== null);
  binSheetRef.current = bin.sheet !== null;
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

  useEffect(() => {
    if (!hayDomGestos118()) return;
    const modeloDe = (el: HTMLElement) => {
      const id = el.getAttribute('data-gestos-catalogo') ?? '';
      if (!id) return null;
      return modelsRef.current.find((model) => model.id === id && model.active) ?? null;
    };
    const datosCotizar = (model: ModelRecord): { sizeId: string | null } | null => {
      let bouquet: Bouquet117;
      try {
        bouquet = fromModel117(model);
      } catch {
        return null;
      }
      const sizeId = bouquet.sizes.find((size) => size.id === null)?.id ?? bouquet.sizes[0]?.id ?? null;
      const chosen = bouquet.sizes.find((size) => size.id === sizeId);
      if (chosen?.hidden === true) return null;
      const data = portRef.current.data;
      const priced = pricedSize117(bouquet, sizeId, data.supplies, data.factors, data.season);
      return priced ? { sizeId } : null;
    };
    const spec = crearSpecRamoAdmin118({
      ramoDe: (el) => {
        const model = modeloDe(el);
        return model ? { id: model.id, name: model.name, favorite: model.favorite === true } : null;
      },
      puede: () => !binSheetRef.current,
      cotizar: (ramo) => {
        const model = modelsRef.current.find((item) => item.id === ramo.id);
        const datos = model ? datosCotizar(model) : null;
        if (datos) quoteRef.current({ id: ramo.id, sizeId: datos.sizeId });
      },
      puedeCotizar: (ramo) => {
        const model = modelsRef.current.find((item) => item.id === ramo.id);
        return !!model && !!datosCotizar(model);
      },
      editar: (ramo) => {
        if (!portRef.current.canEdit) return;
        const model = modelsRef.current.find((item) => item.id === ramo.id);
        if (model) setEdit({ base: model, sizeId: null });
      },
      puedeEditar: () => portRef.current.canEdit,
      verReceta: (ramo) => {
        setEdit(null);
        setDetail({ id: ramo.id, sizeId: null });
      },
      favorito: (el) => { activarControlHermano118(el, '.k18-fav'); },
      puedeFavorito: (el) => {
        const favorito = controlHermano118(el, '.k18-fav');
        return !!favorito && !favorito.hasAttribute('disabled') && favorito.getAttribute('aria-disabled') !== 'true';
      },
      verEnPagina: (ramo) => { pageEditRef.current?.(ramo.id); },
      puedePagina: () => portRef.current.canEdit && typeof pageEditRef.current === 'function',
      moverPapelera: (ramo) => { binOpenRef.current('model', ramo.id, ramo.name); },
      puedePapelera: () => portRef.current.canEdit && binDisponibleRef.current,
    });
    const desregistrar = registrarFilaGestos118(spec);
    return () => { desregistrar(); };
  }, []);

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
            <div className="ck-wrap">
              <button type="button" className="ck-link" data-testid="bouquet-back" onClick={() => setDetail(null)}>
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
    const chosenHidden = chosen?.hidden === true;

    return (
      <>
        <style>{styles117}</style>
        <div className={pageClass} data-workshop-screen="Bouquets117">
          <div className="ck-wrap">
            <header className="ck-head">
              <button type="button" className="ck-link" data-testid="bouquet-back" onClick={() => setDetail(null)}>
                Volver
              </button>
              <h1>{model.name}</h1>
              {port.canEdit ? (
                <div className="ck-actions">
                  <button
                    type="button"
                    className="ck-btn"
                    data-testid="bouquet-edit"
                    onClick={() => setEdit({ base: model, sizeId: chosenId })}
                  >
                    Editar
                  </button>
                </div>
              ) : null}
            </header>
            {undo && undo.previous.id === model.id ? (
              <div className="k3-say">
                <p role="status">Ramo actualizado en el catálogo</p>
                {undoAlert ? <p role="alert">{undoAlert}</p> : null}
                <button
                  className="ck-btn ck-secondary"
                  type="button"
                  id="bouquet-undo"
                  data-testid="bouquet-undo"
                  onClick={() => { void undoEdit(); }}
                  disabled={undoBusy || !port.canEdit}
                  aria-busy={undoBusy}
                >
                  Deshacer
                </button>
              </div>
            ) : null}
            {chosenHidden ? (
              <p className="k18-aviso">
                <EyeGlyph118 open={false} />
                <span><b>{chosen?.label ?? 'Esta talla'} está oculto.</b> No sale al cotizar; lo pones a la venta desde Editar.</span>
              </p>
            ) : null}
            <div className="k18-ficha">
              <BouquetPhotoV118
                className="k18-photo"
                src={photo}
                alt={model.name}
              />
              <div className="k18-info">
                {sizes.length > 1 ? (
                  <div className="k18-tams" role="radiogroup" aria-label="Tamaños">
                    {sizes.map((s, index) => {
                      const sizePriced = pricedSize117(bouquet, s.id, port.data.supplies, port.data.factors, port.data.season);
                      const selected = index === sizeIndex;
                      return (
                        <button
                          key={s.id ?? `normal-${index}`}
                          ref={selected ? selectedSizeRef : undefined}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`${s.label}${s.hidden ? ', oculto' : ''}`}
                          className={`k18-tam${selected ? ' k18-sel' : ''}${s.hidden ? ' k18-off' : ''}`}
                          data-testid={`bouquet-size-${index}`}
                          data-size-id={presentationView === 'separate' ? (s.id ?? '') : undefined}
                          aria-pressed={selected}
                          onClick={() => setDetail({ id: model.id, sizeId: s.id })}
                        >
                          <BouquetSizeDrawing118 index={index} total={sizes.length} hidden={s.hidden} />
                          <span className="kw">{s.label}</span>
                          <span className="k18-tam-p">{sizePriced ? formatMoney(sizePriced.priceCents) : 'Costo por revisar'}</span>
                          <span className="k18-tam-e">
                            {s.hidden ? <EyeGlyph118 open={false} /> : null}
                            {s.hidden ? 'Oculto' : 'A la venta'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="k8-one">{chosen?.label ?? 'Normal'}</p>
                )}
                <div className="k8-top">
                  <div className="k18-nums">
                    {priced ? (
                      <>
                        <p className="k8-ref">Precio · {port.data.factors.find(f => f.isBase)?.label ?? 'Normal'}</p>
                        <p className="k18-price">{formatMoney(priced.priceCents)}</p>
                        <dl className="k18-kv">
                          <div><dt>Costo</dt><dd>{formatMoney(priced.costCents)}</dd></div>
                          <div><dt>Ganancia</dt><dd>{formatMoney(priced.priceCents - priced.costCents)}</dd></div>
                        </dl>
                      </>
                    ) : (
                      <p role="alert">Costo por revisar. Confirma el costo de los insumos.</p>
                    )}
                  </div>
                </div>
                <section className="k18-libreta" aria-label="Receta del ramo">
                  <h2 className="k18-lib-h">
                    <span>Receta del ramo</span>
                    <small>{chosen?.label ?? ''} · {recipe.length} {recipe.length === 1 ? 'cosa' : 'cosas'}</small>
                  </h2>
                  {recipe.length > 0 ? (
                    recipe.map((line, index) => {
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
                      const amountCents = pricedLine
                        ? null
                        : null;
                      return (
                        <div className="k8-line" key={`${line.materialId}-${index}`} data-k8l={line.materialId}>
                          <MaterialIcon118 kind={material?.kind} name={name} icon={material?.icon} color={material?.color} />
                          <span className="k2-mid">
                            <span className="k2-name">{name}</span>
                            <small>
                              {qty} {unit}{presentationLabel ? ` · ${presentationLabel}` : ''}
                            </small>
                          </span>
                          {amountCents != null ? <span className="k8-amt">{formatMoney(amountCents)}</span> : null}
                        </div>
                      );
                    })
                  ) : (
                    <p className="k2-none">Sin flores ni insumos.</p>
                  )}
                </section>
                <button
                  type="button"
                  className="ck-btn"
                  data-testid="bouquet-quote"
                  disabled={!priced || chosenHidden}
                  onClick={() => quote({ id: model.id, sizeId: chosenId })}
                >
                  Cotizar este ramo
                </button>
                <small>En la cotización podrás ajustar la receta y guardarla como otro ramo.</small>
                {port.canEdit && pageEdit ? (
                  <button
                    type="button"
                    className="k2-row k8-page"
                    data-testid="bouquet-page-edit"
                    onClick={() => pageEdit(model.id)}
                  >
                    <MaterialIcon118 kind="flor" name="Tu página" />
                    <span className="k2-mid">
                      <span className="k2-name">Tu página</span>
                      <small>Se ve en tu página</small>
                    </span>
                  </button>
                ) : null}
                {port.canEdit && bin.available ? (
                  <button
                    type="button"
                    className="ck-link ck-danger"
                    data-testid="bouquet-bin"
                    onClick={() => bin.open('model', model.id, model.name)}
                  >
                    Mover a la papelera
                  </button>
                ) : null}
              </div>
            </div>
            {bin.sheet}
          </div>
        </div>
      </>
    );
  }

  const supplies = port.data.supplies;
  const factors = port.data.factors;
  const season = port.data.season;
  const familiesMap = new Map<string, Family118>();
  const adminItems: AdminItem118[] = [];
  for (const model of port.models) {
    if (!model.active) continue;
    let bouquet: Bouquet117;
    try {
      bouquet = fromModel117(model);
    } catch {
      continue;
    }
    const visible = visibleSizes118(bouquet);
    const prices = visible.map((size) => pricedSize117(bouquet, size.id, supplies, factors, season));
    const review = prices.some((price) => price === null);
    const amounts = prices.flatMap((price) => (price ? [price.priceCents] : []));
    const minCents = review || amounts.length === 0 ? null : Math.min(...amounts);
    const bouquetFamilies = new Set<string>();
    const searchParts: string[] = [model.name, bouquet.group ?? '', model.description ?? ''];
    for (const size of visible) {
      searchParts.push(size.label);
      for (const line of size.recipe) {
        const material = supplies.get(line.materialId);
        if (!material) continue;
        searchParts.push(material.name, material.kind ?? '');
        if (material.kind === 'flor') {
          const display = (material.family ?? material.name).trim() || material.name;
          const key = `f:${normalizeName(display)}`;
          bouquetFamilies.add(key);
          searchParts.push(display);
          const previous = familiesMap.get(key);
          familiesMap.set(key, { key, name: display, count: (previous?.count ?? 0) + 1 });
        }
      }
    }
    if (bouquetFamilies.size > 1) {
      bouquetFamilies.add('*mix');
      const previous = familiesMap.get('*mix');
      familiesMap.set('*mix', { key: '*mix', name: 'Mixtos', count: (previous?.count ?? 0) + 1 });
    }
    adminItems.push({
      model,
      bouquet,
      visible,
      hiddenCount: bouquet.sizes.length - visible.length,
      review,
      minCents,
      families: bouquetFamilies,
      search: normalizeName(searchParts.join(' ')),
    });
  }
  const families = Array.from(familiesMap.values()).sort((a, b) => {
    const am = a.key === '*mix' ? 0 : 1;
    const bm = b.key === '*mix' ? 0 : 1;
    if (am !== bm) return am - bm;
    return b.count - a.count || a.name.localeCompare(b.name, 'es');
  });
  const reviewCount = adminItems.filter((item) => item.review).length;
  const favCount = adminItems.filter((item) => item.model.favorite === true).length;
  const allCount = adminItems.length;
  const activeFilter: AdminFilter118 =
    adminFilter.kind === 'review' && reviewCount === 0 ? { kind: 'all' }
      : adminFilter.kind === 'flower' && !families.some((family) => family.key === adminFilter.key) ? { kind: 'all' }
        : adminFilter;
  const sought = normalizeName(adminQuery);
  const filteredItems = adminItems.filter((item) => {
    if (activeFilter.kind === 'favorites' && item.model.favorite !== true) return false;
    if (activeFilter.kind === 'review' && !item.review) return false;
    if (activeFilter.kind === 'flower' && !item.families.has(activeFilter.key)) return false;
    if (sought !== '' && !item.search.includes(sought)) return false;
    return true;
  });

  const clearAdmin = () => {
    setAdminFilter({ kind: 'all' });
    setAdminQuery('');
  };

  return (
    <>
      <style>{styles117}</style>
      <div className={pageClass} data-workshop-screen="Bouquets117">
        <div className="ck-wrap">
          <header className="ck-head">
            <button type="button" className="ck-link" data-testid="bouquet-back" onClick={back}>
              Volver
            </button>
            <h1>Administrar ramos</h1>
            {port.canEdit ? (
              <div className="ck-actions">
                <button type="button" className="ck-btn ck-small" data-testid="bouquet-new" onClick={() => quote(null)}>
                  Nuevo ramo
                </button>
              </div>
            ) : null}
          </header>
          {bin.notice}
          {notice ? (
            <div className="k3-say" role="status" aria-live="polite">
              <span>{notice.text}</span>
              <button
                type="button"
                className="ck-link"
                data-testid="bouquet-undo"
                onClick={() => { void undoFavorite(); }}
                disabled={favBusy}
              >
                Deshacer
              </button>
            </div>
          ) : null}
          <div className="k18-cat">
            <div className="k18-buscar">
              <div className="ck-search">
                <span aria-hidden="true">⌕</span>
                <input
                  data-testid="home-search"
                  type="search"
                  aria-label="Busca un ramo o una flor"
                  placeholder="Busca un ramo o una flor"
                  value={adminQuery}
                  onChange={(event) => setAdminQuery(event.target.value)}
                />
                {adminQuery !== '' ? (
                  <button
                    type="button"
                    className="ck-link"
                    aria-label="Limpiar búsqueda"
                    onClick={() => setAdminQuery('')}
                  >
                    ×
                  </button>
                ) : null}
              </div>
              <button
                ref={flowerTriggerRef}
                type="button"
                className="k18-fbtn"
                data-testid="home-flowers"
                aria-haspopup="dialog"
                aria-pressed={activeFilter.kind === 'flower'}
                aria-label="Filtrar por flor"
                onClick={() => setFlowerOpen(true)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>
                <span>Por flor</span>
              </button>
            </div>
            <div className="ck-segment" role="radiogroup" aria-label="Qué ramos ver">
              <button
                type="button"
                role="radio"
                className="ck-seg-btn"
                data-testid="home-all"
                aria-checked={activeFilter.kind === 'all'}
                aria-pressed={activeFilter.kind === 'all'}
                onClick={() => setAdminFilter({ kind: 'all' })}
              >
                Todos <span className="k18-n">{allCount}</span>
              </button>
              <button
                type="button"
                role="radio"
                className="ck-seg-btn"
                data-testid="home-favorites"
                aria-checked={activeFilter.kind === 'favorites'}
                aria-pressed={activeFilter.kind === 'favorites'}
                onClick={() => setAdminFilter({ kind: 'favorites' })}
              >
                Favoritos <span className="k18-n">{favCount}</span>
              </button>
              {reviewCount > 0 || activeFilter.kind === 'review' ? (
                <button
                  type="button"
                  role="radio"
                  className="ck-seg-btn"
                  data-testid="home-review"
                  aria-checked={activeFilter.kind === 'review'}
                  aria-pressed={activeFilter.kind === 'review'}
                  onClick={() => setAdminFilter({ kind: 'review' })}
                >
                  Por revisar <span className="k18-n">{reviewCount}</span>
                </button>
              ) : null}
            </div>
            {activeFilter.kind === 'flower' ? (
              <p className="k18-activo">
                <span>Con {familyLabel118(activeFilter.key).toLocaleLowerCase('es')}</span>
                <button type="button" className="ck-link" onClick={() => setAdminFilter({ kind: 'all' })}>
                  Limpiar filtro
                </button>
              </p>
            ) : null}
            {filteredItems.length === 0 ? (
              <div className="ck-empty">
                <p>{adminItems.length === 0 ? 'Aún no tienes ramos.' : 'No encontramos ramos con ese filtro.'}</p>
                {adminItems.length === 0 && port.canEdit ? (
                  <button type="button" className="ck-btn" onClick={() => quote(null)}>Nuevo ramo</button>
                ) : adminItems.length > 0 ? (
                  <button type="button" className="ck-btn ck-secondary" data-testid="home-clear" onClick={clearAdmin}>
                    Ver todos
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="k18-grid" data-testid="home-gallery">
                {filteredItems.map((item, index) => {
                  const { model, visible, hiddenCount, review, minCents } = item;
                  const priceText = review || minCents === null
                    ? (review ? 'Costo por revisar' : 'Sin receta')
                    : `${visible.length > 1 ? 'Desde ' : ''}${formatMoney(minCents)}`;
                  const hint = review ? 'Costo por revisar' : priceText;
                  const sizeText = `${visible.length} ${visible.length === 1 ? 'tamaño' : 'tamaños'}${hiddenCount > 0 ? ` · ${hiddenCount} ${hiddenCount === 1 ? 'oculto' : 'ocultos'}` : ''}`;
                  return (
                    <article className="k18-card" key={model.id}>
                      <button
                        type="button"
                        className="k18-card-main"
                        data-testid={`home-card-${index}`}
                        data-gestos-catalogo={model.id}
                        aria-label={`${model.name}, ${hint}`}
                        onClick={() => { setEdit(null); setDetail({ id: model.id, sizeId: null }); }}
                      >
                        <BouquetPhotoV118
                          src={port.data.photos?.get(model.id) ?? null}
                          alt={model.name}
                        />
                        <span className="cap">
                          <span>
                            <span className="serif">{model.name}</span>
                            {review ? <small className="k8-rev">Costo por revisar</small> : <small className="k18-pr">{priceText}</small>}
                            <small className="k18-tm">{sizeText}</small>
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="k18-fav"
                        aria-label={`Favorito ${model.name}`}
                        aria-pressed={model.favorite === true}
                        disabled={favBusy}
                        onClick={() => { void toggleFavorite(model.id); }}
                      >
                        <span aria-hidden="true">{model.favorite ? '★' : '♡'}</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
          {flowerOpen ? (
            <FlowerPicker118
              families={families}
              selected={activeFilter.kind === 'flower' ? activeFilter.key : null}
              onChoose={(key) => setAdminFilter({ kind: 'flower', key })}
              onClose={() => {
                setFlowerOpen(false);
                flowerTriggerRef.current?.focus({ preventScroll: true });
              }}
            />
          ) : null}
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
