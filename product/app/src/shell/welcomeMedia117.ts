import type { ImageSourcePropType } from 'react-native';

const photo = '__MACA_ENTRY_PHOTO_117__';
const flower = '__MACA_ENTRY_FLOWER_117__';

const enabled =
  photo.startsWith('data:image/webp;base64,') && flower.includes('<svg');

export const welcomePhoto117: ImageSourcePropType | undefined = enabled
  ? { uri: photo }
  : undefined;

export const welcomeFlower117: ImageSourcePropType | undefined = enabled
  ? { uri: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(flower) }
  : undefined;
