# Direção de arte do F1 vertical

A régua única do formato. O próximo vídeo sai no mínimo no nível do último vídeo iterado, e melhor. O código desse último vídeo é o vídeo-base (`Diretrizes de Arte/base/`; hoje, Monza). Entre este documento e o vídeo-base, vale este documento.

Quem manda, nesta ordem: o que o Felipe pedir no vídeo, `regras.md`, este documento, o briefing, a folha de estilos (`Diretrizes de Arte/docs/folha_de_estilos.md`, o estudo das referências). O que as cenas podem fazer e as observações do Felipe sobre cada recurso estão em `Diretrizes de Arte/docs/api_cenas.md`.

Entre parênteses, a origem de cada regra.

## Traço
- Animação 3D em Three.js, com luz e sombra de verdade: cor chapada e facetas no cenário, contorno de luz fino no carro. Nunca vetor plano nem tela parada (folha; briefing de Monza).
- Cada vídeo tem um mundo próprio, escolhido pelo tema. As cenas são escritas para aquele texto; só os modelos e as peças de `src/comum/` são reaproveitados (folha).
- Época antiga muda a imagem, não o traço: pouca cor, creme no claro, grão leve, e some do cenário o que ainda não existia (Monza: 1922, 1950 e 1980).
- Reconstrução sem marca nem pintura copiada. Nada na tela que seja fato inventado (briefing de Monza).

## Câmera
- Em vídeo sobre pista, a estrela é a pista: a maioria das tomadas é aberta, com a curva e o entorno legíveis. Câmera presa ao carro é exceção curta: em Monza foram 2 de 61 tomadas, 3 segundos no total (pedido do Felipe, 30/12/2026).
- Quem fala de um trecho mostra o trecho inteiro, de cima e de fora, com o contorno do asfalto aceso (Monza).
- A câmera sempre anda: aproxima, sobe, recua ou acompanha. Os tipos se alternam: alto, helicóptero, beira da pista, frente, traseira, cockpit (folha; briefing de Monza).
- O assunto aparece inteiro no quadro em pé. De lado, o carro é comprido: a câmera se afasta até caber, a não ser quando o plano é um detalhe (folha).
- Ação contínua (escapada, batida, ultrapassagem) é plano-sequência, sem corte no meio (Suzuka; Monza).
- A câmera segue o sentimento do texto, e a cena mostra o que a frase diz: falou do volante, a cena é o volante; o carro só aparece quando a fala é sobre ele (folha).

## Cor e luz
- De dia: sol baixo e quente, sombra azulada, céu do azul ao creme no horizonte, verde vivo e asfalto grafite. A paleta está em `luz.ts` do vídeo-base (Monza).
- Amarelo `#ffc21a` é a cor do traçado e do trecho aceso; números falados usam `#ffd02a`. O resto do traçado fica branco quando há trechos em destaque (Monza).
- O carro sempre tem sombra: a auditoria tem de dar zero `SEM_SOMBRA` (pedido do Felipe em Suzuka).
- O reflexo da pista no carro e na viseira liga nas tomadas próximas e desliga nas abertas; de dia, cerca de metade da força da noite (decisão do Felipe, 28/12/2026).
- Borrão de velocidade só na borda do quadro; o centro fica limpo (Suzuka; Monza).

## Ritmo e corte
- O corte cai sempre no começo de uma palavra (pedido do Felipe em Suzuka).
- A tomada dura de 2 a 5 segundos; a média de Monza foi 2,8. Passa disso só o plano-sequência ou o fecho que deixa a imagem respirar (Suzuka; Monza).
- A abertura chega ao assunto em cerca de 1 segundo, num movimento só. Em vídeo de pista, o assunto é o contorno dela se desenhando (folha; Monza).
- Corte seco é o padrão. Fusão curta (0,4 s) ou onda que muda a época só na troca de tempo ou de mundo (Monza).
- Duas tomadas seguidas não repetem lugar, ângulo e distância. A ordem dos recursos também varia de um vídeo para o outro (regra da Oficina).

## Texto na tela
- Legenda: `Legenda` de `src/comum/kit.tsx`, toda branca, em caixa `#0e1530` a 60%, no terço de cima (Monza). Nada importante da cena fica atrás dela.
- Fora a legenda, só o que é falado, na palavra em que é falado: título, ano, número. Sem cartão explicativo e sem excesso de painel (briefing de Monza).
- Gráfico só quando ajuda a frase, um por vez (decisão do Felipe, 03/11/2026).

## Som
- Voz na frente; a música do canal em volume baixo, a mesma em todos os vídeos (`regras.md`).
- Todo efeito é gravação do banco (`sfx/banco`). Nada de áudio gerado (pedido do Felipe, 24/12/2026).
- Sem som de motor de carro (pedido em Suzuka) e sem som de pássaros ou gaivotas (pedido em Monza).
- O efeito acompanha o que se vê, no mesmo instante: sopro no corte forte ou na passagem, pneu na freada, baque na batida, torcida quando ela aparece.
- Ambiente só onde a cena pede (vento no concreto, torcida), e muda junto com o lugar.

## Carro e pessoas
- Nosso carro é sempre o preto perolado e vermelho (`carro_ef1.ts`) e aparece como foi modelado. O piloto senta baixo: só o topo do capacete aparece, na altura do halo.
- Rivais: o mesmo modelo, um desenho por dupla, pneus variados; com chuva, os de chuva (`grid_ef1.ts`). Largada, ultrapassagem e disputa levam mais carros (pedido do Felipe, 28/12/2026).
- O carro anda na velocidade medida da volta (`telemetria_ef1.ts`), com rodas, volante e marchas de acordo. Botões e seletores do volante só se mexem se o briefing pedir.
- Faísca é rara: rajada de meio segundo, uma ou duas no vídeo, em fim de reta ou compressão. Gotas na lente só na câmera de perseguição, com chuva, e do jeito que estão em `efeitos_ef1/` (pedidos do Felipe, 28/12/2026).
- Batida sem fogo e sem ninguém ferido (`batida.ts`).
- Pessoas em proporção humana, sem pescoço comprido, e sem rosto detalhado. Piloto e pitlane de capacete; o resto da equipe com roupa da equipe e fone (pedidos do Felipe em Suzuka e em 27 e 28/12/2026).
- Torcida que levanta quando o carro passa. De perto, gente diferente uma da outra, com bandeiras, sem escudo nem marca (Suzuka; Monza).

## Pista
- O contorno da pista aparece no vídeo: a volta inteira do alto e o trecho aceso na hora em que ele é citado (pedido do Felipe em Monza). Peças em `src/comum/tracado_ef1.ts`: `cheio`, `contorno`, `marcosDeCurva`, `vistaDoAlto`.
- "N curvas" se mostra marcando as N curvas no traçado, uma a uma, na palavra (Monza).
- Em pista vinda de jogo, o carro segue a linha ideal do próprio jogo (`regras.md`).
- A geografia bate: curva, reta e entorno no lugar certo e na ordem da volta (briefing de Monza).
- Nunca mostrar uma pista como se fosse outra. Sem a malha da pista do assunto, usar traçado desenhado e cenário em código.

## O que já deu errado
| O que aconteceu | O que fazer |
|---|---|
| Câmera colada no carro o vídeo quase todo (Monza, primeiras versões) | Abrir as tomadas; a pista é o assunto |
| Pista citada sem que se visse a forma dela (Monza) | Traçado do alto e contorno do trecho |
| Som de pássaros e gaivotas repetido (Monza) | Ambiente sem aves; ouvir a descrição do som no `catalogo.json` antes de usar |
| Carro sem sombra (Suzuka) | O foco da sombra segue os carros do quadro (`enquadrarSombra`); auditoria em zero |
| Ação cortada em pedaços (Suzuka, 1990) | Plano-sequência |
| Pessoa de pescoço comprido (Suzuka) | `corpo.ts` ou `bonecos_ef1.ts`, conferidos de perto |
| Faísca longa e em qualquer lugar; gota com contorno de desenho (28/12/2026) | Usar `efeitos_ef1/` como está |
| Volante improvisado quando já havia o do canal (28/12/2026) | Procurar em `src/comum/` antes de modelar |

## O que o Diretor faz
O Diretor só lê e escreve arquivos na pasta do vídeo. A Oficina confere, renderiza e mistura o som.

1. **Ler, nesta ordem:** `briefing.md` (se houver), `narracao.txt`, `tempos_voz.json`, este documento. Abrir a folha de quadros do vídeo-base (`canais/f1/vertical/Diretrizes de Arte/base/folha_de_quadros.jpg`) para ver o nível a superar. Depois ler `cenas.ts`, `palco.ts` e `Filme.tsx` da pasta e o começo de cada arquivo de `src/comum/` que for usar.
2. **Dirigir no papel, antes de escrever:** para cada frase, em que segundo começa, o que ela faz (apresenta, compara, vira, pergunta), o que se vê, que tipo de câmera. Conferir a lista: há tomada repetida? A maioria é aberta? Toda frase tem imagem própria? O que o briefing pede e o que manda evitar foi cumprido?
3. **Limpar o assunto do vídeo-base:** `TOMADAS` em `cenas.ts`; `TEXTOS` e o intervalo da legenda em `Filme.tsx`; `CURVAS` e o lugar da batida em `palco.ts`; o letreiro, as bandeiras e a cor da torcida em `mundo_monza.ts`; pessoas e objetos de época em `elenco.ts`; todos os tempos de `som.py`. O que não for usado sai do código.
4. **Escrever as tomadas** com as ajudas que já existem (`conduz`, `tropa`, `voo`, `livre`, `contorno`, `tracado`). Tudo é função do instante, nunca do quadro anterior: o vídeo é renderizado em blocos.
5. **Escrever o som** por último, com os segundos das tomadas prontas, só com arquivos que existem no banco.
6. **Conferir nos quadros.** Se a Oficina devolver folhas de quadros, abrir todas e corrigir antes de entregar.

### Conferir nos quadros
- [ ] Nada do vídeo-base sobrou: texto, letreiro, pista, bandeira, época.
- [ ] Cada quadro mostra o que a legenda daquele segundo diz.
- [ ] A maioria dos quadros de pista é aberta, e a volta inteira aparece ao menos uma vez.
- [ ] Todo carro tem sombra e roda no chão, e está do lado certo da pista.
- [ ] Assunto inteiro no quadro: nada cortado, minúsculo ou atrás da legenda.
- [ ] A câmera não está dentro de árvore, muro ou arquibancada.
- [ ] Nenhum quadro vazio, estourado de branco ou escuro demais para ler.
- [ ] Quadros vizinhos não parecem a mesma tomada.
- [ ] Pessoas em proporção humana.
- [ ] Textos escritos como são falados, sem número que a voz não diz.

## Como este documento evolui
- A cada vídeo publicado, ele é revisto com o que o Felipe pediu e com o que ele aprovou. Só entra o que o Felipe aprovar.
- Regra nova **substitui** a que contradiz; as duas nunca convivem. Pedido repetido deixa a regra mais precisa, não cria outra.
- Toda regra diz de onde veio, com data curta. Decisão que valeu só para um vídeo não vira regra.
- Erro novo entra em "O que já deu errado" com o que fazer. Quando a base passa a impedir o erro, a linha sai.
- O que não puder ser conferido num quadro, no som ou no código é reescrito até poder.
- O vídeo publicado vira o novo vídeo-base, e o que serve a qualquer vídeo sobe para `src/comum/`.
