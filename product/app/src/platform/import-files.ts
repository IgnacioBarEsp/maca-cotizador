export interface PickedSheetFile {
  name: string;
  size: number | null;
  text(): Promise<string>;
}

export async function pickNativeSheet(): Promise<PickedSheetFile | null> {
  return null;
}
