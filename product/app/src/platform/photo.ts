// Takes or chooses a bouquet photo and compresses it to 1080 px wide and at most 400 KB (D-044). Works on Android and
// on the web (expo-image-picker opens the file chooser and expo-image-manipulator uses a canvas there).
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import { IMAGE_MAX_BYTES, base64Bytes, sniffType, type StoredImage } from '../catalog/images';
import { stripImageMetadata } from './imageMetadata';

const MAX_WIDTH = 1080;
const QUALITIES = [0.72, 0.58, 0.45, 0.32];
/** Background under cut-out photos when the format has no transparency (the photo frame color of the app). */
const PHOTO_BACKGROUND = '#EFE5D8';

export type PhotoResult = { image: StoredImage } | { cancelled: true } | { problem: string };

/**
 * WebP keeps the transparent background of MACA's cut-out photos. Android and most browsers encode it; Safari on
 * iPhone does not (it returns a PNG labelled as WebP), so there the photo becomes a JPEG over the frame color
 * (review M6). iOS native keeps JPEG from the manipulator.
 */
function webEncodesWebp(): boolean {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    return canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    return false;
  }
}

async function compressCanvas(uri: string, allowWebp = false): Promise<StoredImage | null> {
  const image = new window.Image();
  image.src = uri;
  await image.decode();
  const scale = Math.min(1, MAX_WIDTH / image.naturalWidth);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  const context = canvas.getContext('2d');
  if (!context) return null;
  const encode = (format: 'image/jpeg' | 'image/webp'): StoredImage | null => {
    for (const quality of QUALITIES) {
      const base64 = canvas.toDataURL(format, quality).split(',')[1] ?? '';
      if (sniffType(base64) === format && base64Bytes(base64) <= IMAGE_MAX_BYTES) return { type: format, base64: stripImageMetadata(base64) };
    }
    return null;
  };
  if (allowWebp && webEncodesWebp()) {
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    let webp: StoredImage | null = null;
    try {
      webp = encode('image/webp');
    } catch {
      webp = null;
    }
    if (webp) return webp;
  }
  context.fillStyle = PHOTO_BACKGROUND;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return encode('image/jpeg');
}

async function jpegOverBackground(uri: string): Promise<StoredImage | null> {
  return compressCanvas(uri, false);
}

function chooseWebImage(): Promise<File | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/webp';
    const settle = (file: File | null) => {
      input.onchange = null;
      input.oncancel = null;
      resolve(file);
    };
    input.onchange = () => settle(input.files?.[0] ?? null);
    input.oncancel = () => settle(null);
    try {
      input.click();
    } catch (error) {
      input.onchange = null;
      input.oncancel = null;
      reject(error);
    }
  });
}

async function takeWebLibraryPhoto(): Promise<PhotoResult> {
  let uri: string | null = null;
  try {
    const file = await chooseWebImage();
    if (!file) return { cancelled: true };
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return { problem: 'Elige una foto JPEG, PNG o WebP.' };
    uri = URL.createObjectURL(file);
    const image = await compressCanvas(uri, true);
    return image ? { image } : { problem: 'La foto pesa demasiado aun comprimida. Prueba con otra o recórtala.' };
  } catch {
    return { problem: 'No se pudo preparar la foto. Prueba de nuevo o elige otra.' };
  } finally {
    if (uri) URL.revokeObjectURL(uri);
  }
}

export async function takePhoto(source: 'camera' | 'library', { crop = true }: { crop?: boolean } = {}): Promise<PhotoResult> {
  if (Platform.OS === 'web' && source === 'library' && !crop) return takeWebLibraryPhoto();
  const permission = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    return { problem: source === 'camera' ? 'Para tomar la foto, permite que MACA use la cámara en los ajustes del teléfono.' : 'Para elegir una foto, permite que MACA vea tus fotos en los ajustes del teléfono.' };
  }
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], ...(crop ? { allowsEditing: true, aspect: [4, 3] } : {}), quality: 1 };
  const picked = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (picked.canceled || !picked.assets[0]) return { cancelled: true };
  const asset = picked.assets[0];
  const tooHeavy = { problem: 'La foto pesa demasiado aun comprimida. Prueba con otra o recórtala.' };
  try {
    if (Platform.OS === 'web' && !webEncodesWebp()) return (await jpegOverBackground(asset.uri).then((image) => (image ? { image } : null))) ?? tooHeavy;
    const format = Platform.OS === 'ios' ? SaveFormat.JPEG : SaveFormat.WEBP;
    const context = ImageManipulator.manipulate(asset.uri);
    if ((asset.width ?? MAX_WIDTH + 1) > MAX_WIDTH) context.resize({ width: MAX_WIDTH });
    const rendered = await context.renderAsync();
    for (const compress of QUALITIES) {
      const saved = await rendered.saveAsync({ compress, format, base64: true });
      const type = saved.base64 ? sniffType(saved.base64) : null;
      // The label is set from the real bytes; a PNG here means the encoder fell back and would not compress.
      if (!saved.base64 || type === null || type === 'image/png') break;
      if (base64Bytes(saved.base64) <= IMAGE_MAX_BYTES) return { image: { type, base64: stripImageMetadata(saved.base64) } };
    }
    if (Platform.OS === 'web') return (await jpegOverBackground(asset.uri).then((image) => (image ? { image } : null))) ?? tooHeavy;
    return tooHeavy;
  } catch {
    return { problem: 'No se pudo preparar la foto. Prueba de nuevo o elige otra.' };
  }
}
