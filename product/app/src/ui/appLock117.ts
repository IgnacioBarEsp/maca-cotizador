// App lock context shared by sheet.tsx and web modal dialogs (#250, #648, #660). No native imports here.
import { createContext, useContext } from 'react';

export const AppLocked117 = createContext(false);

/** True while Root's app lock or the local PIN lock covers the workshop. */
export function useAppLocked117(): boolean {
  return useContext(AppLocked117);
}
