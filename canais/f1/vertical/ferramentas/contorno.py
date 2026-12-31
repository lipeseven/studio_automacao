"""Bordas do asfalto de uma pista já preparada, para o traçado desenhado (src/comum/tracado_ef1.ts).
Uso: python contorno.py <pasta com circuito.json e circuito.bin>   -> contorno.json na mesma pasta
A borda sai da linha branca pintada (malha "linha") ou do fim do asfalto; onde a pista encosta em box ou área de escape asfaltada, vale a
largura dos trechos vizinhos. Conferir na vista aberta: em Monza o erro típico foi de 0,2 m, com até 3 m em poucos pontos."""
import json, sys
from pathlib import Path
import numpy as np
P = Path(sys.argv[1]); m = json.loads((P / "circuito.json").read_text(encoding="utf-8")); buf = (P / "circuito.bin").read_bytes()
le = lambda r, t: np.frombuffer(buf, t, r[1], r[0])
V = m["volta"]; N = round(V / 4); R, PASSO = 30, 0.25; W = int(2 * R / PASSO); MEIO = W // 2

def cobre(nome):
    """Onde a malha cobre a pista: [passo da volta][lado], com o lado em metros a partir da linha ideal."""
    C = np.zeros((N, W), bool)
    if nome not in m["malhas"]: return C
    g = m["malhas"][nome]; sd = le(g["sd"], "<f4").reshape(-1, 2)
    for t in sd[le(g["ind"], "<u4").reshape(-1, 3)]:
        s, d = t[:, 0], t[:, 1]
        if s.max() - s.min() > V / 2: s = np.where(s < V / 2, s + V, s)
        if d.min() > R or d.max() < -R: continue
        for i in range(int(np.ceil(s.min() / V * N)), int(np.floor(s.max() / V * N)) + 1):
            x = i * V / N; y = [d[u] + (d[v] - d[u]) * (x - s[u]) / (s[v] - s[u]) for u, v in ((0, 1), (1, 2), (2, 0)) if (s[u] - x) * (s[v] - x) <= 0 and s[u] != s[v]]
            if len(y) >= 2: C[i % N, max(0, int(np.floor((min(y) + R) / PASSO))):min(W, int(np.ceil((max(y) + R) / PASSO)))] = True
    return C

pista, linha = cobre("pista"), cobre("linha"); E = np.zeros((N, 2))
for i in range(N):
    a = z = MEIO
    while a > 0 and pista[i, a - 1] and not linha[i, a - 1]: a -= 1
    while a > 0 and linha[i, a - 1]: a -= 1
    while z < W - 1 and pista[i, z] and not linha[i, z]: z += 1
    while z < W - 1 and linha[i, z]: z += 1
    E[i] = a * PASSO - R, z * PASSO - R
larg = E[:, 1] - E[:, 0]; tipica = np.median(larg); bom = (np.abs(larg - tipica) < 0.2 * tipica) & pista[:, MEIO]
if bom.sum() < 0.3 * N: sys.exit(f"só {bom.mean():.0%} da volta com borda clara: confira as malhas 'pista' e 'linha'")
x = np.arange(N); k = x[bom]; I = np.stack([np.interp(x, np.r_[k - N, k, k + N], np.tile(E[k, j], 3)) for j in (0, 1)], 1)
for i in x[~bom]:
    e, r = np.abs(E[i] - I[i]); w = I[i, 1] - I[i, 0]
    E[i] = I[i] if min(e, r) >= 1.5 else (E[i, 0], E[i, 0] + w) if e <= r else (E[i, 1] - w, E[i, 1])
q = np.r_[E[-2:], E, E[:2]]; E = np.stack([np.convolve(q[:, j], np.array([1, 2, 3, 2, 1]) / 9, "valid") for j in (0, 1)], 1)
(P / "contorno.json").write_text(json.dumps({"passo": V / N, "bordas": E.round(2).tolist()}, separators=(",", ":")), encoding="utf-8")
print(f"{N} pontos, largura típica {tipica:.1f} m, {bom.mean():.0%} da volta com borda clara -> {P / 'contorno.json'}")
