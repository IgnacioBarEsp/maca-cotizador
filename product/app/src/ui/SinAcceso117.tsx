import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SinAcceso117Props } from './SinAcceso117.web';
import { actionOutcome, pendingDeleteLine } from '../order/accountProfile117';
import { SIN_ACCESO_TEXTO117, SIN_ACCESO_TITULO117 } from '../order/people117';
import { Door } from '../shell/Door';
import { SystemButton } from './system/Button';
import { CredentialField } from './system/CredentialField';

export type { SinAcceso117Props } from './SinAcceso117.web';

export function SinAcceso117({
  onSignOut,
  onDeleteAccount,
  canDelete = true,
  pending = 0,
  busy = false,
  message = '',
}: SinAcceso117Props) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const working = busy || deleting;
  const allowDelete = canDelete !== false && typeof onDeleteAccount === 'function';

  const signOutNow = async () => {
    if (working) return;
    setError('');
    try {
      await onSignOut();
    } catch (failure) {
      setError(failure instanceof Error && failure.message.trim() !== '' ? failure.message.trim() : 'No pude cerrar la sesión. Inténtalo de nuevo.');
    }
  };

  const confirmDelete = async () => {
    if (!allowDelete || typeof onDeleteAccount !== 'function' || password === '' || working) return;
    const exactPassword = password;
    setDeleting(true);
    setError('');
    try {
      const outcome = actionOutcome(
        await onDeleteAccount(exactPassword),
        'No pude borrar tu cuenta. Revisa tu contraseña e inténtalo de nuevo.',
      );
      if (!outcome.ok) {
        setError(outcome.message);
        return;
      }
      setPassword('');
      setDeleteOpen(false);
    } catch (failure) {
      setError(
        failure instanceof Error && failure.message.trim() !== ''
          ? failure.message.trim()
          : 'No pude borrar tu cuenta. Revisa tu contraseña e inténtalo de nuevo.',
      );
    } finally {
      setDeleting(false);
    }
  };

  const shownError = error || message;

  return (
    <Door
      title={SIN_ACCESO_TITULO117}
      body={shownError !== '' ? `${SIN_ACCESO_TEXTO117} ${shownError}` : SIN_ACCESO_TEXTO117}
    >
      <View style={styles.stack}>
        <SystemButton
          label="Cerrar sesión"
          busy={busy}
          onPress={() => {
            void signOutNow();
          }}
        />
        {allowDelete ? (
          deleteOpen ? (
            <View style={styles.stack}>
              <Text style={styles.body}>Tu correo y contraseña dejan de servir en MACA y este teléfono borra lo tuyo. Lo que guardaste en la cuenta del taller se queda.</Text>
              <Text style={styles.body}>{pendingDeleteLine(pending)}</Text>
              <CredentialField
                label="Tu contraseña"
                kind="contrasena"
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  setError('');
                }}
                editable={!working}
                autoFocus
                last
              />
              <SystemButton
                destructive
                label="Borrar mi cuenta"
                busy={deleting}
                busyLabel="Borrando…"
                disabled={working || password === ''}
                onPress={() => {
                  void confirmDelete();
                }}
              />
              <SystemButton
                level="terciario"
                label="Conservar mi cuenta"
                disabled={working}
                onPress={() => {
                  setDeleteOpen(false);
                  setPassword('');
                  setError('');
                }}
              />
            </View>
          ) : (
            <SystemButton
              level="terciario"
              destructive
              label="Borrar mi cuenta"
              disabled={working}
              onPress={() => {
                setDeleteOpen(true);
                setPassword('');
                setError('');
              }}
            />
          )
        ) : null}
      </View>
    </Door>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 12 },
  body: { color: '#153253', lineHeight: 21 },
});
