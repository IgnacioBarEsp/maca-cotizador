// La foto de una ficha, en 4:5: se toca y una hoja ofrece tomarla, elegirla o quitarla. Sin foto, la caja dice qué hacer.
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SystemSheet } from './system/BottomSheet';
import { ListRow } from './system/ListRow';
import { Notice } from './system/Notice';
import { PhotoFrame } from './system/PhotoCard';
import { spacing } from './system/tokens';
import { PHOTO_REJECTED, type PhotoDraft } from './usePhotoDraft';

export function PhotoField({ photo, disabled = false, small = false }: { photo: PhotoDraft; disabled?: boolean; small?: boolean }) {
  const [open, setOpen] = useState(false);
  const choose = async (source: 'camera' | 'library') => { if (await photo.choose(source)) setOpen(false); };
  return (
    <View style={styles.wrap}>
      <Pressable accessibilityRole="button" accessibilityLabel={photo.key ? 'Cambiar la foto' : 'Agregar una foto'} disabled={disabled} onPress={() => setOpen(true)}
        style={({ pressed }) => [small ? styles.small : styles.large, pressed && styles.pressed]}>
        <PhotoFrame uri={photo.uri} pending={photo.pending} label="Agregar foto" style={photo.key || small ? undefined : styles.empty} />
      </Pressable>
      {photo.rejected ? <Notice tone="ocre" text={PHOTO_REJECTED} /> : null}
      <SystemSheet open={open} title="Foto" onClose={() => setOpen(false)}>
        <View>
          <ListRow title="Tomar foto" disabled={photo.picking} onPress={() => void choose('camera')} chevron={false} />
          <ListRow title="Elegir de tus fotos" disabled={photo.picking} onPress={() => void choose('library')} chevron={false} divider={Boolean(photo.key)} />
          {photo.key ? <ListRow title="Quitar la foto" onPress={() => { photo.remove(); setOpen(false); }} chevron={false} divider={false} /> : null}
        </View>
        {photo.note ? <Notice tone="ocre" text={photo.note} /> : null}
      </SystemSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.s12 },
  // Grande, pero con lugar para el nombre y el precio en la primera pantalla de un teléfono.
  large: { width: '100%', maxWidth: 360, alignSelf: 'center' },
  // Sin foto no hay nada que ver en grande: la caja baja para que la receta quepa sin recorrer.
  empty: { aspectRatio: 2 },
  small: { width: 112 },
  pressed: { opacity: 0.85 },
});
