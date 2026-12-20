// Entry component of the MACA app; the session, gates and screens live under src/.
// Lote 2: in development, or in a QA web export built with EXPO_PUBLIC_VITRINA=1, `/vitrina` or `?vitrina` opens the
// showcase of the base system. The condition is written inline so the build folds it: in production the branch and its
// `require` disappear before Metro collects dependencies, and the showcase is not bundled (checked on the web export).
import type { ComponentType } from 'react';
import { useEffect, useState } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { CryptoDigestAlgorithm, digestStringAsync } from 'expo-crypto';
import { Platform } from 'react-native';
import Root from './src/shell/Root';
import { matchesWorkshopInstall, needsWorkshopCheck } from './src/platform/workshop-install';
import { vitrinaRequested } from './src/ui/system/vitrinaGate';
import { isPublicTrackPath117 } from './src/ui/publicTrackGate';
import { PublicTrack117 } from './src/ui/PublicTrack117';

let Showcase: ComponentType | null = null;
if (__DEV__ || process.env.EXPO_PUBLIC_VITRINA === '1') {
  Showcase = (require('./src/ui/system/Vitrina') as typeof import('./src/ui/system/Vitrina')).Vitrina;
}

function LegacyApp() {
  if (Showcase && vitrinaRequested(typeof window !== 'undefined' && window.location ? window.location : null)) return <Showcase />;
  return <Root />;
}

function WorkshopGate({ nativeId }: { nativeId: string | null | undefined }) {
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let active = true;

    void (async () => {
      try {
        const matched = await matchesWorkshopInstall(
          nativeId,
          process.env.EXPO_PUBLIC_WORKSHOP_ID,
          process.env.EXPO_PUBLIC_API_URL,
          process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
          (value) => digestStringAsync(CryptoDigestAlgorithm.SHA256, value),
        );
        if (active) setAllowed(matched);
      } catch {
        // A failed check keeps the app unmounted.
      }
    })();

    return () => {
      active = false;
    };
  }, [nativeId]);

  return allowed ? <LegacyApp /> : null;
}

export default function App() {
  // Seguimiento público (#560): sin sesión ni taller; solo folio y código del enlace.
  if (Platform.OS === 'web' && isPublicTrackPath117(typeof window !== 'undefined' && window.location ? window.location : null)) {
    return <PublicTrack117 />;
  }
  if (Platform.OS !== 'web') {
    const Application = requireOptionalNativeModule<{ applicationId?: string }>('ExpoApplication');
    const nativeId = Application?.applicationId;
    if (needsWorkshopCheck(nativeId, process.env.EXPO_PUBLIC_WORKSHOP_ID)) {
      return <WorkshopGate nativeId={nativeId} />;
    }
  }

  return <LegacyApp />;
}
