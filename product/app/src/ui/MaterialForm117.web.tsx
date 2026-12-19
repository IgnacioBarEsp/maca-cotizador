import { useEffect, useRef, useState } from "react";
import type { FormEvent, SyntheticEvent } from "react";
import {
  beginForm117,
  packageUnit117,
  prepareForm117,
  price117,
} from "../catalog/materialForm117";
import type { Form117 } from "../catalog/materialForm117";
import { formatMoney, moneyInput } from "../catalog/format";
import type { MaterialFormProps117 } from "../catalog/materialTypes117";
import { materialInputOf } from "../catalog/repository";
import type { MaterialRecord } from "../catalog/repository";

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

export function MaterialForm117(props: MaterialFormProps117) {
  const originalRef = useRef<MaterialRecord | null>(props.original);
  const original = originalRef.current;
  const [v, setV] = useState<Form117>(() =>
    beginForm117(original, props.today),
  );
  const [error, setError] = useState("");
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

  const patch = (changes: Partial<Form117>): void => {
    setV((prev) => ({ ...prev, ...changes }));
    if (error !== "") {
      setError("");
    }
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
