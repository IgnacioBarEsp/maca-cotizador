// Mi página (#565, M5): «Vista previa», «Girar el ramo» y «Probar 3D» abren la página pública del taller, no la app.
// La dirección viene del build en EXPO_PUBLIC_LANDING_URL (pública, no es secreto); sin ella, o si no es https, se usa la
// de Pages del taller. Documentada en landing/README.md («Mi página: variables»).

export const LANDING_URL_DEFAULT_117 = 'https://maca-floreria.pages.dev/';

export function landingUrl117(value: string | undefined = process.env.EXPO_PUBLIC_LANDING_URL): string {
  if (typeof value === 'string' && value.trim().length > 0) {
    try {
      const url = new URL(value.trim());
      if (url.protocol === 'https:' && url.username === '' && url.password === '') return url.href;
    } catch {
      // A malformed value falls back to the default below.
    }
  }
  return LANDING_URL_DEFAULT_117;
}
