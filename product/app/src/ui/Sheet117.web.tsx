import { useEffect, useRef, useState } from "react";
import { normalizeName } from "../../../shared/src/domain/catalog";
import { formatMoney } from "../catalog/format";
import {
  isPresentationRow117,
  parseSheet117,
  reviewSheet117,
  sheetHeader117,
  sheetKinds117,
  sheetPresentationUnits117,
  sheetUnits117,
} from "../catalog/sheet117";
import type { SheetRow117 } from "../catalog/sheet117";
import type { SheetPort117 } from "../catalog/sheetService117";

type SheetItems117 = Parameters<SheetPort117["apply"]>[1];
type MaterialRecord = SheetItems117 extends readonly (infer T)[] ? T : never;
type SheetReview117 = ReturnType<typeof reviewSheet117>;
type SheetReviewRow117 = SheetReview117 extends readonly (infer T)[] ? T : never;

type SheetConfirm117 = {
  rows: SheetRow117[];
  allRows: SheetRow117[];
  items: MaterialRecord[];
  review: SheetReviewRow117[];
};

type SheetDialog117 = "discard" | "apply" | null;

const PRESENTATION_APPLY_HOLD117 =
  "La aplicación de cargas con presentaciones está en pausa.";

declare const process: { env: Record<string, string | undefined> };

const kindEntries117 = Object.entries(sheetKinds117);

type ReviewEntry117 = {
  row: SheetRow117;
  index: number;
  review: SheetReviewRow117 | undefined;
};

type GroupedReview117 = {
  key: string;
  name: string;
  entries: ReviewEntry117[];
};

function insumoKey117(row: SheetRow117, fallbackIndex: number): string {
  const normalized = normalizeName(row.name.trim());
  return normalized === "" ? `__fila_${fallbackIndex}` : normalized;
}

function groupReviewRows117(
  rows: readonly SheetRow117[],
  review: readonly SheetReviewRow117[],
): GroupedReview117[] {
  const groups = new Map<string, GroupedReview117>();
  rows.forEach((row, index) => {
    const key = insumoKey117(row, index);
    let group = groups.get(key);
    if (!group) {
      group = { key, name: row.name.trim(), entries: [] };
      groups.set(key, group);
    } else if (group.name === "" && row.name.trim() !== "") {
      group.name = row.name.trim();
    }
    group.entries.push({ row, index, review: review[index] });
  });
  return [...groups.values()];
}

function groupConfirmRows117(
  rows: readonly SheetRow117[],
  review: readonly SheetReviewRow117[],
): GroupedReview117[] {
  const groups = new Map<string, GroupedReview117>();
  rows.forEach((row, index) => {
    const rowReview = review[index];
    const key =
      rowReview?.group && rowReview.group !== ""
        ? rowReview.group
        : insumoKey117(row, index);
    let group = groups.get(key);
    if (!group) {
      group = { key, name: row.name.trim(), entries: [] };
      groups.set(key, group);
    } else if (group.name === "" && row.name.trim() !== "") {
      group.name = row.name.trim();
    }
    group.entries.push({ row, index, review: rowReview });
  });
  return [...groups.values()];
}

const sheetStyle117 = `
.answer117 .head{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.answer117 .head h1{margin:0;flex:1 1 auto}
.answer117 .tag{display:inline-flex;align-items:center;padding:4px 9px;border-radius:8px;font-size:.8rem;line-height:1.4;font-weight:700;overflow-wrap:anywhere;white-space:normal}
.answer117 .tag.gold{background:#fff4cc;color:#81561a}
.answer117 .tag.green{background:#e7f4eb;color:#215537}
.answer117 .stack{display:flex;flex-direction:column;gap:16px}
.answer117 .panel.stack{padding:22px}
.answer117 .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.answer117 .spread{display:flex;align-items:center;justify-content:space-between;gap:12px}
.answer117 .spread.sheetWrap{flex-wrap:wrap;gap:8px}
.answer117 label{display:flex;flex-direction:column;gap:6px}
.answer117 label.check{flex-direction:row;align-items:center;gap:10px;min-height:48px}
.answer117 .btn,.answer117 button.btn,.answer117 input,.answer117 select,.answer117 textarea{min-height:48px;max-width:100%;box-sizing:border-box}
.answer117 textarea{width:100%;box-sizing:border-box;resize:vertical}
.answer117 input[type=checkbox]{min-height:0;width:20px;height:20px}
.answer117 .link{min-height:48px;display:inline-flex;align-items:center;background:none;border:0;padding:0;text-decoration:underline;cursor:pointer}
.answer117 .actions.sticky{position:sticky;bottom:0;z-index:5;display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding:12px 0;background:#fffefbf7;border-top:1px solid rgba(0,0,0,.12)}
.answer117 .actions.sticky .btn{flex:1 1 120px}
.answer117 .msg.warn{color:#8a1f11;background:#fff1ed;border-radius:8px;padding:10px 12px}
.answer117 .msg:empty,.answer117 [role=alert]:empty{display:none}
.answer117 .clientDialog{max-width:min(560px,calc(100vw - 32px));width:100%;max-height:85vh;overflow:auto}
.answer117 .clientForm{display:flex;flex-direction:column;gap:12px}
.answer117 .clientFoot{display:flex;gap:12px;justify-content:flex-end;flex-wrap:wrap;position:sticky;bottom:0;padding-top:8px;background:var(--paper)}
.answer117 .clientFoot .msg{flex:1 1 100%;width:100%}
.answer117 .sheet-line{display:flex;flex-direction:column;gap:2px}
@media(max-width:670px){
  .answer117 .panel.stack{padding:16px}
  .answer117 .two{grid-template-columns:1fr}
  .answer117 .actions.sticky .btn{font-size:.91rem;padding-inline:12px}
  .answer117 .clientFoot .btn{flex:1 1 100%}
}
`;

export function Sheet117({
  port,
  items,
  back,
  done,
}: {
  port: SheetPort117;
  items: readonly MaterialRecord[];
  back: () => void;
  done: (message: string, undo: (live: SheetPort117) => Promise<void>) => void;
}) {
  const [phase, setPhase] = useState<"loading" | "paste" | "review">("loading");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [rows, setRows] = useState<SheetRow117[] | null>(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<SheetDialog117>(null);
  const [confirm, setConfirm] = useState<SheetConfirm117 | null>(null);

  const aliveRef = useRef(true);
  const portRef = useRef(port);
  const itemsRef = useRef(items);
  const rowsRef = useRef<SheetRow117[] | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const dialogTriggerRef = useRef<HTMLButtonElement | null>(null);
  const discardTriggerRef = useRef<HTMLButtonElement | null>(null);
  const applyTriggerRef = useRef<HTMLButtonElement | null>(null);
  const errorRef = useRef<HTMLDivElement | null>(null);
  const busyRef = useRef(false);
  const chainRef = useRef<Promise<void>>(Promise.resolve());
  const saveSeqRef = useRef(0);
  const savedSeqRef = useRef(0);

  portRef.current = port;
  itemsRef.current = items;

  const lock = (): boolean => {
    if (busyRef.current) return false;
    busyRef.current = true;
    setBusy(true);
    return true;
  };

  const unlock = (): void => {
    busyRef.current = false;
    if (aliveRef.current) setBusy(false);
  };

  const queueSave = (next: SheetRow117[] | null): void => {
    const seq = ++saveSeqRef.current;
    const savePort = portRef.current;
    const snapshot = next === null ? null : next.map((row) => ({ ...row }));
    chainRef.current = chainRef.current.then(async () => {
      try {
        await savePort.save(snapshot);
        if (seq > savedSeqRef.current) savedSeqRef.current = seq;
      } catch {
        if (aliveRef.current && seq === saveSeqRef.current) {
          setError("No se pudieron guardar los cambios. Inténtalo de nuevo.");
        }
      }
    });
  };

  const flushPending = async (): Promise<boolean> => {
    await chainRef.current;
    if (saveSeqRef.current !== savedSeqRef.current) {
      const current = rowsRef.current;
      if (current) {
        queueSave(current);
        await chainRef.current;
      }
    }
    if (saveSeqRef.current === savedSeqRef.current) return true;
    if (aliveRef.current) {
      setError("No se pudieron guardar los cambios. Inténtalo de nuevo.");
    }
    return false;
  };

  useEffect(() => {
    let cancelled = false;
    aliveRef.current = true;
    const loadPort = portRef.current;

    setError("");
    void loadPort
      .load()
      .then((loaded) => {
        if (cancelled || !aliveRef.current) return;
        if (loaded === null) {
          setPhase("paste");
          return;
        }
        const copy = loaded.map((row) => ({ ...row }));
        rowsRef.current = copy;
        setRows(copy);
        setPhase("review");
      })
      .catch(() => {
        if (cancelled || !aliveRef.current) return;
        setPhase("loading");
        setError("No se pudo cargar la carga guardada. Inténtalo de nuevo.");
      });

    return () => {
      cancelled = true;
      aliveRef.current = false;
    };
  }, [loadAttempt]);

  useEffect(() => {
    if (!error) return;
    const rowMatch = /^Fila (\d+)/.exec(error);
    if (rowMatch && phase === "review") {
      const rowIndex = Number(rowMatch[1]) - 1;
      const rowInput = document.querySelector<HTMLInputElement>(
        `[data-testid="sheet-name-${rowIndex}"]`,
      );
      if (rowInput) {
        rowInput.setAttribute("aria-describedby", "err");
        rowInput.focus();
        rowInput.scrollIntoView({ block: "center" });
        return;
      }
    }
    const alert = errorRef.current;
    if (!alert) return;
    alert.focus();
    alert.scrollIntoView({ block: "center" });
  }, [error, phase]);

  useEffect(() => {
    if (!dialog) return;
    const el = dialogRef.current;
    if (!el) return;
    if (!el.open) el.showModal();
    const focusTarget = el.querySelector<HTMLElement>(
      "[data-autofocus], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])",
    );
    focusTarget?.focus();
  }, [dialog]);

  const review: SheetReview117 = rows ? reviewSheet117(rows, items) : [];
  const presentationsHold =
    process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === "true";
  const presentationSheet = rows
    ? rows.some((row) => isPresentationRow117(row))
    : false;
  const presentationEditingLocked = presentationsHold && presentationSheet;
  const applyHoldBlocked =
    presentationsHold &&
    confirm !== null &&
    confirm.rows.some((row) => isPresentationRow117(row));
  const reviewUnits = presentationSheet
    ? sheetPresentationUnits117
    : sheetUnits117;
  const reviewGroups =
    rows && presentationSheet ? groupReviewRows117(rows, review) : [];
  const confirmGroups =
    confirm && presentationSheet
      ? groupConfirmRows117(confirm.rows, confirm.review)
      : [];

  const patchRow = (index: number, patch: Partial<SheetRow117>): void => {
    const current = rowsRef.current;
    if (!current) return;
    const row = current[index];
    if (!row) return;
    if (presentationsHold && isPresentationRow117(row)) return;
    const next = current.map((entry, i) => (i === index ? { ...entry, ...patch } : entry));
    rowsRef.current = next;
    setRows(next);
    setError("");
    queueSave(next);
  };

  const goBack = async (): Promise<void> => {
    if (!lock()) return;
    setError("");
    try {
      const ok = await flushPending();
      if (!aliveRef.current) return;
      if (ok) back();
    } finally {
      unlock();
    }
  };

  const handleLoad = (): void => {
    if (!lock()) return;
    setError("");
    try {
      const parsed = parseSheet117(text);
      if (parsed.length === 0) {
        setError("Elige al menos una fila.");
        return;
      }
      const copy = parsed.map((row) => ({ ...row }));
      rowsRef.current = copy;
      setRows(copy);
      setPhase("review");
      queueSave(copy);
    } catch (err) {
      const message =
        err instanceof Error && err.message.trim().length > 0
          ? err.message
          : "No se pudieron leer las filas.";
      setError(message);
    } finally {
      unlock();
    }
  };

  const openDiscard = (): void => {
    if (busyRef.current) return;
    setError("");
    setConfirm(null);
    dialogTriggerRef.current = discardTriggerRef.current;
    setDialog("discard");
  };

  const closeDialog = (): void => {
    if (busyRef.current) return;
    const trigger = dialogTriggerRef.current;
    dialogTriggerRef.current = null;
    const el = dialogRef.current;
    if (el?.open) el.close();
    setDialog(null);
    setConfirm(null);
    if (trigger?.isConnected) trigger.focus();
  };

  const openApply = (): void => {
    if (busyRef.current) return;
    const current = rowsRef.current;
    if (!current) return;
    setError("");

    const snapshotItems = Array.from(itemsRef.current);
    const fullRows = current.map((row) => ({ ...row }));
    const fullReview = reviewSheet117(fullRows, snapshotItems);
    const activeRows: SheetRow117[] = [];
    const activeReview: SheetReviewRow117[] = [];

    for (let i = 0; i < fullRows.length; i += 1) {
      const row = fullRows[i];
      if (!row || row.skip) continue;
      const rowReview = fullReview[i];
      if (!rowReview) {
        setError(`Fila ${i + 1} · No se pudo revisar la fila.`);
        return;
      }
      if (rowReview.error) {
        setError(`Fila ${i + 1} · ${rowReview.error}`);
        return;
      }
      activeRows.push({ ...row });
      activeReview.push(rowReview);
    }

    if (activeRows.length === 0) {
      setError("Elige al menos una fila.");
      return;
    }

    dialogTriggerRef.current = applyTriggerRef.current;
    setConfirm({ rows: activeRows, allRows: fullRows, items: snapshotItems, review: activeReview });
    setDialog("apply");
  };

  const confirmDiscard = async (): Promise<void> => {
    if (!lock()) return;
    setError("");
    const currentRows = rowsRef.current;
    const reviewedCopy = currentRows ? currentRows.map((row) => ({ ...row })) : null;
    const savePort = portRef.current;
    try {
      const flushed = await flushPending();
      if (!aliveRef.current) return;
      if (!flushed) {
        setDialog(null);
        setConfirm(null);
        return;
      }
      await savePort.save(null);
      if (!aliveRef.current) return;
      setDialog(null);
      setConfirm(null);
      done("Carga descartada.", (live) => live.save(reviewedCopy, true));
    } catch {
      if (aliveRef.current) {
        setDialog(null);
        setConfirm(null);
        setError("No se pudo descartar la carga. Inténtalo de nuevo.");
      }
    } finally {
      unlock();
    }
  };

  const confirmApply = async (): Promise<void> => {
    const currentConfirm = confirm;
    if (
      presentationsHold &&
      currentConfirm !== null &&
      currentConfirm.rows.some((row) => isPresentationRow117(row))
    ) {
      if (aliveRef.current) setError(PRESENTATION_APPLY_HOLD117);
      return;
    }
    if (!lock()) return;
    const snap = confirm;
    if (!snap || snap.rows.length === 0) {
      unlock();
      return;
    }
    setError("");
    const applyPort = portRef.current;
    try {
      const ok = await flushPending();
      if (!aliveRef.current) return;
      if (!ok) {
        setDialog(null);
        setConfirm(null);
        return;
      }
      const receipt = await applyPort.apply(snap.allRows, snap.items);
      if (!aliveRef.current) return;
      setDialog(null);
      setConfirm(null);
      done("Lista actualizada", (live) => live.undo(receipt));
    } catch {
      if (aliveRef.current) {
        setDialog(null);
        setConfirm(null);
        setError("No se pudo aplicar la carga. Revisa si cambiaron los costos y vuelve a intentarlo.");
      }
    } finally {
      unlock();
    }
  };


  const errorBox = (
    <div
      id="err"
      role="alert"
      tabIndex={-1}
      ref={errorRef}
      data-testid="sheet-error"
      className={error ? "msg warn" : undefined}
    >
      {error}
    </div>
  );

  return (
    <>
      <style>{sheetStyle117}</style>
        {phase === "loading" ? (
          <>
            <div className="head">
              <button
                type="button"
                className="btn light"
                data-testid="sheet-back"
                disabled={busy}
                onClick={() => void goBack()}
              >
                Volver
              </button>
              <h1>Pegar desde Excel</h1>
            </div>
<section className="panel stack" aria-busy={error ? "false" : "true"}>
          {!error && <p>Cargando…</p>}
              {errorBox}
              {error ? (
                <button
                  type="button"
                  className="btn"
                  data-testid="sheet-retry"
                  disabled={busy}
                  onClick={() => {
                    setError("");
                    setPhase("loading");
                    setLoadAttempt((count) => count + 1);
                  }}
                >
                  Reintentar
                </button>
              ) : null}
            </section>
          </>
        ) : phase === "paste" ? (
          <>
            <div className="head">
              <button
                type="button"
                className="btn light"
                data-testid="sheet-back"
                disabled={busy}
                onClick={() => void goBack()}
              >
                Volver
              </button>
              <h1>Pegar desde Excel</h1>
            </div>
            <section className="panel stack clientForm">
              <label>
                Copia tres columnas sin encabezados. Primero nombre, luego unidad y al final costo por unidad. También puedes pegar el formato con encabezado {sheetHeader117.join(", ")}; lleva una fila por presentación y agrupa por Insumo.
                <textarea
                  rows={6}
                  maxLength={35000}
                  id="fromSheet"
                  data-testid="sheet-text"
                  value={text}
                  disabled={busy}
                  onChange={(event) => {
                    setText(event.target.value);
                    if (error) setError("");
                  }}
                />
              </label>
              <small>Unidades admitidas · {sheetUnits117.join(", ")}</small>
              <small>
                Formato nuevo también admite ·{" "}
                {sheetPresentationUnits117
                  .filter((unit) => !sheetUnits117.includes(unit))
                  .join(", ")}
              </small>
              {errorBox}
              <button
                type="button"
                className="btn"
                data-testid="sheet-load"
                disabled={busy}
                onClick={handleLoad}
              >
                Revisar filas
              </button>
            </section>
          </>
        ) : (
          <>
            <div className="head">
              <h1>Revisar Excel</h1>
              <span className="tag gold">Sin aplicar</span>
            </div>
            <div className="stack">
              <div className="spread sheetWrap">
                <button
                  ref={discardTriggerRef}
                  type="button"
                  className="link"
                  data-testid="sheet-discard"
                  disabled={busy}
                  onClick={openDiscard}
                >
                  Descartar carga
                </button>
              </div>
              <p className="msg">
                Puedes salir y volver. Los cambios se guardan aquí y solo se aplican al confirmar.
              </p>
              {presentationEditingLocked ? (
                <div
                  className="msg"
                  role="status"
                  data-testid="sheet-presentation-hold-notice"
                >
                  La edición y aplicación de presentaciones está en pausa. El
                  formato legado sigue disponible.
                </div>
              ) : null}
              {presentationSheet
                ? reviewGroups.map((group) => {
                    const groupHasError = group.entries.some(
                      (entry) => entry.review?.error,
                    );
                    return (
                      <div
                        className="stack"
                        key={group.key}
                        data-testid="sheet-group"
                        data-insumo={group.name}
                      >
                        <div className="spread sheetWrap">
                          <h2>{group.name || "Sin insumo"}</h2>
                          <span
                            className={`tag ${groupHasError ? "gold" : "green"}`}
                          >
                            {group.entries.length}{" "}
                            {group.entries.length === 1
                              ? "presentación"
                              : "presentaciones"}
                          </span>
                        </div>
                        {group.entries.map(({ row, index: i, review: rowReview }) => {
                          const unitValid =
                            row.unit === "" || reviewUnits.includes(row.unit);
                          const kindValid =
                            row.kind === "" ||
                            kindEntries117.some(([key]) => key === row.kind);
                          return (
                            <section
                              className="panel stack clientForm"
                              key={i}
                            >
                              <div className="spread sheetWrap">
                                <b>Fila {i + 1}</b>
                                <span
                                  id={`row${i}`}
                                  className={`tag ${rowReview?.error ? "gold" : row.skip ? "" : "green"}`}
                                >
                                  {rowReview?.status ?? ""}
                                </span>
                              </div>
                              <label>
                                Insumo
                                <input
                                  type="text"
                                  maxLength={70}
                                  data-testid={`sheet-name-${i}`}
                                  aria-describedby={
                                    error.startsWith(`Fila ${i + 1} · `)
                                      ? "err"
                                      : undefined
                                  }
                                  value={row.name}
                                  disabled={busy || presentationEditingLocked}
                                  onChange={(event) =>
                                    patchRow(i, { name: event.target.value })
                                  }
                                />
                              </label>
                              <label>
                                Presentación
                                <input
                                  type="text"
                                  maxLength={120}
                                  data-testid={`sheet-presentation-${i}`}
                                  value={row.presentation ?? ""}
                                  disabled={busy || presentationEditingLocked}
                                  onChange={(event) =>
                                    patchRow(i, {
                                      presentation: event.target.value,
                                    })
                                  }
                                />
                              </label>
                              <div className="two">
                                <label>
                                  Tipo
                                  <select
                                    data-testid={`sheet-kind-${i}`}
                                    value={row.kind}
                                    disabled={busy || presentationEditingLocked}
                                    onChange={(event) =>
                                      patchRow(i, { kind: event.target.value })
                                    }
                                  >
                                    <option value="">Elegir tipo</option>
                                    {!kindValid ? (
                                      <option value={row.kind}>{row.kind}</option>
                                    ) : null}
                                    {kindEntries117.map(([value, label]) => (
                                      <option key={value} value={value}>
                                        {label}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                                <label>
                                  Unidad
                                  <select
                                    data-testid={`sheet-unit-${i}`}
                                    value={row.unit}
                                    disabled={busy || presentationEditingLocked}
                                    onChange={(event) =>
                                      patchRow(i, { unit: event.target.value })
                                    }
                                  >
                                    {row.unit === "" ? (
                                      <option value="">Elegir unidad</option>
                                    ) : null}
                                    {row.unit !== "" && !unitValid ? (
                                      <option value={row.unit}>{row.unit}</option>
                                    ) : null}
                                    {reviewUnits.map((unit) => (
                                      <option key={unit} value={unit}>
                                        {unit}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              </div>
                              <div className="two">
                                <label>
                                  Piezas por paquete
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    data-testid={`sheet-pieces-${i}`}
                                    value={row.pieces ?? ""}
                                    disabled={busy || presentationEditingLocked}
                                    onChange={(event) =>
                                      patchRow(i, {
                                        pieces: event.target.value,
                                      })
                                    }
                                  />
                                </label>
                                <label>
                                  Costo del paquete
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    maxLength={10}
                                    data-testid={`sheet-package-cost-${i}`}
                                    value={row.packageCost ?? ""}
                                    disabled={busy || presentationEditingLocked}
                                    onChange={(event) =>
                                      patchRow(i, {
                                        packageCost: event.target.value,
                                      })
                                    }
                                  />
                                </label>
                              </div>
                              <label className="check">
                                <input
                                  type="checkbox"
                                  data-testid={`sheet-skip-${i}`}
                                  checked={row.skip}
                                  disabled={busy || presentationEditingLocked}
                                  onChange={(event) =>
                                    patchRow(i, {
                                      skip: event.target.checked,
                                    })
                                  }
                                />
                                Saltar esta fila
                              </label>
                            </section>
                          );
                        })}
                      </div>
                    );
                  })
                : rows?.map((row, i) => {
                    const rowReview = review[i];
                    const unitValid =
                      row.unit === "" || sheetUnits117.includes(row.unit);
                    const kindValid =
                      row.kind === "" ||
                      kindEntries117.some(([key]) => key === row.kind);
                    return (
                      <section className="panel stack clientForm" key={i}>
                        <div className="spread sheetWrap">
                          <b>Fila {i + 1}</b>
                          <span
                            id={`row${i}`}
                            className={`tag ${rowReview?.error ? "gold" : row.skip ? "" : "green"}`}
                          >
                            {rowReview?.status ?? ""}
                          </span>
                        </div>
                        <label>
                          Flor o insumo
                          <input
                            type="text"
                            maxLength={70}
                            data-testid={`sheet-name-${i}`}
                            aria-describedby={
                              error.startsWith(`Fila ${i + 1} · `)
                                ? "err"
                                : undefined
                            }
                            value={row.name}
                            disabled={busy}
                            onChange={(event) =>
                              patchRow(i, { name: event.target.value })
                            }
                          />
                        </label>
                        <div className="two">
                          <label>
                            Unidad
                            <select
                              data-testid={`sheet-unit-${i}`}
                              value={row.unit}
                              disabled={busy}
                              onChange={(event) =>
                                patchRow(i, { unit: event.target.value })
                              }
                            >
                              {row.unit === "" ? (
                                <option value="">Elegir unidad</option>
                              ) : null}
                              {row.unit !== "" && !unitValid ? (
                                <option value={row.unit}>{row.unit}</option>
                              ) : null}
                              {sheetUnits117.map((unit) => (
                                <option key={unit} value={unit}>
                                  {unit}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label>
                            Costo por unidad
                            <input
                              type="text"
                              inputMode="decimal"
                              maxLength={10}
                              data-testid={`sheet-base-${i}`}
                              value={row.base}
                              disabled={busy}
                              onChange={(event) =>
                                patchRow(i, { base: event.target.value })
                              }
                            />
                          </label>
                        </div>
                        <label>
                          Tipo si es nuevo
                          <select
                            data-testid={`sheet-kind-${i}`}
                            value={row.kind}
                            disabled={busy}
                            onChange={(event) =>
                              patchRow(i, { kind: event.target.value })
                            }
                          >
                            <option value="">Elegir tipo</option>
                            {!kindValid ? (
                              <option value={row.kind}>{row.kind}</option>
                            ) : null}
                            {kindEntries117.map(([value, label]) => (
                              <option key={value} value={value}>
                                {label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="check">
                          <input
                            type="checkbox"
                            data-testid={`sheet-skip-${i}`}
                            checked={row.skip}
                            disabled={busy}
                            onChange={(event) =>
                              patchRow(i, { skip: event.target.checked })
                            }
                          />
                          Saltar esta fila
                        </label>
                      </section>
                    );
                  })}
              {errorBox}
              <div className="actions sticky">
                <button
                  type="button"
                  className="btn light"
                  data-testid="sheet-later"
                  disabled={busy}
                  onClick={() => void goBack()}
                >
                  Seguir después
                </button>
                <button
                  ref={applyTriggerRef}
                  type="button"
                  className="btn"
                  data-testid="sheet-check"
                  disabled={busy}
                  onClick={openApply}
                >
                  Revisar cambios
                </button>
              </div>
            </div>
          </>
        )}

        {dialog ? (
          <dialog
            ref={dialogRef}
            className="clientDialog"
            aria-labelledby="sheet-dialog-title"
            aria-describedby={
              dialog === "apply" && applyHoldBlocked
                ? "sheet-apply-hold-notice"
                : undefined
            }
            onCancel={(event) => {
              event.preventDefault();
              closeDialog();
            }}
            onClose={() => {
              if (aliveRef.current && !busyRef.current) {
                setDialog(null);
                setConfirm(null);
              }
            }}
          >
            <div className="clientForm stack">
              <h2 id="sheet-dialog-title">
                {dialog === "discard" ? "Descartar carga" : "Confirmar carga"}
              </h2>

              {dialog === "discard" ? (
                <div className="stack">
                  <p>Se descartará la carga pendiente. Podrás recuperarla con Deshacer.</p>
                  <small>{rows?.length ?? 0} filas pendientes</small>
                </div>
              ) : confirm ? (
                presentationSheet ? (
                  <div className="stack">
                    {confirmGroups.map((group) => (
                      <div
                        className="stack"
                        key={group.key}
                        data-testid="sheet-confirm-group"
                      >
                        <b>{group.name || "Sin insumo"}</b>
                        {group.entries.map(({ row, index, review: rowReview }) => {
                          const cents =
                            rowReview?.packagePriceCents ?? rowReview?.cents ?? 0;
                          const pieces = rowReview?.unitsPerPackage ?? 0;
                          const unit = rowReview?.recipeUnit ?? row.unit;
                          return (
                            <div className="sheet-line" key={index}>
                              <div className="spread wrap">
                                <span>{row.presentation || "Presentación"}</span>
                                <span>
                                  {formatMoney(cents)} / {pieces} {unit}
                                </span>
                              </div>
                              {rowReview ? (
                                <small>{rowReview.status}</small>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    ))}
                    {!applyHoldBlocked ? (
                      <small>
                        Se guardarán las presentaciones por insumo. Se conservan
                        los demás datos de cada ficha.
                      </small>
                    ) : null}
                  </div>
                ) : (
                  <div className="stack">
                    {confirm.rows.map((row, i) => {
                      const rowReview = confirm.review[i];
                      const cents = rowReview?.cents ?? 0;
                      return (
                        <div className="sheet-line" key={i}>
                          <div className="spread wrap">
                            <b>{row.name}</b>
                            <span>
                              {formatMoney(cents)} / {row.unit}
                            </span>
                          </div>
                          {rowReview ? (
                            <small>{rowReview.status}</small>
                          ) : null}
                        </div>
                      );
                    })}
                    <small>
                      Se actualizará el costo habitual. Los precios de temporada
                      seguirán activos.
                    </small>
                  </div>
                )
              ) : null}

              {error ? (
                <div role="alert" className="msg warn">
                  {error}
                </div>
              ) : null}

              <div className="clientFoot">
                {dialog === "apply" && applyHoldBlocked ? (
                  <div
                    id="sheet-apply-hold-notice"
                    className="msg"
                    role="status"
                    data-testid="sheet-apply-hold-notice"
                  >
                    {PRESENTATION_APPLY_HOLD117}
                  </div>
                ) : null}
                <button
                  type="button"
                  className="btn light"
                  data-testid="sheet-close"
                  disabled={busy}
                  onClick={closeDialog}
                >
                  Cancelar
                </button>
                {dialog === "discard" ? (
                  <button
                    type="button"
                    className="btn"
                    data-testid="sheet-confirm-discard"
                    disabled={busy}
                    onClick={() => void confirmDiscard()}
                  >
                    Descartar carga
                  </button>
                ) : (
                  <button
                    type="button"
                    className={applyHoldBlocked ? "btn light" : "btn"}
                    data-testid="sheet-apply"
                    disabled={busy || applyHoldBlocked}
                    aria-describedby={
                      applyHoldBlocked ? "sheet-apply-hold-notice" : undefined
                    }
                    onClick={() => void confirmApply()}
                  >
                    Aplicar {confirm?.rows.length ?? 0} filas
                  </button>
                )}
              </div>
            </div>
          </dialog>
        ) : null}
    </>
  );
}
