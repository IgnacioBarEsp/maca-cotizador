import { useEffect, useRef, useState } from "react";
import type { FormEvent, SyntheticEvent } from "react";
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
import type { MaterialFormProps117 } from "../catalog/materialTypes117";
import { materialInputOf } from "../catalog/repository";
import type { MaterialRecord } from "../catalog/repository";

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
};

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
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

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
    event.preventDefault();
    if (!busyRef.current) {
      props.close();
    }
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    if (busyRef.current) {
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
    <dialog
      ref={dialogRef}
      className="clientDialog"
      aria-label="Flor o insumo"
      onCancel={handleCancel}
    >
        <form className="clientForm stack" onSubmit={handleSubmit}>
          <div className="head">
            <h2>Flor o insumo</h2>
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
            disabled={busy}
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
  );
}
