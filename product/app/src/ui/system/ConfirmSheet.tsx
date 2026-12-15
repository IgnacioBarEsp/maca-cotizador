// Confirmación destructiva del sistema base (E7), que reemplaza a `ConfirmWindow`: una hoja con la pregunta por título,
// una línea de consecuencia con folio o importe, el botón terracota lleno con verbo y objeto («Borrar Ramo Luna») y
// «Cancelar». Exactamente dos salidas. Las pantallas aún no la usan: la migración es de lotes posteriores.
import { StyleSheet, Text } from 'react-native';
import { SheetPanel, SystemSheet } from './BottomSheet';
import { SystemButton } from './Button';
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

function ConfirmFooter({ confirmLabel, onConfirm, onCancel, busy, busyLabel }: Pick<ConfirmProps, 'confirmLabel' | 'onConfirm' | 'onCancel' | 'busy' | 'busyLabel'>) {
  return (
    <>
      <SystemButton label={confirmLabel} destructive onPress={onConfirm} busy={busy} busyLabel={busyLabel ?? 'Borrando…'} />
      <SystemButton label="Cancelar" level="terciario" onPress={onCancel} disabled={busy} />
    </>
  );
}

function Consequence({ text }: { text: string }) {
  const { c, t } = useSystem();
  return <Text style={[t.body, styles.consequence, { color: c.ink }]}>{text}</Text>;
}

export function ConfirmSheet({ open, question, consequence, ...actions }: ConfirmProps & { open: boolean }) {
  return (
    <SystemSheet open={open} title={question} onClose={actions.busy ? () => undefined : actions.onCancel} footer={<ConfirmFooter {...actions} />}>
      <Consequence text={consequence} />
    </SystemSheet>
  );
}

/** La misma confirmación, dibujada en línea para la vitrina. */
export function ConfirmPanel({ question, consequence, ...actions }: ConfirmProps) {
  return (
    <SheetPanel title={question} onClose={actions.onCancel} footer={<ConfirmFooter {...actions} />}>
      <Consequence text={consequence} />
    </SheetPanel>
  );
}

const styles = StyleSheet.create({
  consequence: { flexShrink: 1 },
});
