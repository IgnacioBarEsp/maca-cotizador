export interface PickedSheetFile {
  name: string;
  size: number | null;
  type?: string;
  text(): Promise<string>;
  bytes(): Promise<Uint8Array>;
}

export async function pickNativeSheet(): Promise<PickedSheetFile | null> {
  return null;
}
