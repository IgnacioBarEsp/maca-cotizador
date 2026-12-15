// Entry component of the MACA app; the session, gates and screens live under src/.
// Lote 2: in development, or in a QA web export built with EXPO_PUBLIC_VITRINA=1, `/vitrina` or `?vitrina` opens the
// showcase of the base system. The condition is written inline so the build folds it: in production the branch and its
// `require` disappear before Metro collects dependencies, and the showcase is not bundled (checked on the web export).
import type { ComponentType } from 'react';
import Root from './src/shell/Root';
import { vitrinaRequested } from './src/ui/system/vitrinaGate';

let Showcase: ComponentType | null = null;
if (__DEV__ || process.env.EXPO_PUBLIC_VITRINA === '1') {
  Showcase = (require('./src/ui/system/Vitrina') as typeof import('./src/ui/system/Vitrina')).Vitrina;
}

export default function App() {
  if (Showcase && vitrinaRequested(typeof window !== 'undefined' && window.location ? window.location : null)) return <Showcase />;
  return <Root />;
}
