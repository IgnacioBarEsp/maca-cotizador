// Takes or chooses a bouquet photo and compresses it to 1080 px wide and at most 400 KB (D-044). Works on Android and
// on the web (expo-image-picker opens the file chooser and expo-image-manipulator uses a canvas there).
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { IMAGE_MAX_BYTES, base64Bytes, type StoredImage } from '../catalog/images';

const MAX_WIDTH = 1080;
const QUALITIES = [0.72, 0.58, 0.45, 0.32];
// WebP keeps the transparent background of cut-out bouquet photos (JPEG would turn it black); iOS saves JPEG only.
const FORMAT = Platform.OS === 'ios' ? { save: SaveFormat.JPEG, type: 'image/jpeg' } : { save: SaveFormat.WEBP, type: 'image/webp' };

export type PhotoResult = { image: StoredImage } | { cancelled: true } | { problem: string };

export async function takePhoto(source: 'camera' | 'library'): Promise<PhotoResult> {
  const permission = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    return { problem: source === 'camera' ? 'Para tomar la foto, permite que MACA use la cámara en los ajustes del teléfono.' : 'Para elegir una foto, permite que MACA vea tus fotos en los ajustes del teléfono.' };
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 1 };
  const picked = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (picked.canceled || !picked.assets[0]) return { cancelled: true };
  const asset = picked.assets[0];
  try {
    const context = ImageManipulator.manipulate(asset.uri);
    if ((asset.width ?? MAX_WIDTH + 1) > MAX_WIDTH) context.resize({ width: MAX_WIDTH });
    const rendered = await context.renderAsync();
    for (const compress of QUALITIES) {
      const saved = await rendered.saveAsync({ compress, format: FORMAT.save, base64: true });
      if (saved.base64 && base64Bytes(saved.base64) <= IMAGE_MAX_BYTES) return { image: { type: FORMAT.type, base64: saved.base64 } };
    }
    return { problem: 'La foto pesa demasiado aun comprimida. Prueba con otra o recórtala.' };
  } catch {
    return { problem: 'No se pudo preparar la foto. Prueba de nuevo o elige otra.' };
  }
}
