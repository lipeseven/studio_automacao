// Telemetria da volta (OpenF1) por metro da pista: velocidade, marcha, acelerador, freio e rpm, no mesmo alinhamento da linha ideal.
// Os números saem de `telemetria` em circuito.json (ferramentas/preparar_monza.py). Tudo é função só do metro: serve ao render em blocos.
// Uso: const tel = await carregarTelemetria(); const e = tel.em(s); carro.userData.cockpit?.(e);
//      esterço pela curva da linha: estercoDaLinha((s) => d.naLinha(s).curv, s, e.v)  (o valor que `rolar` recebe)
import { staticFile } from "remotion";

type Arquivo = { passo: number; volta: number; velocidade: number[]; acelerador: number[]; freio: number[]; rpm: number[]; /** [metro, de, para] */ trocas: [number, number, number][]; marcha0: number };
export type Instante = {
  /** m/s */ v: number; kmh: number; marcha: number; /** 0 a 1 */ acelerador: number; /** 0 a 1 (a OpenF1 só diz ligado ou desligado: o meio é o movimento do pé) */ freio: number; rpm: number;
  /** 0 a 1: quanto das luzes de giro acende */ giro: number;
  /** borboleta puxada: 1 = direita (sobe marcha), -1 = esquerda (reduz), 0 = solta */ borboleta: number;
  /** segundos desde a última troca */ desdeTroca: number;
};
export type Telemetria = { em: (s: number) => Instante; volta: number; trocas: Arquivo["trocas"]; /** metro da volta `t` segundos depois de `s0`, na velocidade medida */ corre: (s0: number, t: number) => number };

const GIRO = [10300, 11900]; // rpm em que a primeira e a última luz acendem
const macio = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
/** O dedo puxa 70 ms antes de a marcha entrar, segura um instante e solta. */
const puxada = (t: number) => macio((t + 0.07) / 0.06) * (1 - macio((t - 0.05) / 0.09));

export function telemetria(a: Arquivo): Telemetria {
  const L = a.volta, volta = (s: number) => ((s % L) + L) % L, n = a.velocidade.length;
  const le = (c: number[], s: number) => { const u = volta(s) / a.passo, i = Math.min(n - 1, Math.floor(u)), j = (i + 1) % n, k = Math.min(1, (u - i) / (j ? 1 : L / a.passo - i)); return c[i] + (c[j] - c[i]) * k; };
  const em = (s0: number): Instante => {
    const s = volta(s0), v = le(a.velocidade, s); let marcha = a.marcha0, borboleta = 0, desde = 99;
    for (const [m, , para] of a.trocas) if (m <= s) marcha = para;
    for (const [m, de, para] of a.trocas) {
      let ds = s - m; if (ds > L / 2) ds -= L; else if (ds < -L / 2) ds += L;
      const t = ds / v, p = puxada(t); if (t >= 0) desde = Math.min(desde, t);
      if (p > Math.abs(borboleta)) borboleta = para > de ? p : -p;
    }
    const rpm = le(a.rpm, s);
    return { v, kmh: v * 3.6, marcha, acelerador: le(a.acelerador, s), freio: le(a.freio, s), rpm, giro: Math.max(0, Math.min(1, (rpm - GIRO[0]) / (GIRO[1] - GIRO[0]))), borboleta, desdeTroca: desde };
  };
  // tempo acumulado por metro: o caminho de volta (tempo -> metro) sai por busca, sem somar quadro a quadro
  const T = new Float64Array(n + 1); for (let i = 0; i < n; i++) T[i + 1] = T[i] + (i === n - 1 ? L - i * a.passo : a.passo) * 2 / (a.velocidade[i] + a.velocidade[(i + 1) % n]);
  const quando = (s: number) => { const u = s / a.passo, i = Math.min(n - 1, Math.floor(u)), larg = i === n - 1 ? L / a.passo - i : 1; return T[i] + ((T[i + 1] - T[i]) * (u - i)) / larg; };
  const corre = (s0: number, t: number) => {
    const voltas = Math.floor(s0 / L), alvo = quando(volta(s0)) + t, m = Math.floor(alvo / T[n]), r = alvo - m * T[n]; let x = 0, y = n;
    while (y - x > 1) { const q = (x + y) >> 1; if (T[q] <= r) x = q; else y = q; }
    return (voltas + m) * L + x * a.passo + ((r - T[x]) / (T[x + 1] - T[x])) * (x === n - 1 ? L - x * a.passo : a.passo);
  };
  return { em, volta: L, trocas: a.trocas, corre };
}
let vindo: Promise<Telemetria> | null = null;
export function carregarTelemetria(arquivo = "circuito.json"): Promise<Telemetria> {
  return (vindo ??= fetch(staticFile(arquivo)).then((r) => r.json()).then((m: { telemetria?: Arquivo }) => { if (!m.telemetria) throw new Error("telemetria_ef1: " + arquivo + " não tem telemetria (rode preparar_monza.py)"); return telemetria(m.telemetria); }));
}

/** Esterço da roda (rad, + = esquerda) pela curva da linha ideal, com a mesma força que o carro já usa em `assentar`. A mão chega 0,12 s
 *  antes da curva e o movimento é alisado por uns 0,35 s: numa curva lenta passa de 80 graus de volante, na curva grande fica perto de 12. */
export function estercoDaLinha(curva: (s: number) => number, s: number, v: number): number {
  const meia = Math.max(7, v * 0.17), c = s + v * 0.12; let cv = 0, peso = 0;
  for (let i = -6; i <= 6; i++) { const w = 1 + Math.cos((i / 7) * Math.PI); cv += curva(c + (i / 6) * meia) * w; peso += w; }
  cv /= peso; return -Math.sign(cv) * 0.3 * (1 - Math.exp((-Math.abs(cv) * 3.4) / 0.09));
}
