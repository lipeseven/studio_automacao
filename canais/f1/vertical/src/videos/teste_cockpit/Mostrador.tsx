// Mostrador de conferência: marcha, acelerador e freio lidos da telemetria no mesmo metro em que o carro está.
import type { Instante } from "../../../src/comum/telemetria_ef1";
import { FONTE } from "../../../src/comum/kit";

const Barra: React.FC<{ nome: string; v: number; cor: string }> = ({ nome, v, cor }) => (
  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
    <div style={{ width: 150, fontSize: 25, fontWeight: 600, color: "#dfe5f2" }}>{nome}</div>
    <div style={{ width: 230, height: 22, borderRadius: 11, background: "rgba(255,255,255,0.14)", overflow: "hidden" }}><div style={{ width: `${v * 100}%`, height: "100%", background: cor }} /></div>
  </div>
);
export const Mostrador: React.FC<{ e: Instante; s: number }> = ({ e, s }) => (
  <div style={{ position: "absolute", left: 0, right: 0, bottom: 230, display: "flex", justifyContent: "center", fontFamily: FONTE }}>
    <div style={{ display: "flex", alignItems: "center", gap: 28, padding: "18px 32px", borderRadius: 26, background: "rgba(10,13,22,0.80)" }}>
      <div style={{ width: 92, textAlign: "center" }}><div style={{ fontSize: 104, lineHeight: "96px", fontWeight: 800, color: "#fff" }}>{e.marcha}</div><div style={{ fontSize: 21, color: "#9aa6c0" }}>marcha</div></div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <Barra nome="Acelerador" v={e.acelerador} cor="#27d765" /><Barra nome="Freio" v={e.freio} cor="#ff2f36" />
        <div style={{ fontSize: 23, color: "#9aa6c0", fontVariantNumeric: "tabular-nums" }}>{Math.round(e.kmh)} km/h · {Math.round(e.rpm / 50) * 50} rpm · metro {Math.round(s)}</div>
      </div>
    </div>
  </div>
);
