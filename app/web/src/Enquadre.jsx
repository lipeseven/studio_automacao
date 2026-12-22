import { useRef, useState } from 'react'
import { arquivoDoItem } from './api.js'
import { Gatilho } from './Gatilho.jsx'
import { ASPECTO_PADRAO, MAX_PONTOS, arredonda, camposDoRetangulo, enquadreAutomatico, gravarPontos, janelaDaArte, lerPontos, limita, patchDoPonto, retanguloDe, valoresDeEnquadre } from './enquadre.js'

// Enquadramento da arte: a arte inteira com retângulos do tamanho do que aparece no vídeo. Arrastar move, o canto redimensiona (zoom).
// Dois jeitos: Início → Fim (a câmera vai de um ao outro durante a cena) ou por PONTOS (a câmera se move até cada ponto na palavra do roteiro a que ele está preso e fica parada até o próximo).
// Grava só números no linha.json (pelo "Salvar" da janela): nada disso passa pelo Claude.
const LIMITE_DO_IMA = 0.018 // fração da arte
const COR_DO_PONTO = [32, 145, 300, 55, 0, 200, 270, 100]

export function EnquadreDaArte({ canal, item, props, cena, palavras = [], aspecto = ASPECTO_PADRAO, aoMudar, ocupado }) {
  const [ativo, setAtivo] = useState('ini') // 'ini' | 'fim' | índice do ponto
  const [dims, setDims] = useState(null)
  const [ima, setIma] = useState({ x: false, y: false }) // o centro do retângulo está "preso" no centro da arte (régua)
  const palco = useRef(null)
  const arrasto = useRef(null)
  const Ai = dims ? dims.w / dims.h : aspecto
  const v = valoresDeEnquadre(props)
  const pontos = lerPontos(props)
  const porPontos = pontos.length > 0
  const duracao = Math.max(0.5, cena.fim - cena.inicio)
  const { sx } = janelaDaArte(Ai, aspecto)
  const sel = porPontos && ativo === 'fim' ? 'ini' : !porPontos && typeof ativo === 'number' ? 'ini' : ativo
  const pontoAtivo = typeof sel === 'number' && sel < pontos.length ? sel : null

  // retângulos que aparecem: o inicial e (fim OU os pontos)
  const retangulos = [{ chave: 'ini', rotulo: 'Início', cor: 190, r: retanguloDe(v.ini, Ai, aspecto) }]
  if (porPontos) pontos.forEach((p, k) => retangulos.push({ chave: k, rotulo: String(k + 1), cor: COR_DO_PONTO[k % COR_DO_PONTO.length], r: retanguloDe(p, Ai, aspecto), ponto: true }))
  else retangulos.push({ chave: 'fim', rotulo: 'Fim', cor: 32, r: retanguloDe(v.fim, Ai, aspecto), tracejado: true })

  const escreve = (qual, campos) => {
    if (typeof qual === 'number') aoMudar(gravarPontos(pontos.map((p, k) => (k === qual ? { ...p, ...campos } : p))))
    else aoMudar(patchDoPonto(qual, campos))
  }
  const retDe = (qual) => retangulos.find((x) => x.chave === qual)?.r

  const comeca = (qual, modo) => (e) => {
    if (ocupado) return
    e.preventDefault()
    e.stopPropagation()
    setAtivo(qual)
    const caixa = palco.current.getBoundingClientRect()
    arrasto.current = { qual, modo, x0: e.clientX, y0: e.clientY, ret: { ...retDe(qual) }, larg: caixa.width, alt: caixa.height }
    palco.current.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    const a = arrasto.current
    if (!a) return
    const dx = (e.clientX - a.x0) / a.larg
    const dy = (e.clientY - a.y0) / a.alt
    let { x, y, w } = a.ret
    if (a.modo === 'mover') {
      const h = a.ret.h
      x = limita(x + dx, 0, 1 - w)
      y = limita(y + dy, 0, 1 - h)
      // régua: perto do centro da arte, o centro do retângulo gruda nela (segurar Alt solta)
      const prende = !e.altKey
      const cx = prende && Math.abs(x + w / 2 - 0.5) < LIMITE_DO_IMA && w < 0.999
      const cy = prende && Math.abs(y + h / 2 - 0.5) < LIMITE_DO_IMA && h < 0.999
      if (cx) x = limita(0.5 - w / 2, 0, 1 - w)
      if (cy) y = limita(0.5 - h / 2, 0, 1 - h)
      setIma((m) => (m.x === cx && m.y === cy ? m : { x: cx, y: cy }))
    } else {
      // o canto de baixo à direita puxa o tamanho; a proporção da moldura é mantida
      const h0 = a.ret.h
      w = limita(w + Math.max(dx, (dy * w) / h0), sx / 6, sx)
      const h = (w * h0) / a.ret.w
      x = limita(x, 0, 1 - w)
      y = limita(y, 0, 1 - h)
    }
    escreve(a.qual, camposDoRetangulo({ x, y, w }, Ai, aspecto))
  }
  const termina = () => { arrasto.current = null; setIma({ x: false, y: false }) }

  const automatico = () => {
    const p = dims ? enquadreAutomatico(dims.w, dims.h, aspecto) : null
    aoMudar({ ...(p ?? { zoomDe: 1, zoomAte: 1.05, focoX: 0.5, focoY: 0.4, focoXAte: 0.5, focoYAte: 0.4 }), temposEnquadre: '', pontosEnquadre: '' })
    setAtivo('ini')
  }
  const igualar = () => aoMudar(patchDoPonto('fim', v.ini))

  // próximo instante livre: depois do último ponto, na palavra mais próxima (se houver alinhamento)
  const adicionar = () => {
    if (pontos.length >= MAX_PONTOS) return
    const ultimo = pontos.length ? pontos[pontos.length - 1].t : 0
    let t = Math.min(duracao - 0.3, ultimo + Math.max(1, duracao / (pontos.length + 3)))
    if (t <= ultimo) t = Math.min(duracao - 0.05, ultimo + 0.3)
    const dentro = palavras.filter((w) => w.i >= cena.inicio - 0.01 && w.i < cena.fim - 0.05)
    if (dentro.length) t = dentro.reduce((m, w) => (Math.abs(w.i - cena.inicio - t) < Math.abs(m - t) ? w.i - cena.inicio : m), dentro[0].i - cena.inicio)
    const base = pontos.length ? pontos[pontos.length - 1] : v.fim
    const novos = [...pontos, { t: Math.max(0, arred(t)), z: base.z, fx: base.fx, fy: base.fy }]
    aoMudar(gravarPontos(novos))
    setAtivo(novos.length - 1)
  }
  const tira = (k) => {
    aoMudar(gravarPontos(pontos.filter((_, j) => j !== k)))
    setAtivo('ini')
  }
  const mudaTempo = (k, t) => aoMudar(gravarPontos(pontos.map((p, j) => (j === k ? { ...p, t: Math.max(0, t) } : p))))

  return (
    <div className="en-caixa">
      <div className="en-topo">
        <b>Enquadramento da arte</b>
        <small>{porPontos ? 'Cada ponto é um enquadramento: a câmera se move até ele na palavra escolhida e fica parada até o próximo.' : 'Arraste o retângulo para escolher o que aparece; puxe o canto para dar zoom. O vídeo vai do Início ao Fim da cena.'} As linhas tracejadas marcam o centro da arte: o centro do retângulo gruda nelas (Alt solta).</small>
      </div>
      <div className="en-palco" ref={palco} style={{ aspectRatio: String(Ai), width: `min(100%, ${Math.round(Math.min(460, 520 * Ai))}px)` }} onPointerMove={move} onPointerUp={termina} onPointerCancel={termina}>
        <img src={arquivoDoItem(canal, item)} alt="Arte da cena" draggable={false} onLoad={(e) => setDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })} />
        <span className={`en-regua v${ima.x ? ' preso' : ''}`} aria-hidden="true" />
        <span className={`en-regua h${ima.y ? ' preso' : ''}`} aria-hidden="true" />
        {[...retangulos].sort((a, b) => Number(a.chave === sel) - Number(b.chave === sel)).map(({ chave, rotulo, cor, r, tracejado }) => (
          <div key={String(chave)} className={`en-ret${sel === chave ? ' ativo' : ''}${tracejado ? ' tracejado' : ''}`} style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%`, width: `${r.w * 100}%`, height: `${r.h * 100}%`, color: `hsl(${cor} 95% 60%)`, borderColor: `hsl(${cor} 95% 60%)` }} onPointerDown={comeca(chave, 'mover')}>
            <i>{rotulo}</i>
            <span className="en-alca" title="Puxe para dar zoom" onPointerDown={comeca(chave, 'tamanho')} />
          </div>
        ))}
      </div>

      <div className="en-linha" aria-label="Instantes da câmera na cena">
        <span className="en-eixo" />
        <button type="button" className={`en-marca${sel === 'ini' ? ' ativa' : ''}`} style={{ left: '0%', color: 'hsl(190 95% 60%)' }} onClick={() => setAtivo('ini')} title="Início da cena">I</button>
        {pontos.map((p, k) => (
          <button key={k} type="button" className={`en-marca${sel === k ? ' ativa' : ''}`} style={{ left: `${limita(p.t / duracao, 0, 1) * 100}%`, color: `hsl(${COR_DO_PONTO[k % COR_DO_PONTO.length]} 95% 60%)` }} onClick={() => setAtivo(k)} title={`Ponto ${k + 1}`}>{k + 1}</button>
        ))}
      </div>

      {porPontos && (
        <ul className="en-pontos">
          <li className={sel === 'ini' ? 'ativa' : ''} onClick={() => setAtivo('ini')}><b style={{ color: 'hsl(190 95% 60%)' }}>Início</b><small>a câmera começa aqui, no começo da cena</small></li>
          {pontos.map((p, k) => (
            <li key={k} className={sel === k ? 'ativa' : ''} onClick={() => setAtivo(k)}>
              <b style={{ color: `hsl(${COR_DO_PONTO[k % COR_DO_PONTO.length]} 95% 60%)` }}>Ponto {k + 1}</b>
              {palavras.length ? (
                <Gatilho palavras={palavras} t={cena.inicio + p.t} de={cena.inicio} ate={cena.fim} ocupado={ocupado} aoMudar={(s) => mudaTempo(k, s - cena.inicio)} />
              ) : (
                <label className="en-seg">em <input type="number" step="0.1" min="0" value={p.t} onChange={(e) => mudaTempo(k, Number(e.target.value) || 0)} /> s</label>
              )}
              <button type="button" disabled={ocupado} title="Tirar este ponto" onClick={(e) => { e.stopPropagation(); tira(k) }}>×</button>
            </li>
          ))}
        </ul>
      )}

      <div className="en-acoes">
        {!porPontos && (
          <span className="en-troca" role="group" aria-label="Qual retângulo mexer">
            <button type="button" className={sel === 'ini' ? 'ativa' : ''} onClick={() => setAtivo('ini')}>Início</button>
            <button type="button" className={sel === 'fim' ? 'ativa' : ''} onClick={() => setAtivo('fim')}>Fim</button>
          </span>
        )}
        <button type="button" disabled={ocupado || pontos.length >= MAX_PONTOS} title="Acrescenta um ponto: a câmera vai até ele na palavra escolhida e fica parada até o próximo." onClick={adicionar}>+ Ponto de câmera</button>
        <button type="button" disabled={ocupado} title="O sistema escolhe: arte vertical ou larga é percorrida do começo ao fim; arte normal recebe um zoom leve. Os pontos são tirados." onClick={automatico}>Enquadrar automaticamente</button>
        {!porPontos && <button type="button" disabled={ocupado} title="O fim da cena fica enquadrado igual ao começo: só o zoom muda." onClick={igualar}>Fim igual ao início</button>}
        <small>{dims ? `${dims.w}×${dims.h} px${porPontos ? ` · ${pontos.length} ponto${pontos.length > 1 ? 's' : ''}` : ` · zoom ${arredonda(v.ini.z)}→${arredonda(v.fim.z)}`}` : 'carregando a arte…'}</small>
      </div>
      {pontoAtivo !== null && <small className="en-dica">Ponto {pontoAtivo + 1} selecionado: arraste o retângulo dele na arte.</small>}
    </div>
  )
}

function arred(v) { return Math.round(v * 100) / 100 }
