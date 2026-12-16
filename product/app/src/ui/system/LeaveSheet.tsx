// Salir de una ficha con cambios (#416, 5.1): guardar es lo primero que se ofrece; después, descartar o seguir editando.
// Si todavía no se puede guardar, «Guardar» dice qué falta.
import { StyleSheet, Text } from 'react-native';
import { SystemSheet } from './BottomSheet';
import { SystemButton } from './Button';
import { useSystem } from './SystemProvider';

export interface LeaveSheetProps {
  open: boolean;
  /** «Cambiaste el precio de Rosa roja.» o lo que se perdería. */
  consequence: string;
  onSave: () => void;
  onDiscard: () => void;
  onStay: () => void;
  /** Por qué no se puede guardar todavía; sin él, «Guardar» está encendido. */
  blocked?: string | null;
  busy?: boolean;
  onClosed?: () => void;
}

export function LeaveSheet({ open, consequence, onSave, onDiscard, onStay, blocked, busy = false, onClosed }: LeaveSheetProps) {
  const { c, t } = useSystem();
  return (
    <SystemSheet open={open} title="¿Guardar los cambios?" onClose={onStay} onClosed={onClosed} dismissible={!busy}
      footer={(
        <>
          <SystemButton label="Guardar" onPress={onSave} busy={busy} busyLabel="Guardando…" disabled={Boolean(blocked)} reason={blocked ?? undefined} />
          <SystemButton label="Descartar" level="terciario" destructive onPress={onDiscard} disabled={busy} />
          <SystemButton label="Seguir editando" level="terciario" onPress={onStay} disabled={busy} />
        </>
      )}>
      <Text style={[t.body, styles.copy, { color: c.ink }]}>{consequence}</Text>
    </SystemSheet>
  );
}

const styles = StyleSheet.create({ copy: { flexShrink: 1 } });
