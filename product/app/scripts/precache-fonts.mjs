// The offline copy of the web app must carry every font the export ships (#233). Workbox skips any folder named
// node_modules, which is where Expo exports fonts that come from a package, so a font there was lost offline.
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const FONT = /\.(?:woff2?|ttf|otf)$/i;

/** Every file in the export, as a path relative to `dir` with forward slashes. */
export function exportedFiles(dir) {
  const found = [];
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) walk(path);
      else found.push(relative(dir, path).split(sep).join('/'));
    }
  };
  walk(dir);
  return found.sort();
}

/** Every font file in the export, as a path relative to `dir` with forward slashes. */
export function exportedFonts(dir) {
  return exportedFiles(dir).filter((path) => FONT.test(path));
}

/** The exported fonts that are not in the precache manifest. */
export function fontsMissingFromPrecache(fonts, manifestUrls) {
  const cached = new Set(manifestUrls.map((url) => url.replace(/^\//, '')));
  return fonts.filter((font) => !cached.has(font));
}

// Cloudflare's static assets answer a path with a character such as "@" by redirecting (307) to its encoded form
// (/@expo-google-fonts/ goes to /%40expo-google-fonts/), so the QA test sees 307, not 200 (#231). Checked locally
// with wrangler dev: "@" and "+" give 307. The rule is stricter on purpose: every shipped path keeps to ASCII
// letters, digits and . _ ~ / -.
const PLAIN_PATH = /^[A-Za-z0-9._~/-]+$/;

/** The paths that Cloudflare would answer with a redirect instead of the file. */
export function pathsServedWithRedirect(paths) {
  return paths.map((path) => path.replace(/^\//, '')).filter((path) => !PLAIN_PATH.test(path));
}
