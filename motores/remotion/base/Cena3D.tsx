import React, { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { staticFile, useCurrentFrame, useDelayRender, useVideoConfig } from 'remotion'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Inicios, type AjusteDeCamera } from './inicios'

// Modelos .glb em estúdio, desenhados na placa quadro a quadro, com o fundo vazado: o que a peça puser atrás (cor, palavra gigante, foto)
// aparece atrás do modelo, e o que puser depois aparece na frente. Sem nada de assunto.
// Cada quadro é a média de várias passadas com a luz e o ponto de vista levemente deslocados: é isso que dá sombra de luz grande, sombra
// de contato e borda lisa. A sombra no chão é somada à parte, com muito mais passadas, e só refeita quando algo se move. Os deslocamentos são fixos (nunca sorteados), então não há chiado entre quadros.
//
// Medidas: o modelo entra apoiado no chão (y = 0), centrado, com o comprimento no eixo Z e a frente em +Z. `tamanho` é o comprimento dele em
// unidades de cena (padrão 5,6); com `tamanho: 0` fica a escala do arquivo (pistas e lugares, em metros).

export type Modelo3D = {
  arquivo: string // dentro de public/ (modelos/<nome>.glb)
  tamanho?: number
  x?: number; y?: number; z?: number // posição no chão, em unidades de cena
  giro?: number // graus em torno do eixo vertical
  virar?: boolean // arquivo que veio com a frente para trás
  mostrar?: string[] // só as partes cujo nome (do nó ou do material) contém um destes textos
  esconder?: string[] // tudo menos estas
  fantasma?: number // 0 a 1: quanto do que ficou de fora de `mostrar` ainda se vê (0 some; pode mudar a cada quadro, para isolar aos poucos)
}
export type Camera3D = {
  azimute: number // graus: 0 vê a frente, 90 o lado, 180 a traseira
  elevacao: number // graus acima do chão; 90 é de cima
  aproximacao?: number // 1 enquadra o conjunto inteiro; 2 é duas vezes mais perto
  lente?: number // distância focal em mm (35 abre, 85 achata)
  alvo?: [number, number, number] // para onde olha, em frações do conjunto: [lado -0,5..0,5, altura 0..1, comprimento -0,5..0,5]
  desvio?: [number, number] // empurra o modelo no quadro, em frações da tela: [direita, baixo]
}
export type Luz3D = 'claro' | 'escuro' | 'dia'

const carregados = new Map<string, Promise<THREE.Group>>()
const carregar = (url: string) => {
  let p = carregados.get(url)
  if (!p) {
    p = new GLTFLoader().loadAsync(url).then((g) => g.scene)
    p.catch(() => carregados.delete(url))
    carregados.set(url, p)
  }
  return p
}

const nomesDe = (o: THREE.Object3D) => {
  const nomes: string[] = []
  for (let p: THREE.Object3D | null = o; p; p = p.parent) nomes.push(p.name.toUpperCase())
  const m = (o as THREE.Mesh).material
  for (const x of Array.isArray(m) ? m : m ? [m] : []) nomes.push(x.name.toUpperCase())
  return nomes
}
const casa = (nomes: string[], lista?: string[]) => !!lista?.some((t) => t && nomes.some((n) => n.includes(t.toUpperCase())))
const EFEITOS = ['BLUR', 'DAMAGE', 'DIRT'] // peças de efeito que os modelos de jogo trazem ligadas
const COMPRIMENTO = 5.6

function montar(origem: THREE.Group, m: Modelo3D) {
  const copia = origem.clone(true)
  const fora: THREE.Object3D[] = []
  const sobra: THREE.Mesh[] = []
  copia.traverse((o) => {
    const malha = o as THREE.Mesh
    if (!malha.isMesh) return
    const nomes = nomesDe(o)
    if (casa(nomes, EFEITOS) || casa(nomes, m.esconder)) fora.push(o)
    else if (m.mostrar?.length && !casa(nomes, m.mostrar)) sobra.push(malha)
    malha.castShadow = true
    malha.receiveShadow = true
  })
  // A medida é a do modelo inteiro: isolar uma parte não muda o tamanho nem o lugar dela.
  copia.updateMatrixWorld(true)
  const caixa = new THREE.Box3()
  const excluidos = new Set(fora.filter((o) => casa(nomesDe(o), EFEITOS)))
  copia.traverse((o) => { if ((o as THREE.Mesh).isMesh && !excluidos.has(o)) caixa.expandByObject(o) })
  const medida = caixa.getSize(new THREE.Vector3())
  const meio = caixa.getCenter(new THREE.Vector3())
  for (const o of fora) o.visible = false
  copia.position.sub(new THREE.Vector3(meio.x, caixa.min.y, meio.z))
  const eixo = new THREE.Group()
  eixo.add(copia)
  const natural = m.tamanho === 0
  if (!natural) eixo.scale.setScalar((m.tamanho ?? COMPRIMENTO) / Math.max(medida.x, medida.z))
  if (!natural && medida.x > medida.z) eixo.rotation.y = -Math.PI / 2
  if (m.virar) eixo.rotation.y += Math.PI
  const fim = new THREE.Group()
  fim.add(eixo)
  fim.name = m.arquivo
  fim.userData.sobra = sobra
  return fim
}
const posicionar = (g: THREE.Object3D, m: Modelo3D) => {
  g.position.set(m.x ?? 0, m.y ?? 0, m.z ?? 0)
  g.rotation.y = THREE.MathUtils.degToRad(m.giro ?? 0)
}

// Estúdio que o modelo reflete: caixa neutra com painéis de luz no teto e nos lados.
function estudio(luz: Luz3D) {
  const cena = new THREE.Scene()
  const cor = { claro: 0.62, escuro: 0.07, dia: 0.55 }[luz]
  const sala = new THREE.Mesh(new THREE.BoxGeometry(30, 14, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor, cor, cor * 1.03), side: THREE.BackSide }))
  sala.position.y = 6
  cena.add(sala)
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor * 0.7, cor * 0.7, cor * 0.7) }))
  chao.rotation.x = -Math.PI / 2
  chao.position.y = -0.98
  cena.add(chao)
  const painel = (forca: number, l: number, a: number, x: number, y: number, z: number) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(l, a), new THREE.MeshBasicMaterial({ color: new THREE.Color(forca, forca, forca), side: THREE.DoubleSide }))
    p.position.set(x, y, z)
    p.lookAt(0, 0, 0)
    cena.add(p)
  }
  const f = luz === 'escuro' ? 0.8 : 1
  painel(7 * f, 3.2, 13, 0, 9, 0)
  painel(4 * f, 1.2, 14, 7, 6.5, 0)
  painel(4 * f, 1.2, 14, -7, 6.5, 0)
  painel(luz === 'escuro' ? 5 : 2.5, 5, 2, 0, 5, -13)
  return cena
}

// Sequência de Halton: pontos bem espalhados e sempre os mesmos.
const halton = (i: number, b: number) => { let f = 1; let r = 0; for (let n = i + 1; n > 0; n = Math.floor(n / b)) { f /= b; r += f * (n % b) } return r }

const JUNTAR = {
  vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
  somar: 'varying vec2 u; uniform sampler2D t; uniform float peso; void main(){ gl_FragColor = texture2D(t, u) * peso; }',
  // Curva neutra (mantém a cor da pintura) sobre a cor sem o fundo, e o alfa de volta no fim.
  revelar: `varying vec2 u; uniform sampler2D t; uniform float exposicao;
    vec3 neutro(vec3 c){ float x=min(c.r,min(c.g,c.b)); float o=x<.08? x-6.25*x*x : .04; c-=o; float p=max(c.r,max(c.g,c.b)); if(p<.76) return c;
      float d=.24; float n=1.-d*d/(p+d-.76); c*=n/p; float g=1.-1./(.15*(p-n)+1.); return mix(c,vec3(n),g); }
    void main(){ vec4 v=texture2D(t,u); float a=clamp(v.a,0.,1.); vec3 c=a>0.? max(v.rgb/a,0.)*exposicao : vec3(0.); c=clamp(neutro(c),0.,1.);
      c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); gl_FragColor=vec4(c*a,a); }`,
}

const LADO_DA_SOMBRA = 1024
const PASSADAS_DA_SOMBRA = 320

type Palco = ReturnType<typeof armar>
function armar(tela: HTMLCanvasElement, largura: number, altura: number, luz: Luz3D, sombra: number, semChao: boolean) {
  const r = new THREE.WebGLRenderer({ canvas: tela, alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: true, powerPreference: 'high-performance' })
  r.setPixelRatio(1)
  r.setSize(largura, altura, false)
  r.setClearColor(0, 0)
  r.toneMapping = THREE.NoToneMapping
  r.outputColorSpace = THREE.LinearSRGBColorSpace // a curva e o sRGB entram só no fim, depois da média
  r.shadowMap.enabled = true
  r.shadowMap.type = THREE.PCFShadowMap
  const cena = new THREE.Scene()
  const pmrem = new THREE.PMREMGenerator(r)
  cena.environment = pmrem.fromScene(estudio(luz), 0.01).texture
  cena.environmentIntensity = { claro: 0.95, escuro: 1.5, dia: 0.7 }[luz]
  const foco = new THREE.DirectionalLight(0xffffff, 1)
  foco.castShadow = true
  foco.shadow.mapSize.set(2048, 2048)
  foco.shadow.bias = -0.0004
  foco.shadow.normalBias = 0.012
  cena.add(foco, foco.target)
  // `molde` recebe a sombra enquanto ela é somada (visto de baixo, para o modelo não tapar); `chao` mostra o resultado, sumindo nas bordas.
  const molde = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShadowMaterial({ opacity: 1, side: THREE.DoubleSide }))
  molde.rotation.x = -Math.PI / 2
  molde.receiveShadow = true
  molde.visible = false
  const manchaPassada = new THREE.WebGLRenderTarget(LADO_DA_SOMBRA, LADO_DA_SOMBRA, { type: THREE.HalfFloatType })
  const mancha = new THREE.WebGLRenderTarget(LADO_DA_SOMBRA, LADO_DA_SOMBRA, { type: THREE.HalfFloatType, depthBuffer: false })
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: mancha.texture }, forca: { value: sombra } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float forca; void main(){ gl_FragColor = vec4(0., 0., 0., texture2D(t, u).a * forca * (1. - smoothstep(.55, 1., length(u - .5) * 2.))); }',
  }))
  chao.rotation.x = -Math.PI / 2
  chao.renderOrder = -1
  chao.visible = !semChao
  cena.add(molde, chao)
  const alvo = (samples: number) => new THREE.WebGLRenderTarget(largura, altura, { type: THREE.HalfFloatType, samples })
  const passada = alvo(4)
  const soma = new THREE.WebGLRenderTarget(largura, altura, { type: THREE.FloatType, depthBuffer: false })
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2))
  quad.frustumCulled = false
  const cq = new THREE.Scene()
  cq.add(quad)
  const base = { vertexShader: JUNTAR.vertexShader, depthTest: false, depthWrite: false, transparent: true }
  const somar = new THREE.ShaderMaterial({ ...base, fragmentShader: JUNTAR.somar, uniforms: { t: { value: passada.texture }, peso: { value: 1 } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor })
  const revelar = new THREE.ShaderMaterial({ ...base, fragmentShader: JUNTAR.revelar, uniforms: { t: { value: soma.texture }, exposicao: { value: 1 } }, blending: THREE.NoBlending })
  const camera = new THREE.PerspectiveCamera(30, largura / altura, 0.05, 5000)
  return { r, cena, foco, camera, passada, soma, quad, cq, somar, revelar, chao, molde, mancha, manchaPassada, daSombra: '', semChao, pmrem, luz, raio: 4 }
}

const INTENSIDADE = { claro: { chave: 1.5, ceu: 1.9 }, escuro: { chave: 1.7, ceu: 1.2 }, dia: { chave: 3.4, ceu: 1.3 } }

const temParcial = (fantasmas: number[]) => fantasmas.find((f) => f > 0.001 && f < 0.999)
const pesoDaPassada = (parcial: number | undefined, comSobra: boolean) => (parcial == null ? 1 : 2 * (comSobra ? parcial : 1 - parcial))
const mostrarSobra = (grupos: THREE.Object3D[], fantasmas: number[], comSobra: boolean) =>
  grupos.forEach((g, n) => { for (const o of g.userData.sobra as THREE.Mesh[]) o.visible = fantasmas[n] >= 0.999 || (fantasmas[n] > 0.001 && comSobra) })
const apontar = (foco: THREE.DirectionalLight, centro: THREE.Vector3, dir: THREE.Vector3, raio: number) => {
  Object.assign(foco.shadow.camera, { left: -raio, right: raio, top: raio, bottom: -raio, near: raio * 0.2, far: raio * 6 })
  foco.shadow.camera.updateProjectionMatrix()
  foco.target.position.copy(centro)
  foco.position.copy(centro).addScaledVector(dir, raio * 3)
}
const somarEm = (p: Palco, destino: THREE.WebGLRenderTarget, origem: THREE.WebGLRenderTarget, peso: number) => {
  p.somar.uniforms.t.value = origem.texture
  p.somar.uniforms.peso.value = peso
  p.quad.material = p.somar
  p.r.setRenderTarget(destino)
  p.r.autoClear = false
  p.r.render(p.cq, p.camera)
  p.r.autoClear = true
}

function somarSombraDoChao(p: Palco, caixa: THREE.Box3, grupos: THREE.Object3D[], fantasmas: number[]) {
  const { r, cena, foco, chao, molde, mancha, manchaPassada } = p
  const lado = p.raio * 2.2
  const meio = caixa.getCenter(new THREE.Vector3())
  for (const o of [chao, molde]) { o.position.set(meio.x, 0, meio.z); o.scale.set(lado, lado, 1) }
  // De baixo para cima e com corte logo acima do chão: só o molde aparece, e o modelo inteiro continua fazendo sombra.
  // A câmera fica com o x do mundo para a direita e -z para cima, como as coordenadas de textura do plano deitado.
  const debaixo = new THREE.OrthographicCamera(-lado, lado, lado, -lado, 0.001, 0.0101)
  debaixo.position.set(meio.x, -0.01, meio.z)
  debaixo.rotation.set(Math.PI / 2, 0, 0)
  debaixo.updateMatrixWorld()
  chao.visible = false
  molde.visible = true
  const centro = new THREE.Vector3(meio.x, (caixa.max.y - caixa.min.y) / 2, meio.z)
  const parcial = temParcial(fantasmas)
  foco.intensity = 1
  r.setRenderTarget(mancha)
  r.clear()
  for (let i = 0; i < PASSADAS_DA_SOMBRA; i++) {
    const comSobra = i % 2 === 0
    const k = Math.floor(i / 2)
    const daChave = k % 5 < 2 // dois quintos da luz principal, o resto do céu; cada uma com a sua sequência, para os pontos ficarem bem espalhados
    const n = Math.floor(k / 5) * (daChave ? 2 : 3) + (daChave ? k % 5 : (k % 5) - 2)
    const u = halton(n, 2)
    const v = halton(n, 3)
    const dir = new THREE.Vector3()
    if (daChave) dir.set(0.4 + (u - 0.5) * 0.9, 1, 0.25 + (v - 0.5) * 0.9).normalize()
    else dir.set(Math.cos(v * Math.PI * 2) * Math.sqrt(u), Math.sqrt(1 - u * 0.97), Math.sin(v * Math.PI * 2) * Math.sqrt(u)).normalize()
    mostrarSobra(grupos, fantasmas, comSobra)
    apontar(foco, centro, dir, p.raio)
    r.setRenderTarget(manchaPassada)
    r.clear()
    r.render(cena, debaixo)
    somarEm(p, mancha, manchaPassada, pesoDaPassada(parcial, comSobra) / PASSADAS_DA_SOMBRA)
  }
  molde.visible = false
  chao.visible = true
}

// Parte meio apagada não é material transparente (mostraria o miolo do modelo e as faces fora de ordem): ela entra inteira em metade das
// passadas e fica fora da outra metade, e o peso de cada metade é o quanto ela aparece.
function desenhar(p: Palco, cam: Camera3D, caixa: THREE.Box3, passadas: number, grupos: THREE.Object3D[], fantasmas: number[], sempreNova: boolean) {
  const { r, cena, foco, camera, passada, soma, quad, cq, revelar } = p
  const L = passada.width
  const A = passada.height
  const tam = caixa.getSize(new THREE.Vector3())
  const [ax, ay, az] = cam.alvo ?? [0, 0.42, 0]
  const alvo = new THREE.Vector3((caixa.min.x + caixa.max.x) / 2 + ax * tam.x, caixa.min.y + ay * tam.y, (caixa.min.z + caixa.max.z) / 2 + az * tam.z)
  const lente = cam.lente ?? 60
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((36 * (A / L)) / 2 / lente))
  // A distância não depende do ângulo: girar em volta do modelo não o faz crescer e encolher.
  const dist = ((Math.max(tam.x, tam.z, (tam.y * 1.12 * L) / A) / 2) * 1.16 * lente) / 18 / Math.max(0.05, cam.aproximacao ?? 1)
  const a = THREE.MathUtils.degToRad(cam.azimute)
  const e = THREE.MathUtils.degToRad(Math.min(89.9, Math.max(-5, cam.elevacao)))
  camera.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(dist).add(alvo)
  camera.near = Math.max(0.02, dist / 200)
  camera.far = dist * 4 + p.raio * 40
  camera.lookAt(alvo)
  const [dx, dy] = cam.desvio ?? [0, 0]
  const raio = p.raio
  const centro = new THREE.Vector3((caixa.min.x + caixa.max.x) / 2, tam.y / 2, (caixa.min.z + caixa.max.z) / 2)
  const forca = INTENSIDADE[p.luz]
  const estado = JSON.stringify([fantasmas, grupos.map((g) => [g.position.toArray(), g.rotation.y])])
  if (!p.semChao && (sempreNova || estado !== p.daSombra)) { somarSombraDoChao(p, caixa, grupos, fantasmas); p.daSombra = estado }
  r.setRenderTarget(soma)
  r.clear()
  const parcial = temParcial(fantasmas)
  for (let i = 0; i < passadas; i++) {
    const comSobra = Math.floor(i / 2) % 2 === 0
    mostrarSobra(grupos, fantasmas, comSobra)
    // Metade das passadas é a luz principal (grande, do alto e de lado); a outra, o céu do estúdio inteiro, que faz a sombra de contato.
    const doCeu = i % 2 === 1
    const k = Math.floor(i / 2)
    const u = halton(k, 2)
    const v = halton(k, 3)
    const dir = new THREE.Vector3()
    if (doCeu) {
      const h = Math.sqrt(1 - u * 0.96)
      const raioH = Math.sqrt(1 - h * h)
      dir.set(Math.cos(v * Math.PI * 2) * raioH, h, Math.sin(v * Math.PI * 2) * raioH)
    } else {
      const abre = p.luz === 'dia' ? 0.03 : 0.32
      dir.set(0.55 + (u - 0.5) * 2 * abre, 1, 0.35 + (v - 0.5) * 2 * abre).normalize()
    }
    apontar(foco, centro, dir, raio)
    foco.intensity = doCeu ? forca.ceu : forca.chave
    camera.setViewOffset(L, A, halton(i, 2) - 0.5 - dx * L, halton(i, 3) - 0.5 - dy * A, L, A)
    r.setRenderTarget(passada)
    r.clear()
    r.render(cena, camera)
    somarEm(p, soma, passada, pesoDaPassada(parcial, comSobra) / passadas)
  }
  quad.material = revelar
  r.setRenderTarget(null)
  r.render(cq, camera)
  // Placa sem memória não dá erro sozinha: o quadro sairia vazio. Parar aqui faz o render repetir com menos carga.
  const gl = r.getContext()
  if (gl.isContextLost() || gl.getError() === gl.OUT_OF_MEMORY) throw new Error('Modelo 3D: a placa ficou sem memória (out of memory)')
}

export type PropsDaCena3D = {
  modelos: Modelo3D[] // quais arquivos entram é fixo na cena; posição e giro podem mudar a cada quadro
  camera: Camera3D // a de agora: calcule pelo quadro (veja `entre`)
  luz?: Luz3D
  sombra?: number // 0 a 1
  exposicao?: number
  passadas?: number // múltiplo de 4; mais passadas, sombra mais lisa e render mais lento
  semChao?: boolean
  mexer?: (modelos: THREE.Object3D[], frame: number) => void // para animar partes: chamado antes de desenhar cada quadro
  estilo?: React.CSSProperties
}

// O que o Felipe mexeu à mão vale por cima do movimento da peça: a câmera continua andando como antes, só que do ponto escolhido.
const ajustada = (c: Camera3D, a?: AjusteDeCamera): Camera3D => (a ? {
  ...c, azimute: c.azimute + (a.giro ?? 0), elevacao: c.elevacao + (a.altura ?? 0), aproximacao: (c.aproximacao ?? 1) * (a.zoom ?? 1),
  desvio: [(c.desvio?.[0] ?? 0) + (a.x ?? 0), (c.desvio?.[1] ?? 0) + (a.y ?? 0)],
} : c)

export function Cena3D({ modelos, camera, luz = 'claro', sombra = 0.55, exposicao = 1, passadas = 16, semChao = false, mexer, estilo }: PropsDaCena3D) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()
  const ajuste = useContext(Inicios)?.camera3d
  const tela = useRef<HTMLCanvasElement>(null)
  const palco = useRef<{ p: Palco; grupos: THREE.Object3D[]; caixa: THREE.Box3 } | null>(null)
  const [pronto, setPronto] = useState(false)
  const liberado = useRef(false)
  // Pelo gancho, não pelas funções soltas: o render rápido só espera o que vem dele, e sem isso a cena entrava vazia por vários quadros.
  const { delayRender, continueRender, cancelRender } = useDelayRender()
  const [espera] = useState(() => delayRender('modelo 3D', { timeoutInMilliseconds: 180_000 }))
  // O que obriga a montar a cena de novo; posição e giro não obrigam.
  const chave = JSON.stringify([modelos.map((m) => [m.arquivo, m.tamanho, m.virar, m.mostrar, m.esconder]), luz, sombra, semChao, width, height])

  const pintar = useCallback(() => {
    const c = palco.current
    if (!c) return
    modelos.forEach((m, i) => posicionar(c.grupos[i], m))
    mexer?.(c.grupos, frame)
    c.p.revelar.uniforms.exposicao.value = exposicao
    desenhar(c.p, ajustada(camera, ajuste), c.caixa, Math.max(4, Math.ceil(passadas / 4) * 4), c.grupos, modelos.map((m) => m.fantasma ?? 0), !!mexer)
  }, [frame, modelos, camera, ajuste, mexer, exposicao, passadas])

  useEffect(() => {
    let vivo = true
    let p: Palco | null = null
    Promise.all(modelos.map((m) => carregar(staticFile(m.arquivo)))).then((origens) => {
      if (!vivo || !tela.current) return
      p = armar(tela.current, width, height, luz, sombra, semChao)
      const grupos = origens.map((o, i) => montar(o, modelos[i]))
      grupos.forEach((g, i) => { posicionar(g, modelos[i]); p!.cena.add(g) })
      p.cena.updateMatrixWorld(true)
      const caixa = new THREE.Box3()
      for (const g of grupos) caixa.expandByObject(g)
      p.raio = caixa.getSize(new THREE.Vector3()).length() / 2
      const nitidez = p.r.capabilities.getMaxAnisotropy()
      p.cena.traverse((o) => { for (const m of [(o as THREE.Mesh).material].flat()) if ((m as THREE.MeshStandardMaterial)?.map) (m as THREE.MeshStandardMaterial).map!.anisotropy = nitidez })
      palco.current = { p, grupos, caixa }
      setPronto(true)
    }).catch((e) => cancelRender(new Error(`Modelo 3D: ${e?.message ?? e}`)))
    return () => {
      vivo = false
      palco.current = null
      if (p) { for (const alvo of [p.passada, p.soma, p.mancha, p.manchaPassada]) alvo.dispose(); p.pmrem.dispose(); p.r.dispose(); p.r.forceContextLoss() }
    }
  }, [chave])

  React.useLayoutEffect(() => {
    if (!pronto) return
    try { pintar() } catch (e) { cancelRender(e) }
    if (liberado.current) return
    liberado.current = true
    // O render rápido fotografa o que o navegador já pôs na tela: soltar antes disso dava um quadro sem o modelo na entrada da cena.
    requestAnimationFrame(() => requestAnimationFrame(() => continueRender(espera)))
  }, [pronto, pintar])

  return <canvas ref={tela} width={width} height={height} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', ...estilo }} />
}

const suave = (t: number) => t * t * (3 - 2 * t)
/** Câmera entre dois pontos de vista. `t` vai de 0 a 1 (ex.: frame / (quadros - 1)); por padrão parte e chega suave. */
export function entre(de: Camera3D, ate: Camera3D, t: number, curva: (t: number) => number = suave): Camera3D {
  const k = curva(Math.min(1, Math.max(0, t)))
  const n = (a = 0, b = a) => a + (b - a) * k
  const ad = de.alvo ?? [0, 0.42, 0]
  const aa = ate.alvo ?? ad
  const dd = de.desvio ?? [0, 0]
  const da = ate.desvio ?? dd
  return {
    azimute: n(de.azimute, ate.azimute), elevacao: n(de.elevacao, ate.elevacao), aproximacao: n(de.aproximacao ?? 1, ate.aproximacao ?? de.aproximacao ?? 1), lente: n(de.lente ?? 60, ate.lente ?? de.lente ?? 60),
    alvo: [n(ad[0], aa[0]), n(ad[1], aa[1]), n(ad[2], aa[2])], desvio: [n(dd[0], da[0]), n(dd[1], da[1])],
  }
}
