// Posição e km/h na tela (o km/h vem da telemetria: tel.em(metro).kmh, de telemetria_ef1.ts). Fica embaixo, à esquerda: longe da legenda (que vai no alto, a partir de y = 300) e fora dos botões e do título do
// aplicativo. Na ultrapassagem o número vira como placa e um selo diz quantas posições ganhou.
//   <PlacarEF1 t={t} posicoes={[[0, 2], [12.4, 1]]} kmh={312} />     // t e posicoes na mesma régua de segundos
import { FONTE, entra } from "../kit";

export type PropsPlacar = { t: number; /** [instante, posição], em ordem */ posicoes: [number, number][]; kmh: number; x?: number; y?: number; escala?: number; /** instante em que o placar entra (padrão: já está) */ inicio?: number; max?: number };
export const PlacarEF1: React.FC<PropsPlacar> = ({ t, posicoes, kmh, x = 60, y = 1370, escala = 1, inicio = -9, max = 360 }) => {
  let n = 0; while (n + 1 < posicoes.length && t >= posicoes[n + 1][0]) n++;
  const [t0, agora] = posicoes[n], antes = n ? posicoes[n - 1][1] : agora, a = t - t0, ganhou = antes - agora, vira = n ? entra(t, t0, 0.42) : 1, e = entra(t, inicio, 0.35), selo = n && ganhou ? entra(t, t0 + 0.12, 0.3) * (1 - entra(t, t0 + 2.4, 0.3)) : 0;
  if (e <= 0) return null;
  const pulo = n ? 1 + 0.16 * Math.exp(-a * 5) * Math.sin(Math.min(Math.PI, a * 9)) : 1, cor = ganhou > 0 ? "#22c55e" : "#f59e0b", brilha = n ? Math.max(0, 1 - a / 0.9) : 0;
  const num = (v: number, desl: number) => <div style={{ position: "absolute", inset: 0, transform: `translateY(${desl * 100}%)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 138, fontWeight: 900, letterSpacing: -5, lineHeight: 1 }}>{v}<span style={{ fontSize: 74, marginLeft: 5, marginTop: -44, letterSpacing: 0 }}>º</span></div>;
  const v = Math.round(kmh), barra = Math.max(0, Math.min(1, kmh / max));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translateX(${(1 - e) * -60}px) scale(${escala})`, transformOrigin: "0 0", opacity: e, display: "flex", alignItems: "stretch", fontFamily: FONTE, color: "#fff", zIndex: 40 }}>
      <div style={{ position: "relative", width: 200, height: 172, overflow: "hidden", borderRadius: "26px 0 0 26px", background: "linear-gradient(#ee2a20, #c30f0a)", transform: `scale(${pulo})`, zIndex: 2, boxShadow: `0 10px 30px rgba(0,0,0,.45), 0 0 ${60 * brilha}px ${20 * brilha}px rgba(255,255,255,${0.55 * brilha})` }}>
        {vira < 1 ? <>{num(antes, vira * (ganhou > 0 ? 1 : -1))}{num(agora, (vira - 1) * (ganhou > 0 ? 1 : -1))}</> : num(agora, 0)}
      </div>
      <div style={{ position: "relative", width: 380, height: 172, borderRadius: "0 26px 26px 0", background: "rgba(14,16,23,.90)", boxShadow: "0 10px 30px rgba(0,0,0,.45)", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 24, right: 26, top: 14, display: "flex", alignItems: "baseline", justifyContent: "flex-end" }}><span style={{ fontSize: 114, fontWeight: 800, letterSpacing: -3, lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{v}</span><span style={{ fontSize: 46, fontWeight: 700, marginLeft: 12, color: "#cfd4de" }}>km/h</span></div>
        <div style={{ position: "absolute", left: 26, right: 26, bottom: 20, height: 12, borderRadius: 6, background: "rgba(255,255,255,.16)" }}><div style={{ width: `${barra * 100}%`, height: "100%", borderRadius: 6, background: "#ee2a20" }} /></div>
      </div>
      {selo > 0 && <div style={{ position: "absolute", left: 0, top: -84, transform: `translateY(${(1 - selo) * 30}px)`, opacity: selo, background: cor, color: "#07130b", fontSize: 44, fontWeight: 900, padding: "4px 22px 8px", borderRadius: 18, whiteSpace: "nowrap", boxShadow: "0 8px 22px rgba(0,0,0,.4)" }}>{ganhou > 0 ? "▲" : "▼"} {Math.abs(ganhou)} {Math.abs(ganhou) > 1 ? "posições" : "posição"}</div>}
    </div>
  );
};
