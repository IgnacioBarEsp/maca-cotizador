export const LONG_LIST_PREVIEW = 3;
export const LONG_LIST_THRESHOLD = 4;

export function previewRows<T>(rows: readonly T[], expanded: boolean) {
  const collapsed = !expanded && rows.length > LONG_LIST_THRESHOLD;
  return { rows: collapsed ? rows.slice(0, LONG_LIST_PREVIEW) : rows, collapsed };
}

export function beyondPreview<T extends { id: string }>(rows: readonly T[], id: string | null): boolean {
  return rows.length > LONG_LIST_THRESHOLD && rows.findIndex((row) => row.id === id) >= LONG_LIST_PREVIEW;
}
