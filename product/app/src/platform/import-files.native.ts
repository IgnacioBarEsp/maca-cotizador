import type { PickedSheetFile } from './import-files';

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
  try {
    const { File } = await import('expo-file-system');
    // The positional overload preserves picker errors, which the options overload treats as cancellation.
    const file = await File.pickFileAsync(undefined, '*/*');
    if (Array.isArray(file)) throw new Error('Expected a single picked file');
    return { name: nativeSheetFileName(file), size: file.size, type: file.type, text: () => file.text(), bytes: () => file.bytes() };
  } catch (error) {
    // expo-file-system 57.0.7 cancels with PickerCancelledException (Android, ERR_PICKER_CANCELLED) or
    // FilePickingCancelledException (iOS, ERR_FILE_PICKING_CANCELLED); both codes match below.
    if (typeof error === 'object' && error !== null && 'code' in error && /CANCEL(?:LED|ED)/i.test(String(error.code))) return null;
    throw error;
  }
}
