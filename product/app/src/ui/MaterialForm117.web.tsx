import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent, SyntheticEvent } from "react";
import {
  beginForm117,
  newPresentation117,
  packageUnit117,
  prepareForm117,
  presentationUnitCost117,
  price117,
} from "../catalog/materialForm117";
import type { Form117, PresentationForm117 } from "../catalog/materialForm117";
import { formatMoney, moneyInput } from "../catalog/format";
import type { MaterialFormProps117, MaterialPresentationBinRequest117 } from "../catalog/materialTypes117";
import { materialInputOf } from "../catalog/repository";
import type { MaterialRecord } from "../catalog/repository";
import type { PresentationBinChangeResult117 } from "../catalog/materials117";
import type { MaterialPresentation } from "../../../shared/src/domain/material-presentations";
import { binPresentation, isBinnedPresentation, restorePresentation } from "../../../shared/src/domain/presentation-bin117";
import { PresentationBinNotice117, PRESENTATION_BIN_TEXT117 } from "./PresentationBinNotice117.web";
import { MergeMaterials117 } from "./MergeMaterials117.web";
import {
  loadMergeReceipt117,
  mergeReceiptFor117,
  saveMergeReceipt117,
  type MaterialMergeReceiptSummary117,
} from "./mergeMaterialsTypes117";

const MENU_ITEM117 = {
  minHeight: 48,
  width: "100%",
  padding: "10px 12px",
  border: 0,
  borderRadius: 4,
  background: "transparent",
  color: "inherit",
  font: "inherit",
  fontWeight: 600,
  textAlign: "left",
  cursor: "pointer",
  whiteSpace: "normal",
  overflowWrap: "anywhere",
} as const;

const KIND_LABELS: Record<string, string> = {
  flor: "Flor",
  follaje: "Follaje",
  insumo: "Insumo",
  adicional: "Adicional",
  surtido: "Surtido",
};

const BASE_UNITS = [
  "tallo",
  "paquete",
  "pliego",
  "metro",
  "pieza",
  "caja",
  "varita",
  "cuadro",
] as const;

const PRESENTATION_UNITS = [
  "tallo",
  "pieza",
  "varita",
  "manojo",
  "pliego",
  "cuadro",
  "metro",
  "paquete",
  "caja",
] as const;

type UnitOffer117 = { index: number; unit: string };

type MaterialForm117Props = MaterialFormProps117 & {
  /** Listing row that opened the form: only focus/scroll, never changes the form data. */
  focusPresentationId?: string | null;
  presentationId?: string | null;
  initialPresentationId?: string | null;
};

type BinNotice117 = {
  kind: "retired" | "conflict" | "error";
  id: string;
  name: string;
  message?: string;
  expectedRevision?: number;
  expectedFingerprint?: string;
};

const RETIRE_ACTION_STYLE = {
  minHeight: 48,
  minWidth: 48,
  padding: "0 8px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  background: "transparent",
  border: 0,
  color: "inherit",
  font: "inherit",
  textDecoration: "underline",
  cursor: "pointer",
} as const;

export function MaterialForm117(props: MaterialForm117Props) {
  const originalRef = useRef<MaterialRecord | null>(props.original);
  const original = originalRef.current;
  const presentationRefs = useRef(new Map<string, HTMLElement>());
  const focusPresentationId =
    props.focusPresentationId ??
    props.presentationId ??
    props.initialPresentationId ??
    null;
  const [v, setV] = useState<Form117>(() =>
    beginForm117(original, props.today),
  );
  const [error, setError] = useState("");
  const [unitOffer, setUnitOffer] = useState<UnitOffer117 | null>(null);
  const [removedPresentation, setRemovedPresentation] = useState<{
    row: PresentationForm117;
    index: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const merge = props.merge;
  const canMerge = Boolean(merge?.can && original);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mergeView, setMergeView] = useState<"pick" | "receipt" | null>(null);
  const [receipt, setReceipt] = useState<MaterialMergeReceiptSummary117 | null>(
    () => (canMerge && original && merge ? loadMergeReceipt117(original.id, merge.scope) : null),
  );
  const optionsRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const mergeWasOpen = useRef(false);
  const presentationBin = props.presentationBin ?? null;
  const holdPresentations =
    process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === "true";
  const canPresentationBin = !holdPresentations && Boolean(presentationBin?.can && original);
  const [binNotice, setBinNotice] = useState<BinNotice117 | null>(null);
  const [binBusy, setBinBusy] = useState(false);
  const [, setBinVersion] = useState(0);
  const binBusyRef = useRef(false);
  const retireRefs = useRef(new Map<string, HTMLButtonElement>());
  const focusRetireRef = useRef<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
    return () => {
      mountedRef.current = false;
      if (dialog?.open) {
        dialog.close();
      }
    };
  }, []);

  useEffect(() => {
    if (!focusPresentationId) return;
    const target = presentationRefs.current.get(focusPresentationId);
    if (!target) return;
    if (typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ block: 'center' });
    }
    target.focus({ preventScroll: true });
  }, [focusPresentationId]);

  // Al cambiar de cuenta o de ficha no se reutiliza el recibo anterior ni queda abierta la hoja.
  useEffect(() => {
    setMenuOpen(false);
    setMergeView(null);
    if (!canMerge || !original || !merge) {
      setReceipt(null);
      return;
    }
    setReceipt(loadMergeReceipt117(original.id, merge.scope));
  }, [canMerge, original?.id, merge?.scope]);

  // El listado de la sesión recupera el recibo persistente tras recargar, aunque no haya caché local.
  useEffect(() => {
    if (!canMerge || !original || !merge || typeof merge.port.list !== "function") return;
    let cancelled = false;
    const id = original.id;
    const scope = merge.scope;
    void merge.port.list().then((list) => {
      if (cancelled || !mountedRef.current) return;
      const latest = mergeReceiptFor117(list, id);
      if (!latest) return;
      setReceipt((previous) => {
        if (previous) {
          const previousAt = Date.parse(previous.at);
          const latestAt = Date.parse(latest.at);
          if (
            previousAt > latestAt ||
            (previousAt === latestAt && previous.reversal && !latest.reversal)
          ) {
            return previous;
          }
        }
        saveMergeReceipt117(id, latest, scope);
        return latest;
      });
    }).catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [canMerge, original?.id, merge?.scope, merge?.port]);

  // Al cerrar la unión, el foco vuelve al disparador ⋮ de la ficha abierta.
  useEffect(() => {
    if (mergeView !== null) {
      mergeWasOpen.current = true;
      return;
    }
    if (mergeWasOpen.current) {
      mergeWasOpen.current = false;
      optionsRef.current?.focus();
    }
  }, [mergeView]);

  // El menú toma el foco sólo si aún no está dentro de sus opciones (no roba el foco actual).
  useEffect(() => {
    if (!menuOpen) return;
    const active = document.activeElement;
    if (!menuRef.current?.contains(active)) {
      menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])')?.focus();
    }
    const onPointer = (event: PointerEvent) => {
      const node = event.target as Node | null;
      if (node && (menuRef.current?.contains(node) || optionsRef.current?.contains(node))) return;
      setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, [menuOpen]);

  const closeMenu = (returnFocus = true): void => {
    setMenuOpen(false);
    if (returnFocus) optionsRef.current?.focus();
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not([disabled])') ?? [],
    );
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      closeMenu();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1 + items.length) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === "Tab") {
      setMenuOpen(false);
    }
  };

  const openMerge = (next: "pick" | "receipt"): void => {
    setMenuOpen(false);
    setMergeView(next);
  };

  useEffect(() => {
    const id = focusRetireRef.current;
    if (!id) return;
    focusRetireRef.current = null;
    retireRefs.current.get(id)?.focus();
  });

  const changeBin = async (materialId: string, presentationId: string, action: "retire" | "restore", expectedRevision?: number, expectedFingerprint?: string): Promise<PresentationBinChangeResult117> => {
    if (holdPresentations || !presentationBin?.can) throw new Error("No autorizado.");
    const change = presentationBin.port?.change;
    if (typeof change !== "function") throw new Error("No se pudo actualizar la presentación.");
    const request: MaterialPresentationBinRequest117 = {
      materialId, presentationId, action,
      ...(typeof expectedRevision === "number" ? { expectedRevision } : {}),
      ...(expectedFingerprint !== undefined ? { expectedFingerprint } : {}),
    };
    return change(request);
  };

  const applyBin = (result: PresentationBinChangeResult117, id: string, retire: boolean): void => {
    const current = originalRef.current;
    if (!current) return;
    let parsedList: MaterialPresentation[] | null = null;
    try {
      const parsed: unknown = JSON.parse(result.fingerprint);
      if (Array.isArray(parsed)) parsedList = parsed as MaterialPresentation[];
    } catch {
      parsedList = null;
    }
    let next: MaterialPresentation[] = current.presentations ?? [];
    if (parsedList !== null) {
      next = parsedList;
    } else {
      const list = current.presentations ?? [];
      try {
        next = retire
          ? binPresentation(list, id, new Date().toISOString())
          : restorePresentation(list, id);
      } catch {
        next = list;
      }
    }
    const oldRev = (current as unknown as { revision?: unknown }).revision;
    const nextRecord: MaterialRecord = { ...current, presentations: next };
    if (typeof oldRev === "number" && result.opId !== null) {
      (nextRecord as unknown as { revision?: number }).revision = oldRev + 1;
    }
    originalRef.current = nextRecord;
    if (mountedRef.current) setBinVersion((value) => value + 1);
  };

  const retirePresentation = async (index: number): Promise<void> => {
    const row = v.presentations[index];
    const current = originalRef.current;
    const saved = current?.presentations?.find((p) => p.id === row?.id);
    if (!row || row.source !== "saved" || !current || !canPresentationBin || holdPresentations || !saved ||
        isBinnedPresentation(saved) || binBusyRef.current || busyRef.current) return;
    const name = row.label.trim() || saved.label;
    const revision = (current as unknown as { revision?: number }).revision;
    binBusyRef.current = true; setBinBusy(true); setError("");
    try {
      const result = await changeBin(current.id, saved.id, "retire", revision, JSON.stringify(current.presentations ?? []));
      if (result.state !== "binned") {
        throw new Error("No se pudo confirmar el retiro.");
      }
      applyBin(result, saved.id, true);
      if (mountedRef.current) {
        const expectedRevision = (originalRef.current as unknown as { revision?: number } | null)?.revision;
        setBinNotice({ kind: "retired", id: saved.id, name, expectedFingerprint: result.fingerprint,
          ...(typeof expectedRevision === "number" ? { expectedRevision } : {}) });
      }
    } catch (cause) {
      if (mountedRef.current) setBinNotice({ kind: "error", id: saved.id, name,
        message: cause instanceof Error && cause.message.trim() ? cause.message : "No se pudo retirar la presentación." });
    } finally {
      binBusyRef.current = false;
      if (mountedRef.current) setBinBusy(false);
    }
  };

  const undoRetirePresentation = async (): Promise<void> => {
    const notice = binNotice;
    const current = originalRef.current;
    if (!notice || notice.kind !== "retired" || !current || !canPresentationBin || holdPresentations || binBusyRef.current) return;
    binBusyRef.current = true; setBinBusy(true); setError("");
    try {
      const result = await changeBin(current.id, notice.id, "restore", notice.expectedRevision, notice.expectedFingerprint);
      if (result.state !== "restored") throw new Error("La lista de presentaciones cambió; la presentación sigue retirada.");
      focusRetireRef.current = notice.id;
      applyBin(result, notice.id, false);
      if (mountedRef.current) setBinNotice(null);
    } catch (cause) {
      if (mountedRef.current) setBinNotice({ kind: "conflict", id: notice.id, name: notice.name,
        message: cause instanceof Error && cause.message.trim() ? cause.message : "La lista de presentaciones cambió.",
        ...(notice.expectedRevision !== undefined ? { expectedRevision: notice.expectedRevision } : {}),
        ...(notice.expectedFingerprint !== undefined ? { expectedFingerprint: notice.expectedFingerprint } : {}) });
    } finally {
      binBusyRef.current = false;
      if (mountedRef.current) setBinBusy(false);
    }
  };

  const patch = (changes: Partial<Form117>): void => {
    setV((prev) => ({ ...prev, ...changes }));
    setUnitOffer(null);
    if (error !== "") {
      setError("");
    }
  };

  const patchPresentation = (
    index: number,
    changes: Partial<PresentationForm117>,
  ): void => {
    setV((prev) => ({
      ...prev,
      presentations: prev.presentations.map((entry, i) =>
        i === index ? { ...entry, ...changes } : entry,
      ),
    }));
    if (error !== "") {
      setError("");
    }
  };

  const addPresentation = (
    values: Partial<
      Pick<PresentationForm117, "label" | "unit" | "packN" | "packCost">
    > = {},
  ): void => {
    const { unit, ...rest } = values;
    setV((prev) => ({
      ...prev,
      presentations: [
        ...prev.presentations,
        newPresentation117(unit ?? (prev.unit || "tallo"), prev.presentations, rest),
      ],
    }));
    setUnitOffer(null);
    if (error !== "") {
      setError("");
    }
  };

  const removePresentation = (index: number): void => {
    const row = v.presentations[index];
    if (!row || row.source !== "new") return;
    setV((prev) => {
      const current = prev.presentations[index];
      if (!current || current.id !== row.id || current.source !== "new") {
        return prev;
      }
      return {
        ...prev,
        presentations: prev.presentations.filter((_, i) => i !== index),
      };
    });
    setRemovedPresentation({ row: { ...row }, index });
    setUnitOffer(null);
    if (error !== "") {
      setError("");
    }
  };

  const undoRemovePresentation = (): void => {
    if (!removedPresentation || busyRef.current) return;
    const { row, index } = removedPresentation;
    setV((prev) => {
      if (prev.presentations.some((entry) => entry.id === row.id)) return prev;
      const presentations = [...prev.presentations];
      const target = Math.max(0, Math.min(index, presentations.length));
      presentations.splice(target, 0, row);
      return { ...prev, presentations };
    });
    setRemovedPresentation(null);
    setUnitOffer(null);
    if (error !== "") {
      setError("");
    }
  };

  const changePresentationUnit = (index: number, nextUnit: string): void => {
    const row = v.presentations[index];
    if (!row || row.unit === nextUnit) return;
    if (row.source !== "new") {
      setUnitOffer({ index, unit: nextUnit });
      if (error !== "") setError("");
      return;
    }
    setUnitOffer(null);
    patchPresentation(index, { unit: nextUnit });
  };

  const addAlternativePresentation = (index: number, unit: string): void => {
    const row = v.presentations[index];
    if (!row) return;
    const taken = new Set(
      v.presentations.map((entry) => entry.label.trim().toLocaleLowerCase("es")),
    );
    const baseLabel = `${row.label.trim() || "Presentación"} (${unit})`;
    let label = baseLabel;
    let suffix = 2;
    while (taken.has(label.toLocaleLowerCase("es"))) {
      label = `${baseLabel} ${suffix}`;
      suffix += 1;
    }
    addPresentation({
      label,
      unit,
      packN: row.packN,
      packCost: row.packCost,
    });
  };

  const handleCancel = (event: SyntheticEvent<HTMLDialogElement>): void => {
    if (menuOpen) {
      event.preventDefault();
      closeMenu();
      return;
    }
    event.preventDefault();
    if (!busyRef.current) {
      props.close();
    }
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    if (busyRef.current || binBusyRef.current) {
      return;
    }

    busyRef.current = true;
    setBusy(true);
    setError("");

    const result = prepareForm117(v, original, props.items, props.today);
    if ("error" in result) {
      if (mountedRef.current) {
        setError(result.error);
        setBusy(false);
      }
      busyRef.current = false;
      return;
    }

    try {
      const base = original ? materialInputOf(original) : undefined;
      await props.save(original?.id ?? null, result.input, base);
      if (mountedRef.current) {
        props.done();
      }
    } catch {
      if (mountedRef.current) {
        setError(
          "No se pudo guardar. Revisa tus permisos y vuelve a abrir el insumo.",
        );
        setBusy(false);
        busyRef.current = false;
      }
    }
  };

  const packageCents = packageUnit117(v.packN, v.packCost);
  const currentCostText = original
    ? formatMoney(price117(original, props.today))
    : "";

  const unitOptions: string[] = original?.recipeUnit === "manojo"
    ? [...BASE_UNITS, "manojo"]
    : [...BASE_UNITS];
  if (v.unit !== "" && !unitOptions.includes(v.unit)) {
    unitOptions.push(v.unit);
  }

  const kindEntries = Object.entries(KIND_LABELS);
  if (
    v.kind !== "" &&
    !Object.prototype.hasOwnProperty.call(KIND_LABELS, v.kind)
  ) {
    kindEntries.push([v.kind, v.kind]);
  }

  const familyNames = Array.from(
    new Set(
      props.items
        .filter((item) => item.kind === "flor")
        .map((item) => (item.family ?? item.name).trim())
        .filter((name) => name !== ""),
    ),
  ).sort((a, b) => a.localeCompare(b, "es"));

  return (
    <>
    <dialog
      ref={dialogRef}
      className="clientDialog"
      aria-label="Flor o insumo"
      onCancel={handleCancel}
    >
        <form className="clientForm stack" onSubmit={handleSubmit}>
          <div className="head">
            <h2>Flor o insumo</h2>
            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              {canMerge && (
                <div>
                  <button
                    ref={optionsRef}
                    type="button"
                    className="btn light"
                    data-testid="stock-options"
                    aria-label="Opciones de la ficha"
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    aria-controls="stock-options-menu"
                    disabled={busy}
                    onClick={() => setMenuOpen((open) => !open)}
                    onKeyDown={(event) => {
                      if ((event.key === "ArrowDown" || event.key === "ArrowUp") && !menuOpen) {
                        event.preventDefault();
                        setMenuOpen(true);
                      }
                    }}
                  >
                    ⋮
                  </button>
                  {menuOpen && (
                    <div
                      ref={menuRef}
                      id="stock-options-menu"
                      role="menu"
                      aria-label="Opciones de la ficha"
                      data-testid="stock-options-menu"
                      onKeyDown={onMenuKeyDown}
                      style={{
                        position: "absolute",
                        right: 0,
                        top: "calc(100% + 6px)",
                        zIndex: 5,
                        display: "grid",
                        gap: 4,
                        minWidth: 200,
                        maxWidth: "calc(100vw - 40px)",
                        padding: 8,
                        border: "1px solid #d9c7ae",
                        borderRadius: 12,
                        background: "#fffdf8",
                        boxShadow: "0 12px 32px #2c261f33",
                      }}
                    >
                      <button
                        type="button"
                        role="menuitem"
                        data-testid="stock-merge-open"
                        disabled={busy}
                        style={MENU_ITEM117}
                        onClick={() => openMerge("pick")}
                      >
                        Unir con otra ficha…
                      </button>
                      {receipt && (
                        <button
                          type="button"
                          role="menuitem"
                          data-testid="stock-merge-receipt"
                          disabled={busy}
                          style={MENU_ITEM117}
                          onClick={() => openMerge("receipt")}
                        >
                          Ver recibo de unión
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
              <button
                type="button"
                className="btn light"
                data-testid="stock-dismiss"
                disabled={busy}
                onClick={() => {
                  if (!busyRef.current) {
                    props.close();
                  }
                }}
              >
                Cerrar
              </button>
            </div>
          </div>
        {original ? (
          <>
            <b data-testid="stock-name">{original.name}</b>
            <small>{`Costo actual por unidad: ${currentCostText}`}</small>
          </>
        ) : (
          <>
            <label htmlFor="stock-name">Nombre</label>
            <input
              id="stock-name"
              data-testid="stock-name"
              type="text"
              value={v.name}
              onChange={(event) => patch({ name: event.target.value })}
            />
            <label htmlFor="stock-extra">
              <input
                id="stock-extra"
                data-testid="stock-extra"
                type="checkbox"
                checked={v.extra}
                onChange={(event) => patch({ extra: event.target.checked })}
              />{" "}
              Se cobra a su precio
            </label>
          </>
        )}

        <label htmlFor="stock-kind">Tipo</label>
        <select
          id="stock-kind"
          data-testid="stock-kind"
          value={v.kind}
          onChange={(event) => patch({ kind: event.target.value })}
        >
          <option value="">Elegir tipo</option>
          {kindEntries.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>

        <div id="family117" hidden={v.kind !== "flor"}>
          <label htmlFor="stock-family">Agrupar en filtros (opcional)</label>
          <input
            id="stock-family"
            data-testid="stock-family"
            type="text"
            list="groups117"
            maxLength={48}
            value={v.family}
            onChange={(event) => patch({ family: event.target.value })}
          />
          <datalist id="groups117">
            {familyNames.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
          <small>
            Deja en blanco para usar su nombre. Puedes agrupar distintas rosas
            con «Rosa».
          </small>
        </div>

        <label htmlFor="stock-unit">Se cuenta por</label>
        <select
          id="stock-unit"
          data-testid="stock-unit"
          value={v.unit}
          onChange={(event) => patch({ unit: event.target.value })}
        >
          {unitOptions.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </select>

        <label htmlFor="stock-base">Costo habitual por unidad</label>
        <input
          id="stock-base"
          data-testid="stock-base"
          type="text"
          inputMode="decimal"
          value={v.base}
          onChange={(event) => patch({ base: event.target.value })}
        />

        <details open={v.packN !== ""}>
          <summary data-testid="stock-package">Costo por paquete</summary>
          <div className="stack">
            <label htmlFor="stock-count">Unidades por paquete</label>
            <input
              id="stock-count"
              data-testid="stock-count"
              type="text"
              inputMode="decimal"
              value={v.packN}
              onChange={(event) => patch({ packN: event.target.value })}
            />

            <label htmlFor="stock-cost">Costo del paquete</label>
            <input
              id="stock-cost"
              data-testid="stock-cost"
              type="text"
              inputMode="decimal"
              value={v.packCost}
              onChange={(event) => patch({ packCost: event.target.value })}
            />

            <small id="perUnit">
              {packageCents !== null ? formatMoney(packageCents) : ""}
            </small>

            <button
              type="button"
              className="link"
              data-testid="stock-apply"
              disabled={packageCents === null}
              onClick={() => {
                if (packageCents !== null) {
                  patch({ base: moneyInput(packageCents) });
                }
              }}
            >
              Usar este costo por unidad
            </button>
          </div>
        </details>

        <section className="stack" aria-label="Presentaciones">
          <b>Presentaciones</b>
          <small>
            Cada presentación conserva su nombre, unidad y paquete. Deja vacío
            el costo del paquete para marcarlo como pendiente; no se podrá usar
            hasta capturarlo.
          </small>
          {v.presentations.map((presentation, index) => {
            const pending = presentation.packCost.trim() === "";
            const unitCents = presentationUnitCost117(
              presentation.packN,
              presentation.packCost,
            );
            const savedRow = original?.presentations?.find(
              (entry) => entry.id === presentation.id,
            );
            const retired = Boolean(savedRow && isBinnedPresentation(savedRow));
            const canRetire =
              presentation.source === "saved" && canPresentationBin && Boolean(savedRow);
            const presentationUnits: string[] = [...PRESENTATION_UNITS];
            if (
              presentation.unit !== "" &&
              !presentationUnits.includes(presentation.unit)
            ) {
              presentationUnits.push(presentation.unit);
            }
            return (
              <section
                className="panel stack"
                key={presentation.id}
                data-testid={`presentation-${index}`}
                data-presentation-id={presentation.id}
                tabIndex={-1}
                ref={(node) => {
                  if (node) {
                    presentationRefs.current.set(presentation.id, node);
                  } else {
                    presentationRefs.current.delete(presentation.id);
                  }
                }}
              >
                <div className="spread">
                  <b>
                    {presentation.source === "legacy"
                      ? "Presentación Actual"
                      : `Presentación ${index + 1}`}
                  </b>
                  {presentation.source === "new" && (
                    <button
                      type="button"
                      className="link"
                      data-testid={`presentation-remove-${index}`}
                      disabled={busy}
                      onClick={() => removePresentation(index)}
                    >
                      Quitar
                    </button>
                  )}
                  {canRetire && !retired && (
                    <button
                      ref={(node) => {
                        if (node) retireRefs.current.set(presentation.id, node);
                        else retireRefs.current.delete(presentation.id);
                      }}
                      type="button"
                      className="link"
                      data-testid={`presentation-retire-${index}`}
                      aria-label={`Retirar ${presentation.label.trim() || "presentación"}`}
                      disabled={busy || binBusy}
                      onClick={() => {
                        void retirePresentation(index);
                      }}
                      style={RETIRE_ACTION_STYLE}
                    >
                      Retirar
                    </button>
                  )}
                  {retired && (
                    <small data-testid={`presentation-retired-${index}`} title={PRESENTATION_BIN_TEXT117}>
                      Retirada
                    </small>
                  )}
                </div>

                <label htmlFor={`presentation-label-${index}`}>Nombre</label>
                <input
                  id={`presentation-label-${index}`}
                  data-testid={`presentation-label-${index}`}
                  type="text"
                  value={presentation.label}
                  onChange={(event) =>
                    patchPresentation(index, { label: event.target.value })
                  }
                />

                <label htmlFor={`presentation-unit-${index}`}>Unidad</label>
                <select
                  id={`presentation-unit-${index}`}
                  data-testid={`presentation-unit-${index}`}
                  value={presentation.unit}
                  onChange={(event) =>
                    changePresentationUnit(index, event.target.value)
                  }
                >
                  {presentationUnits.map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>

                <label htmlFor={`presentation-count-${index}`}>
                  Piezas por paquete
                </label>
                <input
                  id={`presentation-count-${index}`}
                  data-testid={`presentation-count-${index}`}
                  type="text"
                  inputMode="numeric"
                  value={presentation.packN}
                  onChange={(event) =>
                    patchPresentation(index, { packN: event.target.value })
                  }
                />

                <label htmlFor={`presentation-cost-${index}`}>
                  Costo del paquete
                </label>
                <input
                  id={`presentation-cost-${index}`}
                  data-testid={`presentation-cost-${index}`}
                  type="text"
                  inputMode="decimal"
                  placeholder="Pendiente"
                  value={presentation.packCost}
                  onChange={(event) =>
                    patchPresentation(index, { packCost: event.target.value })
                  }
                />

                <small data-testid={`presentation-unit-cost-${index}`}>
                  {pending
                    ? "Costo pendiente · no se podrá usar hasta capturarlo."
                    : unitCents !== null
                      ? `Costo unitario calculado: ${formatMoney(unitCents)} por ${presentation.unit}`
                      : "Revisa las piezas por paquete y el costo del paquete."}
                </small>

                {unitOffer?.index === index && (
                  <div
                    className="msg warn"
                    role="status"
                    data-testid={`presentation-unit-offer-${index}`}
                  >
                    <span>
                      {`Esta presentación ya está en uso. Conserva su unidad (${presentation.unit}) y su identificador; crea otra presentación en ${unitOffer.unit}.`}
                    </span>
                    <button
                      type="button"
                      className="btn"
                      data-testid={`presentation-copy-${index}`}
                      disabled={busy}
                      onClick={() =>
                        addAlternativePresentation(index, unitOffer.unit)
                      }
                    >
                      Crear otra presentación
                    </button>
                  </div>
                )}
              </section>
            );
          })}
          {!holdPresentations && binNotice && (
            <PresentationBinNotice117
              kind={binNotice.kind}
              presentationName={binNotice.name}
              message={binNotice.message}
              busy={busy || binBusy}
              onUndo={() => {
                void undoRetirePresentation();
              }}
            />
          )}
          {removedPresentation !== null && (
            <div
              className="msg"
              role="status"
              data-testid="presentation-undo-notice"
            >
              <span>Presentación quitada.</span>{" "}
              <button
                type="button"
                className="link"
                data-testid="presentation-undo"
                disabled={busy}
                onClick={undoRemovePresentation}
              >
                Deshacer
              </button>
            </div>
          )}
          <button
            type="button"
            className="btn light"
            data-testid="presentation-add"
            disabled={busy}
            onClick={() => addPresentation()}
          >
            Añadir presentación
          </button>
        </section>

        <label htmlFor="stock-season">Precio de temporada (opcional)</label>
        <input
          id="stock-season"
          data-testid="stock-season"
          type="text"
          inputMode="decimal"
          value={v.season}
          onChange={(event) => patch({ season: event.target.value })}
        />

        <label htmlFor="stock-until">Último día de temporada</label>
        <input
          id="stock-until"
          data-testid="stock-until"
          type="date"
          value={v.until}
          onChange={(event) => patch({ until: event.target.value })}
        />

        <small>
          Al dejar vacío el precio de temporada, vuelve el habitual. Si cambias
          la unidad, revisa las cantidades de las recetas.
        </small>

        {error !== "" && (
          <div id="err" className="msg warn" role="alert">
            {error}
          </div>
        )}

        <div className="actions">
          <button
            type="submit"
            className="btn"
            data-testid="stock-save"
            disabled={busy || binBusy}
          >
            Confirmar costos de este insumo
          </button>
        </div>
      </form>
    </dialog>
    {mergeView !== null && merge && original && (
      <MergeMaterials117
        key={`${original.id}\u0002${merge.scope}\u0002${mergeView}`}
        target={original}
        items={props.items}
        port={merge.port}
        scope={merge.scope}
        view={mergeView}
        initialReceipt={mergeView === "receipt" ? receipt : null}
        close={() => setMergeView(null)}
        onReceipt={(next) => {
          if (next) setReceipt(next);
        }}
      />
    )}
    </>
  );
}
