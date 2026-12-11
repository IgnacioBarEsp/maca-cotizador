// #264: what an open sheet of Catálogo answers when the florist touches another tab.

/** Leave now, stay quietly while it writes, or ask before losing what was typed. */
export type TabLeave = 'salir' | 'quedarse' | 'preguntar';

export function tabLeave(busy: boolean, unsaved: boolean): TabLeave {
  if (busy) return 'quedarse';
  return unsaved ? 'preguntar' : 'salir';
}
