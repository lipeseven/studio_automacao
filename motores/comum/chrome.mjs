import { existsSync } from "node:fs";

/** Chrome instalado, usado pelos caminhos rápidos (precisa de codificação H.264 por hardware). */
export function chrome() {
  const c = [process.env.STUDIO_CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe"].find((p) => p && existsSync(p));
  if (!c) throw new Error("Chrome não encontrado (defina STUDIO_CHROME)");
  return c;
}
