import { Linking } from 'react-native';

/** Abre la dirección en la app de mapas del teléfono, o en el navegador si no hay. Solo sale al tocar «Abrir mapa». */
export function openMap(address: string): Promise<unknown> {
  const place = address.trim();
  return place ? Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(place)) : Promise.resolve();
}
