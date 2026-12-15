// Padrão único dos blocos. Blocos normalizados têm parâmetros idênticos e são
// emendados sem recodificar, então corrigir um bloco não refaz os outros.
import { execFileSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

export const FPS = 60;

const ffmpeg = (args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args], { stdio: ["ignore", "ignore", "inherit"] });

/** Converte a saída de qualquer motor para H.264 NVENC, bt709, faixa de TV, sem B-frames. */
// Passe "quadros": o HyperFrames com --start/--end pode entregar um quadro a mais.
export function normalizar(entrada, saida, quadros) {
  ffmpeg([
    "-i", entrada, "-an",
    ...(quadros ? ["-frames:v", String(quadros)] : []),
    "-vf", `scale=in_color_matrix=bt709:out_color_matrix=bt709:out_range=tv,format=yuv420p,fps=${FPS}`,
    "-c:v", "h264_nvenc", "-preset", "p5", "-rc", "vbr", "-cq", "18", "-b:v", "0",
    "-profile:v", "high", "-bf", "0", "-g", String(FPS * 2),
    "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv",
    "-video_track_timescale", "90000", saida,
  ]);
}

/** Emenda blocos já normalizados, sem recodificar. */
export function juntar(blocos, saida) {
  const lista = `${saida}.txt`;
  writeFileSync(lista, blocos.map((b) => `file '${resolve(b).replaceAll("\\", "/").replaceAll("'", "'\\''")}'`).join("\n"));
  try {
    ffmpeg(["-f", "concat", "-safe", "0", "-i", lista, "-c", "copy", "-movflags", "+faststart", saida]);
  } finally {
    rmSync(lista, { force: true });
  }
}
