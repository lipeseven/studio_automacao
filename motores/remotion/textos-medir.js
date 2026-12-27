// Roda DENTRO do navegador (empacotado por textos.mjs): mede onde cai a tinta de cada texto da cena e quanto dela fica de fora do quadro
// ou de uma caixa que corta (overflow, clip-path inset, fundo recortado pelo texto). Usa a tinta das letras, não a caixa da linha: é ela
// que diz se o til de um "Ã" sumiu, e uma linha apertada que não corta nada não é acusada.
const OPACIDADE_MINIMA = 0.35; // abaixo disso é marca d'água ou texto entrando/saindo
const LETRA_MINIMA = 16; // px na tela: menor que isso é textura (página de jornal, legenda de mapa)
const PARTE_VISIVEL_MINIMA = 0.15; // quase todo escondido: está guardado para entrar (rolo de números, texto à espera)

// Corte que não se nota: a ponta de uma cauda ou de uma curva. O acento é pequeno, então a folga dele é menor.
const FOLGA = (letra) => Math.max(3, letra * 0.05);
const FOLGA_DO_ACENTO = (letra) => Math.max(2, letra * 0.03);

const semAcento = (t) => t.normalize("NFD").replace(/\p{M}/gu, "");
const LARGURAS = [[50, "ultra-condensed"], [62.5, "extra-condensed"], [75, "condensed"], [87.5, "semi-condensed"], [100, "normal"], [112.5, "semi-expanded"], [125, "expanded"], [150, "extra-expanded"], [200, "ultra-expanded"]];
const nomeDaLargura = (v) => { const n = parseFloat(v) || 100; return LARGURAS.reduce((m, x) => (Math.abs(x[0] - n) < Math.abs(m[0] - n) ? x : m))[1]; };

const vezes = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3]];
const aplicar = (m, x, y) => [m[0] * x + m[2] * y, m[1] * x + m[3] * y];
const inversa = (m) => { const d = m[0] * m[3] - m[1] * m[2]; return Math.abs(d) < 1e-6 ? null : [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d]; };
const IDENTIDADE = [1, 0, 0, 1];
const girado = (m) => Math.abs(m[1]) > 1e-4 || Math.abs(m[2]) > 1e-4;
const transparente = (cor) => { const m = /rgba?\(([^)]+)\)/.exec(cor); const a = m && m[1].split(/[,/]\s*|\s+/).filter(Boolean)[3]; return a === undefined || a === null ? 1 : parseFloat(a); };

const ctx = document.createElement("canvas").getContext("2d");
const ids = new WeakMap();
let proximo = 0;

export function medirTextos(palco) {
  const quadro = palco.getBoundingClientRect();
  const estilos = new Map();
  const estilo = (el) => { let e = estilos.get(el); if (!e) estilos.set(el, (e = getComputedStyle(el))); return e; };
  // Parte linear (escala, giro, inclinação) de tudo que transforma o elemento, e a opacidade somada, do palco até ele.
  const cadeias = new Map();
  const cadeia = (el) => {
    if (!el || el === palco) return { m: IDENTIDADE, op: 1 };
    let c = cadeias.get(el);
    if (c) return c;
    const pai = cadeia(el.parentElement);
    const e = estilo(el);
    let m = pai.m;
    if (e.rotate && e.rotate !== "none" && /^-?[\d.]+deg$/.test(e.rotate)) { const r = (parseFloat(e.rotate) * Math.PI) / 180; m = vezes(m, [Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r)]); }
    if (e.scale && e.scale !== "none") { const [x, y = x] = e.scale.split(" ").map(Number); m = vezes(m, [x, 0, 0, y]); }
    if (e.transform && e.transform !== "none") { const d = new DOMMatrixReadOnly(e.transform); m = vezes(m, [d.m11, d.m12, d.m21, d.m22]); }
    cadeias.set(el, (c = { m, op: pai.op * Number(e.opacity) }));
    return c;
  };
  const contem = (e) => e.transform !== "none" || e.perspective !== "none" || e.filter !== "none" || (e.rotate && e.rotate !== "none") || (e.scale && e.scale !== "none") || (e.translate && e.translate !== "none") || /transform|filter|perspective/.test(e.willChange) || /paint|layout|strict|content/.test(e.contain);

  // Caixas que cortam o que está dentro de `el`, já no sistema de coordenadas de cada uma.
  const caixas = new Map();
  const caixaDe = (el, tipo) => {
    const chave = `${tipo}`;
    const guardadas = caixas.get(el) ?? caixas.set(el, {}).get(el);
    if (chave in guardadas) return guardadas[chave];
    const e = estilo(el);
    const r = el.getBoundingClientRect();
    const { m } = cadeia(el);
    const l = el.offsetWidth ?? r.width;
    const a = el.offsetHeight ?? r.height;
    // Girada: as contas são feitas no sistema da caixa. Reta: basta o retângulo na tela.
    const inv = girado(m) && el.offsetWidth ? inversa(m) : null;
    const escala = inv ? [Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])] : [l ? r.width / l : 1, a ? r.height / a : 1];
    const lim = { e: -l / 2, d: l / 2, c: -a / 2, b: a / 2 };
    let mostra = `${Math.round(l)}x${Math.round(a)}`;
    if (tipo === "overflow") {
      const bordas = [e.borderLeftWidth, e.borderRightWidth, e.borderTopWidth, e.borderBottomWidth].map((x) => parseFloat(x) || 0);
      lim.e += bordas[0]; lim.d -= bordas[1]; lim.c += bordas[2]; lim.b -= bordas[3];
      if (e.overflowX === "visible") { lim.e = -Infinity; lim.d = Infinity; }
      if (e.overflowY === "visible") { lim.c = -Infinity; lim.b = Infinity; }
      mostra = `overflow: hidden, ${mostra}`;
    } else if (tipo === "inset") {
      const v = /^inset\(([^)]*?)(?:\s+round.*)?\)/.exec(e.clipPath)[1].trim().split(/\s+/);
      const [c, d = c, b = c, es = d] = v;
      const px = (x, total) => (x.endsWith("%") ? (parseFloat(x) / 100) * total : parseFloat(x) || 0);
      lim.c += px(c, a); lim.b -= px(b, a); lim.e += px(es, l); lim.d -= px(d, l);
      mostra = `clip-path: inset, ${mostra}`;
    } else mostra = `background-clip: text, ${mostra}`;
    const centro = [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
    return (guardadas[chave] = { lim, centro, inv, escala, nome: mostra });
  };
  const cortadores = new Map();
  const cortam = (el) => {
    let lista = cortadores.get(el);
    if (lista) return lista;
    lista = [];
    // Elemento absoluto escapa do overflow de quem não é o bloco que o contém; clip-path corta todos.
    let espera = null;
    for (let x = el; x && x !== palco; x = x.parentElement) {
      const e = estilo(x);
      const bloco = e.position !== "static" || contem(e);
      if (espera && (espera === "fixed" ? contem(e) : bloco)) espera = null;
      if (!espera && e.display !== "inline" && (e.overflowX !== "visible" || e.overflowY !== "visible") && !(x instanceof SVGElement && !(x instanceof SVGSVGElement))) lista.push(caixaDe(x, "overflow"));
      if (/^inset\(/.test(e.clipPath)) lista.push(caixaDe(x, "inset"));
      if (/text/.test(e.webkitBackgroundClip || e.backgroundClip) && Math.min(transparente(e.webkitTextFillColor), transparente(e.color)) < 0.2) lista.push(caixaDe(x, "fundo"));
      if (e.position === "absolute" || e.position === "fixed") espera = e.position;
    }
    cortadores.set(el, lista);
    return lista;
  };

  const saida = [];
  const andar = document.createTreeWalker(palco, NodeFilter.SHOW_TEXT);
  const faixa = document.createRange();
  for (let no = andar.nextNode(); no; no = andar.nextNode()) {
    if (!no.data.trim()) continue;
    const el = no.parentElement;
    if (!el || /^(STYLE|SCRIPT|TITLE|DESC)$/i.test(el.tagName)) continue;
    const e = estilo(el);
    if (e.visibility !== "visible" || e.display === "none") continue;
    const recortado = cortam(el).some((c) => c.nome.startsWith("background-clip"));
    const traco = parseFloat(e.webkitTextStrokeWidth) > 0;
    const tinta = el instanceof SVGElement ? 1 : recortado || traco ? 1 : transparente(e.webkitTextFillColor || e.color);
    const { m, op } = cadeia(el);
    if (op * tinta < OPACIDADE_MINIMA || /^vertical|^sideways/.test(e.writingMode)) continue;

    ctx.font = `${e.fontStyle} ${e.fontWeight} ${e.fontSize} ${e.fontFamily}`;
    ctx.fontStretch = nomeDaLargura(e.fontStretch);
    ctx.letterSpacing = e.letterSpacing === "normal" ? "0px" : e.letterSpacing;
    const caso = (t) => (e.textTransform === "uppercase" ? t.toUpperCase() : e.textTransform === "lowercase" ? t.toLowerCase() : t);
    const medir = (t) => ctx.measureText(caso(t));

    // Palavra por palavra só quando o texto quebra em mais de uma linha.
    faixa.selectNodeContents(no);
    const inteiras = [...faixa.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
    if (!inteiras.length) continue;
    const partes = [];
    if (inteiras.length === 1) partes.push({ t: no.data.trim().replace(/\s+/g, " "), r: inteiras[0] });
    else for (const p of no.data.matchAll(/\S+/g)) {
      faixa.setStart(no, p.index); faixa.setEnd(no, p.index + p[0].length);
      const rs = [...faixa.getClientRects()].filter((r) => r.width > 0.5);
      if (rs.length === 1) partes.push({ t: p[0], r: rs[0] }); // palavra partida no meio: fica de fora
    }
    if (!partes.length) continue;

    // m2 leva do sistema do texto para a tela. Reto: identidade, e o retângulo da tela já é a caixa. Girado: a caixa sai da medida da letra.
    let m2 = IDENTIDADE;
    if (girado(m)) {
      const f = medir(partes[0].t);
      const alt = f.fontBoundingBoxAscent + f.fontBoundingBoxDescent;
      const pl = Math.abs(m[0]) * f.width + Math.abs(m[2]) * alt;
      const pa = Math.abs(m[1]) * f.width + Math.abs(m[3]) * alt;
      const [kx, ky] = [partes[0].r.width / pl, partes[0].r.height / pa];
      if (!(Math.abs(kx / ky - 1) < 0.1)) continue; // perspectiva ou letra que não dá para medir: melhor calar que acusar à toa
      m2 = m.map((v) => (v * (kx + ky)) / 2);
    }
    const inv = m2 === IDENTIDADE ? IDENTIDADE : inversa(m2);
    if (!inv) continue;
    const linhas = [];
    for (const p of partes) {
      const f = medir(p.t);
      const [cx, cy] = aplicar(inv, (p.r.left + p.r.right) / 2, (p.r.top + p.r.bottom) / 2);
      const alt = m2 === IDENTIDADE ? p.r.height : f.fontBoundingBoxAscent + f.fontBoundingBoxDescent;
      const larg = m2 === IDENTIDADE ? p.r.width : f.width;
      const l = linhas.find((x) => Math.abs(x.cy - cy) < alt * 0.3);
      if (l) { l.t += ` ${p.t}`; l.x0 = Math.min(l.x0, cx - larg / 2); l.x1 = Math.max(l.x1, cx + larg / 2); }
      else linhas.push({ t: p.t, cy, alt, x0: cx - larg / 2, x1: cx + larg / 2 });
    }
    let id = ids.get(no);
    if (!id) ids.set(no, (id = ++proximo));
    let grupo = no.data.trim();
    if (grupo.length <= 2) for (let x = el, i = 0; x && x !== palco && i < 4; x = x.parentElement, i++) { const t = x.textContent.trim(); if (t.length > 60) break; grupo = t; }

    for (const [n, l] of linhas.entries()) {
      const f = medir(l.t);
      const k = l.alt / (f.fontBoundingBoxAscent + f.fontBoundingBoxDescent);
      const base = l.cy - l.alt / 2 + f.fontBoundingBoxAscent * k;
      const cx = { x0: l.x0 - f.actualBoundingBoxLeft * k, x1: l.x1 + (f.actualBoundingBoxRight - f.width) * k, y0: base - f.actualBoundingBoxAscent * k, y1: base + f.actualBoundingBoxDescent * k };
      const escala = m2 === IDENTIDADE ? 1 : Math.hypot(m2[2], m2[3]);
      const letra = parseFloat(e.fontSize) * k * escala;
      if (letra < LETRA_MINIMA || !(cx.x1 > cx.x0) || !(cx.y1 > cx.y0)) continue;
      const topoSemAcento = base - medir(semAcento(l.t)).actualBoundingBoxAscent * k;
      const cantos = (y0) => [[cx.x0, y0], [cx.x1, y0], [cx.x0, cx.y1], [cx.x1, cx.y1]].map(([x, y]) => aplicar(m2, x, y));
      const pontos = cantos(cx.y0);
      const medirCorte = (c, ps) => {
        const q = ps.map(([x, y]) => (c.inv ? aplicar(c.inv, x - c.centro[0], y - c.centro[1]) : [(x - c.centro[0]) / c.escala[0], (y - c.centro[1]) / c.escala[1]]));
        const xs = q.map((p) => p[0]); const ys = q.map((p) => p[1]);
        const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
        const dentro = (Math.max(0, Math.min(x1, c.lim.d) - Math.max(x0, c.lim.e)) / (x1 - x0)) * (Math.max(0, Math.min(y1, c.lim.b) - Math.max(y0, c.lim.c)) / (y1 - y0));
        return { dentro, esquerda: (c.lim.e - x0) * c.escala[0], direita: (x1 - c.lim.d) * c.escala[0], cima: (c.lim.c - y0) * c.escala[1], baixo: (y1 - c.lim.b) * c.escala[1] };
      };
      const doQuadro = { nome: "quadro", inv: null, escala: [1, 1], centro: [(quadro.left + quadro.right) / 2, (quadro.top + quadro.bottom) / 2], lim: { e: -quadro.width / 2, d: quadro.width / 2, c: -quadro.height / 2, b: quadro.height / 2 } };
      let pior = null;
      let escondido = false;
      for (const c of [doQuadro, ...cortam(el)]) {
        const r = medirCorte(c, pontos);
        if (r.dentro < PARTE_VISIVEL_MINIMA) { escondido = true; break; }
        for (const lado of ["cima", "baixo", "esquerda", "direita"]) {
          const px = r[lado];
          if (px <= FOLGA_DO_ACENTO(letra) || (pior && pior.px >= px)) continue;
          const soAcento = lado === "cima" && medirCorte(c, cantos(topoSemAcento)).cima <= FOLGA_DO_ACENTO(letra);
          if (soAcento || px > FOLGA(letra)) pior = { px: Math.round(px * 10) / 10, lado, por: c.nome, soAcento };
        }
      }
      if (escondido) continue;
      const xs = pontos.map((p) => p[0] - quadro.left); const ys = pontos.map((p) => p[1] - quadro.top);
      saida.push({ id: `${id}.${n}`, texto: l.t, grupo, letra: Math.round(letra), caixa: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((v) => Math.round(v * 10) / 10), corte: pior });
    }
  }
  return saida;
}
