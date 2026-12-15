// Offline fixture used by test-reference-photos.mjs (#92, P-26 A2). The photos are drawn here on a canvas: fictitious
// shapes, never real photos. «?pedido» shows the read-only order; «?falla» makes the first pick fail.
import { LibreCaslonText_400Regular } from '@expo-google-fonts/libre-caslon-text';
import { LibreFranklin_400Regular } from '@expo-google-fonts/libre-franklin/400Regular';
import { LibreFranklin_500Medium } from '@expo-google-fonts/libre-franklin/500Medium';
import { LibreFranklin_600SemiBold } from '@expo-google-fonts/libre-franklin/600SemiBold';
import { useFonts } from 'expo-font';
import { useState, type ComponentType } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { createReferencePhoto, type ReferencePhoto } from '../../../shared/src/domain/reference-photos';
import type { SessionApi } from '../../src/shell/useSession';
import { Body, Title } from '../../src/ui/kit';
import { ReferencePhotos, type PickResult } from '../../src/ui/ReferencePhotos';
import { color, space } from '../../src/ui/theme';

const PALETTE = [['#E9B9C3', '#B5485F'], ['#F3D27A', '#C27C1E'], ['#C9D8E6', '#4A6D8C'], ['#D8E4CC', '#7A8B6F']] as const;

/** A fictitious bouquet-like drawing: petals in circles over a soft background. */
function drawPhoto(seed: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 360;
  const context = canvas.getContext('2d')!;
  const [soft, deep] = PALETTE[seed % PALETTE.length]!;
  context.fillStyle = soft;
  context.fillRect(0, 0, 480, 360);
  for (let petal = 0; petal < 9; petal += 1) {
    context.beginPath();
    context.fillStyle = petal % 2 ? deep : '#FFFDF9';
    context.arc(120 + ((petal * 97 + seed * 41) % 240), 90 + ((petal * 61 + seed * 23) % 180), 38 + (petal % 3) * 10, 0, Math.PI * 2);
    context.fill();
  }
  return canvas.toDataURL('image/png');
}

const uris = new Map<string, string>();
const keyOf = (seed: number) => seed.toString(16).repeat(32).slice(0, 32);
function uriOf(key: string) {
  if (!uris.has(key)) uris.set(key, drawPhoto(parseInt(key.slice(0, 1), 16)));
  return uris.get(key)!;
}

export function ReferencePhotosFixture(_props: { Gate: ComponentType<{ api: SessionApi }> }) {
  const [fonts] = useFonts({ LibreCaslonText_400Regular, LibreFranklin_400Regular, LibreFranklin_500Medium, LibreFranklin_600SemiBold });
  const search = typeof location === 'undefined' ? '' : location.search;
  const order = search.includes('pedido');
  const [photos, setPhotos] = useState<ReferencePhoto[]>(order
    ? [createReferencePhoto(keyOf(1), 'así, pero en rojo'), createReferencePhoto(keyOf(2)), createReferencePhoto(keyOf(3), 'el listón ancho')]
    : []);
  const [picks, setPicks] = useState(0);
  if (!fonts) return null;
  async function onPick(): Promise<PickResult> {
    await new Promise((ready) => setTimeout(ready, 250));
    const next = picks + 1;
    setPicks(next);
    if (search.includes('falla') && next === 1) return { problem: 'No se pudo guardar la foto.' };
    (globalThis as typeof globalThis & { pickedFixture?: number }).pickedFixture = next;
    return { key: keyOf(next) };
  }
  (globalThis as typeof globalThis & { photosFixture?: ReferencePhoto[] }).photosFixture = photos;
  return (
    <SafeAreaProvider>
      <ScrollView style={{ flex: 1, backgroundColor: color.cream }} contentContainerStyle={{ padding: space.lg, gap: space.lg }}>
        <Title>{order ? 'Pedido P-0007' : 'Ajustar la cotización'}</Title>
        <Body muted>{order ? 'Ramo ficticio · Entrega el sábado' : 'Ramo ficticio · Para: clienta ficticia'}</Body>
        <View>
          {order
            ? <ReferencePhotos photos={photos} mode="pedido" quoteLabel="C-0012" uriOf={uriOf} />
            : <ReferencePhotos photos={photos} mode="cotizacion" uriOf={uriOf} onChange={setPhotos} onPick={onPick} />}
        </View>
      </ScrollView>
    </SafeAreaProvider>
  );
}
