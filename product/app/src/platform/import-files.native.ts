import { requireNativeModule } from 'expo';
import type { PickedSheetFile } from './import-files';

interface FileSystem {
  pickFileAsync(options: { mimeTypes: string[]; multipleFiles: false }): Promise<{
    size: number | null;
    text(): Promise<string>;
  }>;
}

export async function pickNativeSheet(): Promise<PickedSheetFile | null> {
  // Expo SDK 57 bundles this native module through its pinned expo-file-system dependency.
  const files = requireNativeModule<FileSystem>('FileSystem');
  try {
    const file = await files.pickFileAsync({
      mimeTypes: ['text/csv', 'text/comma-separated-values', 'text/tab-separated-values', 'text/plain'],
      multipleFiles: false,
    });
    return { name: 'Lista de Excel', size: file.size, text: () => file.text() };
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && /CANCEL(?:LED|ED)/i.test(String(error.code))) return null;
    throw error;
  }
}
