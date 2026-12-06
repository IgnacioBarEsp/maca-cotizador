// node variar_kit.mjs <carpeta con tomas fuente> [salida]
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, rmdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const existing = fileURLToPath(new URL("../assets/sonidos/", import.meta.url));
const [sourceDirectory, outputDirectory = existing] = process.argv.slice(2);
if (!sourceDirectory) throw new Error("Indica la carpeta con las tomas fuente (ver LICENCIAS.md).");
const scratch = mkdtempSync(join(tmpdir(), "maca-foley-"));
const foley = resolve(sourceDirectory);

function ffmpeg(...args) {
  const result = spawnSync("ffmpeg", ["-hide_banner", "-nostdin", ...args], { encoding: "utf8" });
  if (result.error || result.status !== 0) throw result.error || new Error(result.stderr);
  return result.stderr;
}

function measure(audio, filters = []) {
  const report = ffmpeg("-i", audio, "-af", [...filters, "volumedetect"].join(","), "-f", "null", "-");
  const rms = report.match(/mean_volume: (-?[\d.]+) dB/);
  const peak = report.match(/max_volume: (-?[\d.]+) dB/);
  if (!rms || !peak) throw new Error(`No se pudo medir ${audio}.`);
  return { rms: Number(rms[1]), peak: Number(peak[1]) };
}

// Duración PCM antes del pequeño relleno del contenedor AAC.
const takes = [
  ["kit/roce-sx6", "a4", "kit/roce-sx4.m4a", 0.027, 0.40, ["highpass=f=95", "bass=f=340:g=3.5", "lowpass=f=8400"]],
  ["kit/roce-sx7", "a4", "kit/roce-sx5.m4a", 0.414, 0.40, ["highpass=f=85", "bass=f=390:g=11", "lowpass=f=8200"]],
  ["kit/roce-sx8", "a4", "kit/roce-sx5.m4a", 0.716, 0.40, ["highpass=f=85", "bass=f=390:g=10", "lowpass=f=8400"]],
  ["transicion-4", "transicion-4", "transicion-1.wav", 0, 0.48, []],
  ["transicion-5", "transicion-5", "transicion-2.wav", 0, 0.48, []],
  ["kit/firma-kalimba-2", null, "kit/firma-kalimba.m4a", 0, 0.379, ["asetrate=49100", "aresample=48000"]],
  ["kit/firma-cajita-2", null, "kit/firma-cajita.m4a", 0, 1.414, ["asetrate=46700", "aresample=48000"]],
  ["kit/viaje-tarjeta", "tarjeta", "kit/roce-sx2.m4a", 0, 0.40, ["highpass=f=150", "lowpass=f=4200"]],
  ["kit/viaje-papel-1", "papel-viaje", "kit/roce-sx2.m4a", 0.095, 0.40, ["highpass=f=150", "lowpass=f=4200"]],
  ["kit/viaje-papel-2", "papel-viaje", "kit/roce-sx2.m4a", 2.28, 0.40, ["highpass=f=150", "lowpass=f=4200"]],
  ["kit/viaje-cierre", "tela", "kit/liston-sx2.m4a", 0.05, 0.90, ["highpass=f=85", "lowpass=f=4300"]],
  ["kit/entrega-mapa", "madera", "kit/pin-sx1.m4a", 0.034, 0.0971, ["highpass=f=160", "lowpass=f=3300"]],
  ["kit/entrega-turnos", "madera", "kit/roce-sx2.m4a", 0.53, 0.40, ["highpass=f=190", "lowpass=f=3550"]],
  ["kit/entrega-pago", "moneda", "kit/roce-sx2.m4a", 0.145, 0.40, ["highpass=f=240", "lowpass=f=2250"]],
  ["kit/politicas-folio", "folios", "kit/roce-sx2.m4a", 0.593, 0.40, ["highpass=f=140", "lowpass=f=5000"]],
  ["kit/politicas-folio-2", "folios", "kit/roce-sx2.m4a", 1.825, 0.40, ["highpass=f=140", "lowpass=f=5000"]],
];

const trimmed = join(scratch, "trimmed.wav");
try {
  mkdirSync(join(outputDirectory, "kit"), { recursive: true });
  for (const [name, source, ref, start, duration, tone] of takes) {
    const reference = join(existing, ref);
    const input = source ? join(foley, `${source}.wav`) : reference;
    const out = join(outputDirectory, `${name}.m4a`);
    const fade = Math.min(0.026, duration * 0.18);
    const filters = [
      ...tone, "apad", `atrim=end=${duration}`,
      "afade=t=in:d=0.004", `afade=t=out:st=${duration - fade}:d=${fade}`,
    ];
    ffmpeg("-y", "-ss", String(start), "-i", input, "-vn", "-af", filters.join(","),
      "-ac", "1", "-ar", "48000", "-c:a", "pcm_f32le", trimmed);
    const target = measure(reference);
    const level = measure(trimmed);
    let gain = target.rms - level.rms;
    // Suaviza los picos del foley con más cresta. El nivel se comprueba después de codificar.
    const limit = Math.min(-7, target.peak + 2);
    let finalLevel;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      ffmpeg("-y", "-i", trimmed, "-af",
        `volume=${gain}dB,alimiter=limit=${10 ** (limit / 20)}:attack=1:release=15:level=false:latency=true`,
        "-map_metadata", "-1", "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", out);
      finalLevel = measure(out);
      if (Math.abs(finalLevel.rms - target.rms) <= 0.65) break;
      gain += target.rms - finalLevel.rms;
    }
    if (Math.abs(finalLevel.rms - target.rms) > 1 || finalLevel.peak > target.peak + 2.5) {
      throw new Error(`${name}: nivel fuera de rango (${JSON.stringify({ target, finalLevel })}).`);
    }
    console.log(`${name}.m4a: ${finalLevel.rms} dB RMS, pico ${finalLevel.peak} dBFS, ${statSync(out).size} B`);
  }
} finally {
  rmSync(trimmed, { force: true });
  rmdirSync(scratch);
}
