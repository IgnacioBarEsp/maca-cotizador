// Confirmación destructiva del sistema base (E7), que reemplaza a `ConfirmWindow`: una hoja con la pregunta por título,
// una línea de consecuencia con folio o importe, el botón terracota lleno con verbo y objeto («Borrar Ramo Luna») y
// «Cancelar». Exactamente dos salidas. Las pantallas aún no la usan: la migración es de lotes posteriores.
// Mientras borra («Borrando…»), un solo bloqueo apaga las dos salidas y todas las de la hoja: «Cancelar», ×, velo, atrás y
// arrastre. Se libera cuando la promesa de `onConfirm` se cumple o falla.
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
}

/**
 * Un solo bloqueo para toda la confirmación: el borrado en curso (propio o el que dice `busy`), y después. Un borrado que
 * salió bien no se repite: la hoja sigue bloqueada mientras sale y hasta que se abra otra vez (Astra R2, F). Si falla, se
 * libera para reintentar. Con la hoja cerrándose (`open` falso) tampoco acepta nada.
 */
export function useConfirmLock(onConfirm: ConfirmProps['onConfirm'], busy = false, open = true) {
  const [pending, setPending] = useState(false);
  const flight = useRef<ReturnType<typeof createSingleFlight> | null>(null);
  flight.current ??= createSingleFlight(setPending, { holdOnSuccess: true });
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open && !wasOpen.current) flight.current?.reset();
    wasOpen.current = open;
  }, [open]);
  const locked = busy || pending || !open;
  const confirm = () => { if (open) void flight.current?.press(onConfirm, busy); };
  return { locked, confirm };
}

function ConfirmFooter({ confirmLabel, confirm, onCancel, locked, busyLabel }: Pick<ConfirmProps, 'confirmLabel' | 'onCancel' | 'busyLabel'> & { confirm: () => void; locked: boolean }) {
  return (
    <>
      <SystemButton label={confirmLabel} destructive onPress={confirm} busy={locked} busyLabel={busyLabel ?? 'Borrando…'} />
      <SystemButton label="Cancelar" level="terciario" onPress={onCancel} disabled={locked} />
    </>
  );
}

function Consequence({ text }: { text: string }) {
  const { c, t } = useSystem();
  return <Text style={[t.body, styles.consequence, { color: c.ink }]}>{text}</Text>;
}

export function ConfirmSheet({ open, question, consequence, confirmLabel, onConfirm, onCancel, busy, busyLabel }: ConfirmProps & { open: boolean }) {
  const { locked, confirm } = useConfirmLock(onConfirm, busy, open);
  return (
    <SystemSheet open={open} title={question} onClose={onCancel} dismissible={!locked}
      footer={<ConfirmFooter confirmLabel={confirmLabel} confirm={confirm} onCancel={onCancel} locked={locked} busyLabel={busyLabel} />}>
      <Consequence text={consequence} />
    </SystemSheet>
  );
}

/** La misma confirmación, dibujada en línea para la vitrina. */
export function ConfirmPanel({ question, consequence, confirmLabel, onConfirm, onCancel, busy, busyLabel }: ConfirmProps) {
  const { locked, confirm } = useConfirmLock(onConfirm, busy);
  return (
    <SheetPanel title={question} onClose={onCancel} dismissible={!locked}
      footer={<ConfirmFooter confirmLabel={confirmLabel} confirm={confirm} onCancel={onCancel} locked={locked} busyLabel={busyLabel} />}>
      <Consequence text={consequence} />
    </SheetPanel>
  );
}

const styles = StyleSheet.create({
  consequence: { flexShrink: 1 },
});
