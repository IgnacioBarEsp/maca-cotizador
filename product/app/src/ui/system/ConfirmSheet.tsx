// Confirmación destructiva del sistema base (E7), que reemplaza a `ConfirmWindow`: una hoja con la pregunta por título,
// una línea de consecuencia con folio o importe, el botón terracota lleno con verbo y objeto («Borrar Ramo Luna») y
// «Cancelar». Exactamente dos salidas. Las pantallas aún no la usan: la migración es de lotes posteriores.
// Mientras borra («Borrando…»), un solo bloqueo apaga las dos salidas y todas las de la hoja: «Cancelar», ×, velo, atrás y
// arrastre. Si el borrado falla (la promesa se rechaza o se cumple con `null` o `false`, como `api.change`), se libera
// para reintentar o salir, y dice debajo del botón que no se pudo (08, «Error»: qué pasó y qué hacer, junto a lo que
// falló); la línea se quita al reintentar. Si sale bien, sigue bloqueada mientras la hoja se va y hasta que se abra otra vez.
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { SheetPanel, SystemSheet } from './BottomSheet';
import { createSingleFlight, SystemButton } from './Button';
import { useSystem } from './SystemProvider';

export interface ConfirmProps {
  /** «¿Borrar Ramo Luna?» */
  question: string;
  /** «Se borra el ramo. Sus 2 cotizaciones enviadas conservan el precio.» */
  consequence: string;
  /** Verbo y objeto: «Borrar Ramo Luna». */
  confirmLabel: string;
  onConfirm: () => void | Promise<unknown>;
  onCancel: () => void;
  busy?: boolean;
  busyLabel?: string;
  /** Lo que dice si el borrado falla (QA PR R4, Z). */
  failedLabel?: string;
}

/** La línea de error de un borrado que falló: qué pasó y qué hacer. */
export const DELETE_FAILED = 'No se pudo borrar. Revisa la conexión e inténtalo otra vez.';

/**
 * El bloqueo de la confirmación, sin React, para probarlo entero (Reemplazo Astra R3, X). Un borrado que salió bien no se
 * repite: queda bloqueado mientras la hoja sale y hasta que se abra otra vez (Astra R2, F). Si falla, se libera para
 * reintentar. Con la hoja cerrándose (`open` falso) tampoco acepta nada.
 */
export function createConfirmLock(onChange: (pending: boolean) => void, onFailed: (failed: boolean) => void = () => undefined) {
  const flight = createSingleFlight(onChange, { holdOnSuccess: true });
  let wasOpen: boolean | null = null;
  return {
    /** La hoja se abrió otra vez: vuelve a aceptar y sin el error de antes. */
    openChanged(open: boolean) {
      if (open && wasOpen === false) { flight.reset(); onFailed(false); }
      wasOpen = open;
    },
    locked(busy: boolean, pending: boolean, open: boolean) { return busy || pending || !open; },
    /** Al reintentar se quita el error; si falla otra vez, vuelve (QA PR R4, Z). */
    confirm(open: boolean, onConfirm: ConfirmProps['onConfirm'], busy: boolean) {
      const result = open ? flight.press(onConfirm, busy) : null;
      if (!result) return null;
      onFailed(false);
      return result.then((ok) => { onFailed(!ok); return ok; });
    },
  };
}

/** El bloqueo de `createConfirmLock` dentro de React. */
export function useConfirmLock(onConfirm: ConfirmProps['onConfirm'], busy = false, open = true) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const lock = useRef<ReturnType<typeof createConfirmLock> | null>(null);
  lock.current ??= createConfirmLock(setPending, setFailed);
  useEffect(() => { lock.current?.openChanged(open); }, [open]);
  const locked = lock.current.locked(busy, pending, open);
  const confirm = () => { void lock.current?.confirm(open, onConfirm, busy); };
  return { locked, confirm, failed };
}

/** El pie de la confirmación; exportado para probar sus estados. */
export function ConfirmFooter({ confirmLabel, confirm, onCancel, locked, busyLabel, failed, failedLabel }: Pick<ConfirmProps, 'confirmLabel' | 'onCancel' | 'busyLabel' | 'failedLabel'> & { confirm: () => void; locked: boolean; failed: boolean }) {
  const { c, t } = useSystem();
  return (
    <>
      <SystemButton label={confirmLabel} destructive onPress={confirm} busy={locked} busyLabel={busyLabel ?? 'Borrando…'} />
      {failed && !locked ? (
        <Text testID="borrado-fallido" accessibilityLiveRegion="polite" style={[t.meta, { color: c.terracota }]}>
          {failedLabel ?? DELETE_FAILED}
        </Text>
      ) : null}
      <SystemButton label="Cancelar" level="terciario" onPress={onCancel} disabled={locked} />
    </>
  );
}

function Consequence({ text }: { text: string }) {
  const { c, t } = useSystem();
  return <Text style={[t.body, styles.consequence, { color: c.ink }]}>{text}</Text>;
}

/** `onClosed`: cuando la hoja ya se fue, para devolver el foco a quien la abrió (ver `SystemSheet`). */
export function ConfirmSheet({ open, question, consequence, confirmLabel, onConfirm, onCancel, onClosed, busy, busyLabel, failedLabel }: ConfirmProps & { open: boolean; onClosed?: () => void }) {
  const { locked, confirm, failed } = useConfirmLock(onConfirm, busy, open);
  return (
    <SystemSheet open={open} title={question} onClose={onCancel} onClosed={onClosed} dismissible={!locked}
      footer={<ConfirmFooter confirmLabel={confirmLabel} confirm={confirm} onCancel={onCancel} locked={locked} busyLabel={busyLabel} failed={failed} failedLabel={failedLabel} />}>
      <Consequence text={consequence} />
    </SystemSheet>
  );
}

/** La misma confirmación, dibujada en línea para la vitrina. */
export function ConfirmPanel({ question, consequence, confirmLabel, onConfirm, onCancel, busy, busyLabel, failedLabel }: ConfirmProps) {
  const { locked, confirm, failed } = useConfirmLock(onConfirm, busy);
  return (
    <SheetPanel title={question} onClose={onCancel} dismissible={!locked}
      footer={<ConfirmFooter confirmLabel={confirmLabel} confirm={confirm} onCancel={onCancel} locked={locked} busyLabel={busyLabel} failed={failed} failedLabel={failedLabel} />}>
      <Consequence text={consequence} />
    </SheetPanel>
  );
}

const styles = StyleSheet.create({
  consequence: { flexShrink: 1 },
});
