import { requireNativeModule } from 'expo';
import { XLSB_MIME, XLSX_MIME } from '../catalog/xlsx';
import type { PickedSheetFile } from './import-files';

interface PickedNativeFile {
  name?: string | null;
  uri?: string | null;
  size: number | null;
  type?: string;
  text(): Promise<string>;
  bytes(): Promise<Uint8Array>;
}

interface FileSystem {
  pickFileAsync(options: { mimeTypes: string[]; multipleFiles: false }): Promise<PickedNativeFile>;
}

export function nativeSheetFileName(file: { name?: string | null; uri?: string | null }): string {
  const direct = typeof file.name === 'string' ? file.name.trim() : '';
  if (direct) return direct;
  const rawUri = typeof file.uri === 'string' ? file.uri.trim() : '';
  if (rawUri) {
    const withoutQuery = rawUri.replace(/[?#].*$/, '');
    const pathOnly = withoutQuery.replace(/^[a-z][a-z0-9+.-]*:\/\/[^/]*/i, '');
    const rawSegment = pathOnly.split(/[/\\]/).filter(Boolean).pop() ?? '';
    let decoded = rawSegment;
    try {
      decoded = decodeURIComponent(rawSegment);
    } catch {
      decoded = rawSegment;
    }
    const candidate = decoded.split(/[:/\\]/).filter(Boolean).pop()?.trim() ?? '';
    if (candidate && /\.[a-z0-9]{1,6}$/i.test(candidate)) return candidate;
  }
  return 'Lista de Excel';
}

export async function pickNativeSheet(): Promise<PickedSheetFile | null> {
  // Expo SDK 57 bundles this native module through its pinned expo-file-system dependency.
  const files = requireNativeModule<FileSystem>('FileSystem');
  try {
    const file = await files.pickFileAsync({
      mimeTypes: ['text/csv', 'text/comma-separated-values', 'text/tab-separated-values', 'text/plain', XLSX_MIME, XLSB_MIME],
      multipleFiles: false,
    });
    return { name: nativeSheetFileName(file), size: file.size, type: file.type, text: () => file.text(), bytes: () => file.bytes() };
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && /CANCEL(?:LED|ED)/i.test(String(error.code))) return null;
    throw error;
  }
}
