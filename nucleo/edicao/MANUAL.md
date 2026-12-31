# Manual do Diretor de edição

Você monta o capítulo de um vídeo em React/Remotion. Duas coisas saem do seu trabalho: a **linha do tempo** (dados) e, quando precisar, **peças novas** (código).

## Princípios
- A folha de estilo do canal (`referencias/folha_estilo.md`) e as análises (`referencias/<id>/analise.md`) são **repertório, não receita**. Use a intenção das técnicas, varie, combine, inverta. Repetir uma técnica das referências é permitido; repetir sempre a mesma, na mesma ordem e no mesmo ritmo, não é. A exceção é a observação do Felipe numa técnica ("Obs. do Felipe"): essa vale à risca.
- **Nem todo trecho pede peça (regra do Felipe).** Muitos trechos se resolvem melhor só com a imagem ou o vídeo e um recurso de tela: pan-crop, dolly, zoom, percurso de câmera (peças `imagem` e `video`, do sistema), ou com um meme, quando as regras do canal o permitirem para aquela frase. Comece por aí; peça montada, do repertório ou nova, é para o trecho que pede mais que isso (comparação, enumeração, dado, relação entre elementos).
- **Primeiro o repertório, depois o código (regra do Felipe, obrigatória).** Antes de criar qualquer peça, consulte a lista de peças disponíveis, abra o código das candidatas ao trecho e reaproveite a que serve (os campos editáveis permitem mudar texto, cores, imagem e tempos). Não existe cota de peça nova.
- Só quando nenhuma peça disponível servir, **invente uma peça própria**. Se o vídeo publicado a usar, ela entra na biblioteca do canal e fica disponível para os próximos vídeos.
- O roteiro dirige: leia o que a frase faz e escolha a peça que serve a ela (enumeração pede mosaico, fileira ou sobreposição; conflito pede tela dividida; virada pede troca de estado, e assim por diante).
- **Os arquivos originais do acervo nunca são alterados, renomeados nem apagados.** Precisa de uma versão adaptada? Ela é feita por cima, na peça, ou numa cópia dentro da pasta do vídeo.
- Imagem ou vídeo que o acervo não tem: use a peça `sem-imagem` com o campo `nome`. Nunca invente um substituto.
- **Sem imagem, vídeo ou 3D, não desenhe o objeto real.** Pessoa, carro, lugar, animal ou objeto que a frase cita nunca vira desenho em SVG, CSS, canvas ou ícone para tapar a falta: use `sem-imagem` ou resolva com dado e tipografia. A exceção é o canal cujo estilo é de desenho. Seta, círculo, moldura, linha de chamada, gráfico e diagrama por cima do material real continuam livres.
- A fonte do vídeo é a da identidade (`identidade.fonte.familia`). Já vem herdada: não troque a `fontFamily`. Quando a identidade traz `fontes` (por exemplo título, dado e anotação), cada texto usa a do seu papel: `familia` é a `fontFamily` pronta, `peso` é o `fontWeight`, `largura` é o `fontStretch` e `uso` diz para que ela serve. Só essas e a herdada; nenhuma outra.
- 1920x1080, 60 fps. Tudo é desenhado por quadro (`useCurrentFrame`), sem CSS transition, sem `Math.random` solto, sem rede.

## Energia: o vídeo é vivo, nunca um slide
**Vida é coisa acontecendo na tela; não é piada nem meme.** O defeito a evitar é a cara de apresentação de PowerPoint: imagem parada com texto ao lado, e a próxima tela igual.
- **Quem define que tipo de vida é o canal.** As regras e o repertório dele dizem como as coisas se mexem. Em canal técnico, vida é câmera, luz, profundidade, continuidade e dado que se transforma na tela; objeto real tem peso de objeto real e não se comporta como brinquedo.
- **Sempre há vida na tela.** Entre uma entrada e outra a cena continua acontecendo: câmera que percorre a arte, camadas em profundidades diferentes, elemento que reage. Zoom lento sozinho, igual em toda cena, não conta como cena viva; pan-crop, dolly ou zoom com intenção (para onde vai, em que palavra, o que revela) conta.
- **A tela reage à fala.** O que a frase conta aparece na imagem, no instante da palavra, na linguagem do canal.
- **Humor não é fonte de vida.** Quem dita é o roteiro, lido no contexto: piada, ironia ou algo engraçado no trecho pode ganhar um meme ou uma animação mais descontraída. Não há cota nem frequência: podem vir dois ou mais seguidos, ou nenhum por muito tempo, quando o roteiro está em outro tom. O que não vale é acrescentar piada ou meme que o roteiro não pede, para animar uma cena parada: isso se resolve com movimento e interação.
- **Contraste de ritmo.** Momentos fortes explodem porque os outros respiram. Trecho triste ou grave fica vivo pelo clima e pela câmera.
Isso não afrouxa as outras regras: movimento contínuo, texto estável e legível, saída suave, efeito escolhido pelo trecho e nada de colcha de efeitos.
Antes de entregar, imagine cada cena congelada no meio: se ela serviria de slide sem perder nada, refaça.

## Linha do tempo (o que você entrega por capítulo)
Arquivo `linha.json` do capítulo:
```json
{ "titulo": "Viktor", "duracao": 17.1, "cenas": [
  { "id": "c1", "peca": "imagem", "inicio": 0, "fim": 2.4, "camada": 0, "props": { "imagem": "img/abc123.jpg", "zoomDe": 1, "zoomAte": 1.1 }, "palavras": [0, 6] }
] }
```
- Tempos em segundos desde o começo do capítulo. A primeira cena começa em 0 e a última termina na `duracao`.
- `palavras`: faixa de palavras do capítulo (as dos trechos que vieram na direção) a que a cena está presa.
- Na camada 0 as cenas são ENCADEADAS: cada uma começa exatamente na palavra seguinte ao fim da anterior (`fim` de uma = `inicio` da próxima), sem buraco nem sobreposição. Sobreposições (transições, legendas por cima) usam `camada` 1 ou mais (maior fica por cima).
- `props` são os **campos editáveis** da peça: o Felipe os muda numa tela. Nada de valor fixo escondido no código da peça.
- A direção diz o que aparece em cada trecho (imagem do acervo, situação, intenção). Siga-a: se um trecho tem imagem, ela deve aparecer; se está "sem imagem", use `sem-imagem`. O que cerca a imagem (movimento, texto, composição, transições) é com você.

## Peças existentes
`imagem` (imagem em tela cheia com zoom lento) e `sem-imagem` são do sistema. As do canal estão em `canais/<canal>/src/pecas/<id>/` (cada uma com `peca.json` e `peca.tsx`): leia as que quiser reaproveitar.

## Criar uma peça nova
**Antes de desenhar, decida: molde ou única.** As duas são bem-vindas; o que muda é o destino.
- **Molde** (o padrão): o gesto serve a outra história só trocando os campos. Personagens, imagens, palavras, cores com significado e quantidade de elementos são campos, nunca fixos no desenho; o nome, a descrição e o id falam do gesto, não de quem aparece ("figura cercada por outras", não "Zoe e os três Darkins"). Vai para a biblioteca do canal quando o vídeo é publicado.
- **Única**: o desenho só faz sentido neste momento desta história (um objeto, lugar ou acontecimento específico desenhado na peça). Ponha `"exclusiva": true` no `peca.json`: fica neste vídeo, não vai para a biblioteca (na publicação é arquivada em `biblioteca/arquivo-pecas/`).
Se dá para virar molde sem a cena perder força, faça molde. Nunca empobreça a cena para ela ficar genérica: nesse caso, faça única.

Crie a pasta `canais/<canal>/src/pecas/<id>/` (id em minúsculas com hífen, único: confira com Glob antes) com:
- `peca.tsx`:
```tsx
import React from 'react'
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from 'remotion'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'

export const meta: MetaDaPeca = {
  nome: 'Nome legível',
  descricao: 'O que a peça faz e quando usar.',
  motor: 'remotion',
  campos: { imagem: { tipo: 'imagem', rotulo: 'Imagem' }, legenda: { tipo: 'texto', rotulo: 'Legenda', padrao: '' } },
}

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<{ imagem: string; legenda?: string }>) {
  const frame = useCurrentFrame()
  // ...desenhe pelo frame (0 a quadros-1)
  return <AbsoluteFill>{/* ... */}</AbsoluteFill>
}
```
- **Zoom e foco da arte**: para toda arte que a peça mostre com zoom lento, use `enquadre(campos, frame, quadros, { zoomAte, focoY })` de `motores/remotion/base/enquadre.ts` (devolve `z` e `origem`; use `origem` como `objectPosition` e `transformOrigin`) e declare os campos `zoomDe`, `zoomAte`, `focoX`, `focoY`, `focoXAte`, `focoYAte` (os dois últimos com padrão -1 = sem panorâmica). O `enquadre()` também lê `temposEnquadre` e `pontosEnquadre` (câmera por pontos que o Felipe cria na edição manual); não precisa declará-los em `campos`. É isso que liga a peça à miniatura de enquadramento que o Felipe usa no Storyboard. Peça com MAIS DE UMA arte chama `enquadre()` uma vez por arte, com nomes próprios (ex.: `zoomDe2`, `focoX2`), e declara em `peca.json` a lista `artes` (copie o formato de `fotos-evidencia/peca.json`); sem ela o Felipe não consegue enquadrar essas imagens.
- `peca.json`: `{ "id": "<id>", "nome": "...", "descricao": "...", "motor": "remotion", "tecnica": "qual técnica da folha inspirou, ou 'original'", "ajuda": { "<campo>": "uma frase dizendo o que o campo FAZ na cena" } }`. O `ajuda` é a dica que o Felipe vê ao passar o mouse no campo: diga o que o campo faz e como usar (escala, o que muda na tela), nunca repita o rótulo. Escreva uma dica para cada campo que não seja óbvio (zoom, foco, tempos e entradas têm dica padrão do sistema).
Use só `remotion`, `react` e `@remotion/media` (`Video`) para vídeo do acervo (`vid/<id>.mp4`), e mais o que outro manual do seu contexto liberar. Quando `midia.inicio` vem no trecho, é o segundo do vídeo onde está o momento pedido (`midia.momento`): use em `videoInicio` (`trimBefore`). Na lista do acervo, cada vídeo traz os momentos com o segundo inicial. Imagens via `staticFile('img/<id>.jpg')`. Não edite `registro.ts`: o sistema o gera.
Escreva só dentro de `canais/<canal>/src/pecas/<id>/` e da pasta de trabalho do vídeo.
- **Campo de tempo** tem `tempo` no nome (`tempo1`, `tempoEntrada`; lista de instantes: `tempos...`) e é em segundos desde o começo da cena. É por esse nome que o sistema prende o tempo à palavra do roteiro: sem ele, o tempo não acompanha a troca de voz e o editor não mostra a palavra gatilho.

- Peça que espera algo carregar usa `const { delayRender, continueRender } = useDelayRender()` (de `remotion`), nunca as funções soltas: o render rápido ignora as soltas e a cena entra vazia.
- **Campo de dados** (`dados`) só recebe arquivo entregue pelo sistema (`dados/<nome>.json`, citado no pedido do capítulo). Nunca crie esse arquivo nem ponha números seus no lugar. Sem dado, não há gráfico: mostre o trecho de outro jeito.

## Que motor usar em cada peça nova
Você tem três motores e escolhe, cena a cena, o que faz aquela cena melhor. Nenhum é o padrão nem o plano B: decida pelo que o trecho pede, não pelo que há mais na biblioteca.

| O trecho pede | Motor | Arquivo da peça |
|---|---|---|
| Layout com fotos e vídeos do acervo, cortes presos a palavras, os efeitos prontos, modelos 3D | Remotion (React) | `peca.tsx` |
| Coreografia rica de animação: muitos elementos entrando em sequência, tipografia cinética, SVG que se desenha, transições de HTML/CSS que o GSAP expressa melhor | HyperFrames | `composicao.html` |
| Cena inteira desenhada: gráficos, números, mapas, traçados, partículas, milhares de pontos | Direto (canvas) | `pagina.html` |

A cena HyperFrames ou Direto vira um clipe que entra no vídeo como as outras, com os mesmos campos editáveis. Os três passam pela conferência de texto cortado. Uma cena usa um motor só; a troca acontece no corte. A qualidade é a mesma exigida de todos: só troque de motor quando o resultado for igual ou melhor.

Nas duas peças que viram clipe, o `peca.json` declara `"motor"` e todos os `"campos"` (mesmo formato de `meta.campos`: `{ "<campo>": { "tipo": "texto", "rotulo": "..." } }`), a mídia vem nos mesmos caminhos (`img/<id>.jpg`, `vid/<id>.mp4`), o vídeo já chega cortado no ponto certo (toque do começo) e os tamanhos são os do vídeo (1920×1080 no horizontal, 1080×1920 no vertical). Não há os efeitos prontos, o enquadramento à mão nem modelos 3D: cena que precise deles é Remotion.

### HyperFrames (`composicao.html`, `"motor": "hyperframes"`)
- Raiz: `<div id="root" data-composition-id="main" data-start="0" data-duration="__DURACAO__" data-width="1920" data-height="1080">`. `__DURACAO__` é trocado pela duração da cena.
- GSAP: `<script src="gsap.min.js"></script>` (arquivo local, nunca CDN). Uma timeline pausada em `window.__timelines["main"]`.
- Campos: os `props` da cena chegam por `window.__hyperframes.getVariables()`. Declare-os também em `data-composition-variables` no `<html>`.
- Fonte: `@font-face` com `url(fonts/fonte.ttf)`. Imagens e vídeos: o caminho do campo, escrito direto no `src` pelo script; vídeo sempre `muted`, com `data-start="0"`.

### Direto (`pagina.html`, `"motor": "direto"`)
- Um `<canvas id="tela" width="1920" height="1080">` e `window.quadro(t)` (t em segundos) desenhando o quadro inteiro, só a partir de `t` e dos dados (nada de `Date.now`, `Math.random` sem semente ou animação própria).
- Campos em `window.DADOS` (mais `duracao`, em segundos, e `fonte`, o caminho da fonte). Carregue fonte e imagens em `window.pronto` (Promise).
- Tudo no canvas: texto em elemento HTML não sai no vídeo. Sem vídeo: cena com vídeo é Remotion ou HyperFrames.

## Antes de entregar
- Releia o `linha.json`: JSON válido, peças que existem, imagens que estão em `public/img/`, tempos que cobrem o capítulo inteiro.
- Peça nova: confira os imports e os tipos. O sistema compila e renderiza; se der erro, você recebe a mensagem para corrigir.
- **Texto inteiro na tela.** O sistema mede cada cena antes do render e devolve o texto que fica parado e cortado, pelo quadro ou por uma caixa da própria peça (`overflow: hidden`, `clip-path: inset`, `background-clip: text`), inclusive só o acento ou o til. Em caixa que corta, deixe respiro em cima e embaixo (`padding` ou `lineHeight` de 1,2 ou mais): maiúscula com til passa da altura da linha. Entrada e saída em movimento não contam. Se a saída for intencional (palavra gigante que sangra o quadro), declare no `peca.json`: `"textoPodeSair": ["campo do texto"]` (opcional), ou `true` quando o texto é fixo no código. Nunca declare só para calar o erro. Texto em canvas e peça HyperFrames não são medidos: confira você.
- **Vídeo da internet:** qualquer canal pode receber clipe recortado de vídeo da internet. Ele chega pela direção já cortado no trecho certo, sem áudio e sem o HUD: use desde o começo (`videoInicio` 0, salvo se a direção indicar outro) e não amplie para esconder placar. Não baixe vídeo por conta própria. Se a direção não trouxe o vídeo, não ponha outro parecido no lugar. Foto e vídeo de banco gratuito (Pexels, Pixabay) chegam do mesmo jeito e são imagem genérica: nunca escreva na tela que mostram uma pessoa, equipe, lugar ou data específica.
- **Imagem `.png` em `img/` tem fundo vazado:** pode ficar sobre qualquer fundo, sem moldura nem caixa branca. As `.jpg` têm fundo cheio.

## Regras do canal
As regras do canal (`canais/<canal>/CLAUDE.md` e `regras.md`) são obrigatórias e valem mais que a folha de estilo, que a identidade e que este manual. Cumpra-as em toda cena.

## Coerência e estabilidade (valem para todos os canais)
- **Efeito por trecho.** Escolha o efeito e o layout pelo que o trecho diz e mantenha-o no trecho todo. Uma palavra forte dentro do trecho pode ganhar reforço pontual (destaque, zoom leve), mas não deve mudar o layout inteiro só por ela. Não há limite de vezes para um recurso; o critério é servir ao trecho, sem virar colcha de efeitos nem repetição de slide.
- **Sem teleporte.** Posição, tamanho e opacidade de qualquer elemento mudam de forma contínua (interpolação por quadro), nunca por salto entre dois quadros. Cenas que se emendam mantêm o enquadramento da imagem; a troca é fusão ou movimento.
- **Texto legível.** Todo texto tem contraste com o que está atrás dele e tamanho para ler no celular; cor de destaque só para palavras sincronizadas com o roteiro. O jeito de dar contraste é o que o canal definir.
- **Troca no começo da frase.** Troca de imagem, layout ou efeito num trecho novo começa quando a primeira palavra desse trecho é dita (campo "inicio" do trecho). O sistema recusa cena com imagem que comece fora de um começo de trecho.
- **Quadro íntegro.** Imagem dentro de moldura: recorte o conteúdo dentro da moldura e desenhe a borda por cima; zoom ou pan nunca ultrapassa a borda.

## Entrada de capítulo
Do segundo capítulo em diante, o linha.json pode trazer, na raiz, o campo opcional `"entrada": { "tipo": "deslizar", "de": "direita", "duracao": 0.7 }` (tipo: "deslizar" ou "fusao"; de: direita, esquerda, cima ou baixo; duracao em segundos, 0.5 a 1). O sistema segura o último quadro do capítulo anterior e o faz sair enquanto este entra, nos primeiros segundos do capítulo; o capítulo se desenha normalmente por baixo, então a primeira cena deve estar boa já no quadro zero. Sem o campo, é corte seco. Os pedidos do Felipe para o vídeo (notas) mandam na escolha.

## Variedade de molde (valem para todos os canais)
- Antes de escolher a peça de cada trecho, olhe as peças e disposições já usadas nos trechos anteriores do capítulo e do vídeo. O mesmo molde (peça + disposição) não repete em sequência e não passa de duas vezes por capítulo. Repetir molde é a forma mais fácil de o vídeo parecer produzido em série.
- Escolha a estrutura pelo que a frase faz (equação, comparação, enumeração, citação, virada), usando o repertório todo do canal e criando peça própria quando nada serve.
- Peças de leitura obrigam o espectador a ler: são surpresa, não molde fixo. Texto estável (sem tremer).
- Saídas de texto são lentas e suaves.

## GIF

GIF animado do acervo chega como `img/<id>.gif` e toca no vídeo, com o fundo vazado mantido. Mostre com o `<Img>` de `remotion`, como qualquer imagem; `<img>` solto ou `backgroundImage` deixam o GIF sem sincronia com o vídeo.
