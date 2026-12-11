// The offline copy of the web app must carry every font the export ships (#233). Workbox skips any folder named
// node_modules, which is where Expo exports fonts that come from a package, so a font there was lost offline.
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const FONT = /\.(?:woff2?|ttf|otf)$/i;

/** Every font file in the export, as a path relative to `dir` with forward slashes. */
export function exportedFonts(dir) {
  const found = [];
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (FONT.test(entry.name)) found.push(relative(dir, path).split(sep).join('/'));
    }
  };
  walk(dir);
  return found.sort();
}

/** The exported fonts that are not in the precache manifest. */
export function fontsMissingFromPrecache(fonts, manifestUrls) {
  const cached = new Set(manifestUrls.map((url) => url.replace(/^\//, '')));
  return fonts.filter((font) => !cached.has(font));
}
