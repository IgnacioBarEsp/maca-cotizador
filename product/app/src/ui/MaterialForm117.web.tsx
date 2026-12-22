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
import type {
  MaterialFormProps117,
  MaterialPresentationBinAction117,
  MaterialPresentationBinCanonical117,
  MaterialPresentationBinRead117,
  MaterialPresentationBinReadResult117,
  MaterialPresentationBinRequest117,
} from "../catalog/materialTypes117";
import { materialInputOf } from "../catalog/repository";
import type { MaterialRecord } from "../catalog/repository";
import type { MaterialPresentation } from "../../../shared/src/domain/material-presentations";
import { isBinnedPresentation, isValidPresentationBin } from "../../../shared/src/domain/presentation-bin117";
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

declare const process: { env: Record<string, string | undefined> };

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
  /** Optional shell snapshot; changing it re-observes a pending presentation operation. */
  snapshot?: string;
};

type BinAction117 = MaterialPresentationBinAction117;

type BinSnapshot117 = { fingerprint: string; revision?: number };
type BinNotice117 = {
  kind: "pending" | "retired" | "conflict" | "error";
  id: string;
  name: string;
  action: BinAction117;
  materialId: string;
  message?: string;
  presentationRetired?: boolean;
  opId?: string;
  /** Fingerprint intended by the queued operation. */
  target?: string;
  /** Confirmed canonical snapshot used by Deshacer. */
  canonical?: BinSnapshot117;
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
  const presentationsHold =
    process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === "true";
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
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const photoBusyRef = useRef(false);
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
  const { presentationBin = null } = props;
  const holdPresentations =
    process.env.EXPO_PUBLIC_HOLD_MATERIAL_PRESENTATIONS117 === "true";
  const canPresentationBin = !holdPresentations && Boolean(presentationBin?.can && original);
  const [binNotice, setBinNoticeState] = useState<BinNotice117 | null>(null);
  const binNoticeRef = useRef<BinNotice117 | null>(null);
  const presentationBinRef = useRef(presentationBin);
  presentationBinRef.current = presentationBin;
  const holdPresentationsRef = useRef(holdPresentations);
  holdPresentationsRef.current = holdPresentations;
  const [binBusy, setBinBusy] = useState(false);
  const [, setBinVersion] = useState(0);
  const binBusyRef = useRef(false);
  const binTokenRef = useRef(0);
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

  const binAccessCurrent = (scope: string | undefined, materialId: string): boolean =>
    mountedRef.current && presentationBinRef.current?.can === true
    && presentationBinRef.current?.scope === scope && originalRef.current?.id === materialId;

  const writeBinNotice = (next: BinNotice117 | null): void => {
    binNoticeRef.current = next;
    if (mountedRef.current) setBinNoticeState(next);
  };

  const parseBinFingerprint = (fingerprint: string): MaterialPresentation[] | null => {
    try {
      const parsed: unknown = JSON.parse(fingerprint);
      return Array.isArray(parsed) ? (parsed as MaterialPresentation[]) : null;
    } catch {
      return null;
    }
  };

  const applyBinSnapshot = (fingerprint: string, revision?: number, bump = false): void => {
    const current = originalRef.current;
    const presentations = parseBinFingerprint(fingerprint);
    if (!current || !presentations) return;
    const next: MaterialRecord = { ...current, presentations };
    const oldRev = (current as unknown as { revision?: unknown }).revision;
    if (typeof revision === "number") (next as unknown as { revision?: number }).revision = revision;
    else if (bump && typeof oldRev === "number") (next as unknown as { revision?: number }).revision = oldRev + 1;
    originalRef.current = next;
    if (mountedRef.current) setBinVersion((value) => value + 1);
  };

  const validBinCanonical = (canonical: MaterialPresentationBinCanonical117 | undefined, materialId: string) =>
    canonical && canonical.materialId === materialId && parseBinFingerprint(canonical.fingerprint) !== null
      ? canonical
      : undefined;

  const exactBinConfirmation = (notice: BinNotice117, canonical: MaterialPresentationBinCanonical117): boolean => {
    if (notice.target !== undefined && canonical.fingerprint !== notice.target) return false;
    const target = parseBinFingerprint(canonical.fingerprint)?.find((entry) => entry && typeof entry === "object" && entry.id === notice.id);
    return Boolean(target && isValidPresentationBin(target)
      && (notice.action === "retire" ? isBinnedPresentation(target) : !isBinnedPresentation(target)));
  };

  const binReasonText = (reason: string, action: BinAction117): string => {
    const clean = reason.trim();
    if (clean === "conflict" || clean === "stale") return "Otra persona cambió la ficha.";
    if (clean === "forbidden") {
      return action === "restore"
        ? "Pide a una administradora que recupere la ficha."
        : "No tienes permiso para retirar presentaciones.";
    }
    if (clean === "gone") return "Ya no está disponible.";
    if (clean === "scope") return "La sesión cambió. Vuelve a abrir la ficha.";
    if (clean === "discarded") return "No se pudo guardar el cambio.";
    return clean || "No se pudo guardar el cambio.";
  };

  const rejectBin = (notice: BinNotice117, reason: string, canonicalInput?: MaterialPresentationBinCanonical117): void => {
    const canonical = validBinCanonical(canonicalInput, notice.materialId);
    if (canonical) applyBinSnapshot(canonical.fingerprint, canonical.revision);
    const target = canonical
      ? parseBinFingerprint(canonical.fingerprint)?.find((entry) => entry && typeof entry === "object" && entry.id === notice.id)
      : originalRef.current?.presentations?.find((entry) => entry.id === notice.id);
    writeBinNotice({
      kind: "conflict",
      id: notice.id,
      name: notice.name,
      action: notice.action,
      materialId: notice.materialId,
      message: binReasonText(reason, notice.action),
      presentationRetired: Boolean(target && isBinnedPresentation(target)),
    });
  };

  const applyBinReadResult = (notice: BinNotice117, result: MaterialPresentationBinReadResult117): void => {
    if (result.status === "pending") {
      const action = result.action ?? notice.action;
      if (!notice.opId || action !== notice.action || result.opId !== notice.opId
          || (result.fingerprint !== undefined && result.fingerprint !== notice.target)) {
        writeBinNotice({
          ...notice,
          action,
          opId: result.opId,
          ...(result.fingerprint !== undefined ? { target: result.fingerprint } : {}),
        });
      }
      return;
    }
    const canonical = validBinCanonical(result.canonical, notice.materialId);
    if (result.status === "none" && !canonical) return;
    if (result.status === "rejected") {
      rejectBin(notice, result.reason, canonical);
    } else if (!canonical || !exactBinConfirmation(notice, canonical)) {
      rejectBin(notice, result.status === "none" ? "conflict" : "La presentación guardada no coincide con la solicitada.", canonical);
    } else {
      applyBinSnapshot(canonical.fingerprint, canonical.revision);
      if (notice.action === "restore") {
        focusRetireRef.current = notice.id;
        writeBinNotice(null);
      } else {
        writeBinNotice({
          kind: "retired",
          id: notice.id,
          name: notice.name,
          action: "retire",
          materialId: notice.materialId,
          canonical: { fingerprint: canonical.fingerprint, revision: canonical.revision },
        });
      }
    }
  };

  const readBin = async (query: MaterialPresentationBinRead117): Promise<MaterialPresentationBinReadResult117> => {
    const read = presentationBinRef.current?.port?.read;
    return typeof read === "function" ? read(query) : { status: "none" };
  };

  const readCanonicalNow = async (
    materialId: string,
    presentationId: string,
    action: BinAction117,
  ): Promise<MaterialPresentationBinCanonical117 | undefined> => {
    const access = presentationBinRef.current;
    if (typeof access?.port?.read !== "function" || access.local === true || holdPresentationsRef.current) return undefined;
    try {
      const result = await readBin({ materialId, presentationId, action });
      return result.status === "pending" ? undefined : validBinCanonical(result.canonical, materialId);
    } catch {
      return undefined;
    }
  };

  const isBinScopeError = (cause: unknown): boolean =>
    cause instanceof Error && (cause.name === "LocalWriteScopeError" || cause.message === "La sesión cambió.");

  const followBin = async (notice: BinNotice117): Promise<void> => {
    if (!notice.opId) return;
    const token = ++binTokenRef.current;
    const scope = presentationBinRef.current?.scope;
    const materialId = notice.materialId;
    let result: MaterialPresentationBinReadResult117;
    try {
      result = await readBin({
        materialId,
        presentationId: notice.id,
        action: notice.action,
        opId: notice.opId,
        ...(notice.target !== undefined ? { fingerprint: notice.target } : {}),
      });
    } catch (cause) {
      if (!binAccessCurrent(scope, materialId) || binTokenRef.current !== token) return;
      const latest = binNoticeRef.current;
      if (latest && latest.kind === "pending" && latest.opId === notice.opId && isBinScopeError(cause)) {
        rejectBin(latest, "scope");
      }
      return;
    }
    if (!binAccessCurrent(scope, materialId) || binTokenRef.current !== token) return;
    const latest = binNoticeRef.current;
    if (!latest || latest.kind !== "pending" || latest.opId !== notice.opId || latest.id !== notice.id) return;
    applyBinReadResult(latest, result);
  };

  const hasBinReader = typeof presentationBin?.port?.read === "function";
  const binSnapshot = presentationBin?.snapshot ?? presentationBin?.port?.snapshot ?? props.snapshot ?? JSON.stringify([
    props.original?.id ?? null,
    (props.original as unknown as { revision?: unknown } | null)?.revision ?? null,
    (props.original as unknown as { presentations?: unknown } | null)?.presentations ?? null,
  ]);

  useEffect(() => {
    const access = presentationBin;
    const current = originalRef.current;
    if (!canPresentationBin || holdPresentations || access?.local === true || typeof access?.port?.read !== "function" || !current) return;
    const scope = access.scope;
    const materialId = current.id;
    const read = access.port.read;
    const saved = (current.presentations ?? []).filter((entry) => entry && typeof entry === "object" && typeof entry.id === "string");
    let cancelled = false;
    const stillHere = (): boolean => !cancelled && mountedRef.current
      && presentationBinRef.current?.can === true && presentationBinRef.current?.scope === scope
      && presentationBinRef.current?.local !== true && originalRef.current?.id === materialId;
    const run = async (): Promise<void> => {
      const token = ++binTokenRef.current;
      const pending = binNoticeRef.current;
      if (!pending && saved.length === 0) return;
      if (pending?.kind === "pending" && pending.opId) {
        void followBin(pending);
        return;
      }
      if (binNoticeRef.current || saved.length === 0) return;
      let result: MaterialPresentationBinReadResult117;
      try {
        result = await read({ materialId });
      } catch {
        return;
      }
      if (!stillHere() || binTokenRef.current !== token || binNoticeRef.current || result.status !== "pending") return;
      const now = originalRef.current;
      if (!now) return;
      const list = (now.presentations ?? []).filter((entry) => entry && typeof entry === "object" && typeof entry.id === "string");
      let presentation = result.presentationId ? list.find((entry) => entry.id === result.presentationId) : undefined;
      if (!presentation && result.fingerprint) {
        const intended = parseBinFingerprint(result.fingerprint);
        const changed = intended
          ? list.filter((entry) => {
              const target = intended.find((candidate) => candidate && typeof candidate === "object" && candidate.id === entry.id);
              return Boolean(target && isBinnedPresentation(target) !== isBinnedPresentation(entry));
            })
          : [];
        if (changed.length === 1) presentation = changed[0];
      }
      if (!presentation) return;
      writeBinNotice({
        kind: "pending",
        id: presentation.id,
        name: (presentation.label ?? "").trim() || presentation.label || "Presentación",
        action: result.action ?? (isBinnedPresentation(presentation) ? "restore" : "retire"),
        materialId,
        opId: result.opId,
        ...(result.fingerprint !== undefined ? { target: result.fingerprint } : {}),
      });
    };
    void run();
    const wake = (): void => { if (stillHere()) void run(); };
    const win = typeof window !== "undefined" ? window : null;
    const doc = typeof document !== "undefined" ? document : null;
    const onVisibility = (): void => {
      const state = doc?.visibilityState;
      if (state === undefined || state === "visible") wake();
    };
    win?.addEventListener?.("focus", wake);
    win?.addEventListener?.("pageshow", wake);
    doc?.addEventListener?.("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      binTokenRef.current += 1;
      win?.removeEventListener?.("focus", wake);
      win?.removeEventListener?.("pageshow", wake);
      doc?.removeEventListener?.("visibilitychange", onVisibility);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [binSnapshot, canPresentationBin, holdPresentations, presentationBin?.local, presentationBin?.scope, original?.id, hasBinReader]);

  const runBinOperation = async (
    id: string,
    name: string,
    action: BinAction117,
    expected?: BinSnapshot117,
  ): Promise<void> => {
    const current = originalRef.current;
    if (!current) return;
    const isRetire = action === "retire";
    const materialId = current.id;
    const revision = (current as unknown as { revision?: number }).revision;
    const fingerprint = JSON.stringify(current.presentations ?? []);
    const scope = presentationBinRef.current?.scope;
    const failMessage = isRetire ? "No se pudo retirar la presentación." : "La lista de presentaciones cambió.";
    binBusyRef.current = true; setBinBusy(true); setError("");
    try {
      const access = presentationBinRef.current;
      if (holdPresentationsRef.current || !access?.can) throw new Error("No autorizado.");
      if (typeof access.port?.change !== "function") throw new Error("No se pudo actualizar la presentación.");
      const expectedRevision = isRetire ? revision : expected?.revision;
      const expectedFingerprint = isRetire ? fingerprint : expected?.fingerprint;
      const request: MaterialPresentationBinRequest117 = {
        materialId,
        presentationId: id,
        action,
        ...(typeof expectedRevision === "number" ? { expectedRevision } : {}),
        ...(expectedFingerprint !== undefined ? { expectedFingerprint } : {}),
      };
      const result = await access.port.change(request);
      if (!binAccessCurrent(scope, materialId)) return;
      if (result.state !== (isRetire ? "binned" : "restored")) {
        throw new Error(isRetire ? "No se pudo confirmar el retiro." : "La lista de presentaciones cambió; la presentación sigue retirada.");
      }
      const currentAccess = presentationBinRef.current;
      if (currentAccess?.local === true || typeof currentAccess?.port?.read !== "function") {
        if (isRetire) {
          applyBinSnapshot(result.fingerprint, undefined, result.opId !== null);
          writeBinNotice({
            kind: "retired", id, name, action, materialId,
            canonical: { fingerprint: result.fingerprint, ...(typeof revision === "number" ? { revision } : {}) },
          });
        } else {
          focusRetireRef.current = id;
          applyBinSnapshot(result.fingerprint, undefined, result.opId !== null);
          writeBinNotice(null);
        }
        return;
      }
      const pending: BinNotice117 = {
        kind: "pending", id, name, action, materialId, target: result.fingerprint,
        ...(result.opId !== null ? { opId: result.opId } : {}),
      };
      if (result.opId !== null) {
        writeBinNotice(pending);
        void followBin(pending);
        return;
      }
      let reconciled: MaterialPresentationBinReadResult117;
      try {
        reconciled = await readBin({ materialId, presentationId: id, action, fingerprint: result.fingerprint });
      } catch (cause) {
        if (!binAccessCurrent(scope, materialId)) return;
        rejectBin(pending, cause instanceof Error && cause.message.trim() ? cause.message
          : isRetire ? "No se pudo confirmar el retiro." : failMessage);
        return;
      }
      if (!binAccessCurrent(scope, materialId)) return;
      if (reconciled.status === "pending") {
        const followed: BinNotice117 = {
          ...pending,
          opId: reconciled.opId,
          action: reconciled.action ?? action,
          target: reconciled.fingerprint ?? result.fingerprint,
        };
        writeBinNotice(followed);
        void followBin(followed);
        return;
      }
      applyBinReadResult(pending, reconciled);
    } catch (cause) {
      if (!binAccessCurrent(scope, materialId)) return;
      const message = cause instanceof Error && cause.message.trim() ? cause.message : failMessage;
      const canonical = await readCanonicalNow(materialId, id, action);
      if (!binAccessCurrent(scope, materialId)) return;
      if (isRetire) {
        if (canonical) applyBinSnapshot(canonical.fingerprint, canonical.revision);
        writeBinNotice({ kind: "error", id, name, action, materialId, message });
      } else if (canonical) {
        const target = parseBinFingerprint(canonical.fingerprint)?.find((entry) => entry && typeof entry === "object" && entry.id === id);
        applyBinSnapshot(canonical.fingerprint, canonical.revision);
        writeBinNotice({
          kind: "conflict", id, name, action, materialId, message,
          presentationRetired: Boolean(target && isBinnedPresentation(target)),
        });
      } else {
        writeBinNotice({ kind: "conflict", id, name, action, materialId, message, presentationRetired: true });
      }
    } finally {
      binBusyRef.current = false;
      if (mountedRef.current) setBinBusy(false);
    }
  };

  const retirePresentation = async (index: number): Promise<void> => {
    const row = v.presentations[index];
    const current = originalRef.current;
    const saved = current?.presentations?.find((p) => p.id === row?.id);
    if (!row || row.source !== "saved" || !current || !canPresentationBin || holdPresentations || !saved ||
        isBinnedPresentation(saved) || binBusyRef.current || busyRef.current ||
        binNoticeRef.current?.kind === "pending") return;
    await runBinOperation(saved.id, row.label.trim() || saved.label, "retire");
  };

  const undoRetirePresentation = async (): Promise<void> => {
    const notice = binNoticeRef.current;
    if (!notice || notice.kind !== "retired" || !canPresentationBin || holdPresentations || binBusyRef.current || !originalRef.current) return;
    await runBinOperation(notice.id, notice.name, "restore", notice.canonical);
  };

  useEffect(() => {
    let alive = true;
    const photos = props.photos;
    const key = v.photoKey;
    if (!photos || !key) {
      setPhotoSrc(null);
      return;
    }
    photos.preview(key)
      .then((url) => { if (alive) setPhotoSrc(url); })
      .catch(() => { if (alive) setPhotoSrc(null); });
    return () => { alive = false; };
  }, [props.photos, v.photoKey]);

  const patch = (changes: Partial<Form117>): void => {
    setV((prev) => ({ ...prev, ...changes }));
    setUnitOffer(null);
    if (error !== "") {
      setError("");
    }
  };

  const pickPhoto = async (): Promise<void> => {
    const photos = props.photos;
    if (!photos || photoBusyRef.current || busyRef.current) return;
    photoBusyRef.current = true;
    setPhotoBusy(true);
    setError("");
    try {
      const res = await photos.pick();
      if ("cancelled" in res) return;
      if ("image" in res) {
        const key = photos.stage(res.image);
        patch({ photoKey: key });
      } else {
        setError("No se pudo cambiar la foto. Intenta de nuevo.");
      }
    } catch {
      setError("No se pudo cambiar la foto. Intenta de nuevo.");
    } finally {
      photoBusyRef.current = false;
      if (mountedRef.current) setPhotoBusy(false);
    }
  };

  const patchPresentation = (
    index: number,
    changes: Partial<PresentationForm117>,
  ): void => {
    if (presentationsHold) return;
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
    if (presentationsHold) return;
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
    if (presentationsHold) return;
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
    if (presentationsHold) return;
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
    if (presentationsHold) return;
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
    if (presentationsHold) return;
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
              {original && props.openUsedIn ? (
                <button
                  type="button"
                  className="btn light"
                  data-testid="stock-used-in"
                  disabled={busy}
                  onClick={props.openUsedIn}
                >
                  Ramos que lo usan
                </button>
              ) : null}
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

        {props.photos ? (
          <div className="k18-photo-url">
            <div className="beThumb">
              {photoSrc ? <img src={photoSrc} alt={v.name.trim() || "Flor o insumo"} /> : <span>Sin foto</span>}
            </div>
            <div className="ck-actions">
              <button
                type="button"
                className="btn light"
                data-testid="stock-photo"
                disabled={busy || photoBusy}
                onClick={() => { void pickPhoto(); }}
              >
                {photoBusy ? "Cargando foto…" : v.photoKey ? "Cambiar foto" : "Elegir foto"}
              </button>
              {v.photoKey ? (
                <button
                  type="button"
                  className="link"
                  data-testid="stock-photo-clear"
                  disabled={busy || photoBusy}
                  onClick={() => patch({ photoKey: null })}
                >
                  Dejar sin foto
                </button>
              ) : null}
            </div>
          </div>
        ) : null}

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

        <label htmlFor="stock-icon">Dibujo</label>
        <select
          id="stock-icon"
          data-testid="stock-icon"
          value={v.icon}
          onChange={(event) => patch({ icon: event.target.value })}
        >
          <option value="">Según el tipo</option>
          <option value="flor">Flor</option>
          <option value="follaje">Hoja</option>
          <option value="insumo">Insumo</option>
          <option value="caja">Caja</option>
          <option value="cinta">Cinta</option>
        </select>

        <label htmlFor="stock-color">Color del dibujo</label>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <input
            id="stock-color"
            data-testid="stock-color"
            type="color"
            style={{ width: 56, minHeight: 48, padding: 2 }}
            value={/^#[0-9a-fA-F]{6}$/.test(v.color) ? v.color : "#b85c6b"}
            onChange={(event) => patch({ color: event.target.value })}
          />
          {v.color ? (
            <button
              type="button"
              className="link"
              data-testid="stock-color-clear"
              onClick={() => patch({ color: "" })}
            >
              Sin color
            </button>
          ) : null}
        </div>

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
          {presentationsHold && (
            <div
              className="msg"
              role="status"
              data-testid="presentation-hold-notice"
            >
              La edición de presentaciones está en pausa. Los demás datos del
              insumo se pueden editar.
            </div>
          )}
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
            const pendingRow = binNotice?.kind === "pending" && binNotice.id === presentation.id;
            const pendingRetire = pendingRow && (binNotice?.action ?? "retire") === "retire";
            const pendingRestore = pendingRow && binNotice?.action === "restore";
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
                      disabled={busy || presentationsHold}
                      onClick={() => removePresentation(index)}
                    >
                      Quitar
                    </button>
                  )}
                  {canRetire && !retired && !pendingRow && (
                    <button
                      ref={(node) => {
                        if (node) retireRefs.current.set(presentation.id, node);
                        else retireRefs.current.delete(presentation.id);
                      }}
                      type="button"
                      className="link"
                      data-testid={`presentation-retire-${index}`}
                      aria-label={`Retirar ${presentation.label.trim() || "presentación"}`}
                      disabled={busy || binBusy || binNotice?.kind === "pending"}
                      aria-busy={binNotice?.kind === "pending"}
                      onClick={() => {
                        void retirePresentation(index);
                      }}
                      style={RETIRE_ACTION_STYLE}
                    >
                      Retirar
                    </button>
                  )}
                  {pendingRow ? (
                    <small
                      data-testid={`presentation-bin-pending-${index}`}
                      aria-busy="true"
                      title={pendingRetire ? PRESENTATION_BIN_TEXT117 : undefined}
                    >
                      {pendingRestore ? "Restaurando…" : "Retirando…"}
                    </small>
                  ) : retired ? (
                    <small data-testid={`presentation-retired-${index}`} title={PRESENTATION_BIN_TEXT117}>
                      Retirada
                    </small>
                  ) : null}
                </div>

                <label htmlFor={`presentation-label-${index}`}>Nombre</label>
                <input
                  id={`presentation-label-${index}`}
                  data-testid={`presentation-label-${index}`}
                  type="text"
                  value={presentation.label}
                  disabled={presentationsHold}
                  onChange={(event) =>
                    patchPresentation(index, { label: event.target.value })
                  }
                />

                <label htmlFor={`presentation-unit-${index}`}>Unidad</label>
                <select
                  id={`presentation-unit-${index}`}
                  data-testid={`presentation-unit-${index}`}
                  value={presentation.unit}
                  disabled={presentationsHold}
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
                  disabled={presentationsHold}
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
                  disabled={presentationsHold}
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
                      disabled={busy || presentationsHold}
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
              action={binNotice.action}
              presentationRetired={binNotice.presentationRetired}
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
                disabled={busy || presentationsHold}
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
            disabled={busy || presentationsHold}
            onClick={() => addPresentation()}
          >
            Añadir presentación
          </button>
        </section>

        <label htmlFor="stock-synonyms">También le dicen</label>
        <input
          id="stock-synonyms"
          data-testid="stock-synonyms"
          type="text"
          autoComplete="off"
          placeholder="Sepáralos con coma"
          value={v.synonyms}
          onChange={(event) => patch({ synonyms: event.target.value })}
        />

        <label htmlFor="stock-notes">Nota</label>
        <textarea
          id="stock-notes"
          data-testid="stock-notes"
          rows={3}
          value={v.notes}
          onChange={(event) => patch({ notes: event.target.value })}
        />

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
        {original && props.toBin ? (
          <button
            type="button"
            className="link red"
            data-testid="stock-bin"
            disabled={busy}
            onClick={props.toBin}
          >
            Mover a la papelera
          </button>
        ) : null}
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
