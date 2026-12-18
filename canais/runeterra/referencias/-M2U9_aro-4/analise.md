# Análise — -M2U9_aro-4

## 1. Cabeçalho
- **Id:** -M2U9_aro-4 (https://www.youtube.com/watch?v=-M2U9_aro-4)
- **Título:** The Largest Champions in League of Legends Lore Explained
- **Canal:** Navi. **Publicado em:** 17/10/2026. **Idioma:** inglês.
- **Duração:** 17:40 (1060 s), 1920x1080, 60 fps.
- **Audiência:** 313.450 views contra 34.800 inscritos (lido em 16/12/2026), cerca de 9 vezes o tamanho do canal.
- **Foco pedido:** nenhum em especial. A análise cobre roteiro, imagem e som por igual e dá peso ao que é próprio deste vídeo: mostrar tamanho.
- **Fontes lidas:** `tabela.txt` (173 cenas, 41 transições suaves), `transcricao.txt` e `transcricao.json` (3.117 palavras, 193 segmentos), `eventos.json` (666 eventos e 106 janelas de leito), `estado.json` (ficha e LUFS), as 23 folhas `cenas_*.jpg` sem exceção (lidas duas vezes) e 45 folhas de sequência distintas espalhadas de 0:00 a 17:10 (37 na primeira leitura e 30 na revisão de 16/12/2026, com 8 novas; lista em `notas_folhas_cena.md`). Os instantes de entrada das marcas foram conferidos nas palavras de `transcricao.json`.

## 2. Números medidos
| Medida | Valor | Fonte |
|---|---|---|
| Cenas | 173 (172 cortes, dos quais 41 suaves) | tabela |
| Duração média e mediana da cena | 6,13 s e 5,72 s | tabela |
| Palavras por minuto | cerca de 177 (3.117 palavras em 17,6 min de fala) | transcricao.json |
| Tamanho dos segmentos de fala | média de 16 palavras (193 segmentos do Whisper, que não são frases exatas) | transcricao.json |
| Volume integrado | -18,1 LUFS | estado.json (ebur128) |
| Leito musical contra a voz | de -39,6 a -45,6 dB em todas as 106 janelas; 97 rotuladas "silêncio" e as outras 9 no mesmo nível, ou seja, ruído | eventos.json |
| Corte a até 50 ms da batida | 8,1% contra 26,2% do acaso | tabela |
| Corte a até 150 ms de SFX | 7,0% contra 7,1% do acaso | tabela |
| Corte a até 150 ms do início de frase | 74,4% (o script não calcula o acaso) | tabela |
| Corte a até 150 ms de qualquer palavra | 90,1% (não prova sincronia, porque a fala é rápida) | tabela |
| BPM a cada 30 s | de 62 a 176, com força de 0,01 a 0,16 | tabela |

**Tempo por tipo de cena** (classificação feita no olho, cena a cena, somando as durações da tabela; a margem é de alguns pontos):
| Tipo | Tempo | % |
|---|---|---|
| Arte ou quadro de cinemática em tela cheia, às vezes com rótulo, círculo ou janela pequena | cerca de 500 s | cerca de 47% |
| Mosaico de 2 a 4 painéis, ou arte cheia com janela grande por cima | cerca de 352 s | cerca de 33% |
| Página branca com recortes, contas, medidas ou citação | cerca de 133 s | cerca de 13% |
| Patrocínio | cerca de 60 s (5:11-6:10) | cerca de 6% |
| Grade de capítulos (9 aparições de 1,6 a 1,9 s) | cerca de 15 s | cerca de 1,4% |

**Leitura:**
- Não há música. O leito fica a cerca de -41 dB da voz do começo ao fim, e a batida medida é ruído: o BPM salta sem padrão e a força nunca passa de 0,16. Por isso o corte fica *longe* da batida (8,1% contra 26,2% do acaso), o que não quer dizer nada.
- Os SFX não acompanham os cortes: 7,0% contra 7,1% do acaso. A única coincidência firme é um evento detectado no início de cada uma das 9 viradas da grade (reverso em 0:00.43, 2:17.92, 6:11.17 e 10:55.37; whoosh em 3:29.93 e 13:36.35; pop em 7:54.70 e 12:29.95; beep em 9:20.82). Cada um dura 0,98 s, no mesmo lugar da transição, e o primeiro, o único com volume lido, fica a -17,5 dB. Os rótulos variam, mas o padrão (duração, posição e frequência) indica o mesmo som de virada. Não conferi no áudio separado.
- Os 316 "vazamento_voz" e a maior parte dos 70 "bass_drop", 58 "glitch" e 74 "beep_ui" não são SFX de edição: caem dentro da fala, não coincidem com corte e se concentram no patrocínio, que traz o áudio do anunciante. Isso é julgado pelos números, sem escuta.
- Os 74% de cortes no início de frase são altos, mas o script não calcula o acaso para isso. Com fala a 177 palavras por minuto, a proporção serve só como indício de que o corte acompanha a frase, não a sílaba.
- O ritmo é mais lento que o das outras referências do canal (mediana de 5,72 s por cena), mas quase nenhuma cena fica parada: a montagem de escala muda dentro da própria cena (rótulo, cartão, empilhamento).

## 3. Roteiro

**Pergunta central:** quão grandes são, de verdade, os seres mais enormes do universo, e por que eles são desse tamanho?

**Gancho:**
- **0-10 s:** a grade com os oito itens; depois dois modelos do jogo do mesmo tamanho na página branca ("assim são no jogo") e, em corte seco, a arte em que um deles é uma montanha atrás do outro ("assim são na história", 0:01-0:07). O contraste entre as duas versões é a promessa do vídeo.
- **10-30 s:** o número (25 m), uma ressalva que aumenta ("pode ser maior ainda por esta imagem"), uma comparação com um animal real (o dobro de um braquiossauro) e uma pergunta que abre o conto de origem ("então como foi criado?", 0:25).

**Tabela de puxões** (rehook, virada ou pagamento):
| Tempo | Puxão | Tipo |
|---|---|---|
| 0:01 | jogo contra história | contraste |
| 0:14 | 25 m, "pode ser ainda maior" | número e escalada |
| 0:20 | o dobro de um braquiossauro | comparação real |
| 0:25 | "então como foi criado?" | pergunta |
| 1:02 | "depois da trágica separação..." | virada |
| 1:26 | o colosso revelado | pagamento |
| 2:18 | "uma das coisas mais aterrorizantes" | abertura de item |
| 2:38 | "aviso: entramos na especulação" | ressalva |
| 2:46 | "não há limite" | escalada |
| 3:05 | "tão grande quanto Galio" | elo com item anterior |
| 3:13 | "maior que um planeta" | escalada |
| 3:31 | "excluindo as entidades cósmicas" | plantio (paga em 13:37) |
| 4:06 | "um único fragmento... é o Malphite" | revelação |
| 4:13 | página oficial como prova | prova |
| 4:27 | "ele é, na verdade, muito solitário" | virada emocional |
| 4:51 | apelidos de Taliyah | alívio |
| 6:18 | "retratado de formas diferentes" | contradição |
| 6:35 | "em vez de inconsistência..." | explicação |
| 7:01 | "ainda mais impressionante" | escalada |
| 7:56 | "pode não ser tão grande, mas..." | ressalva de abertura |
| 8:55 | "algo velho e antigo... tudo ficou preto" | suspense |
| 9:29 | "pode ser maior que os dois" | escalada |
| 9:37 | campo de futebol | comparação real |
| 11:20 | "infelizmente, é difícil dizer" | ressalva |
| 11:49 | "não sei se ainda vale" | ressalva de fonte |
| 12:13 | "do tamanho de uma cordilheira" | escalada |
| 12:43 | "curiosamente..." câmara escondida | especulação |
| 13:37 | menções honrosas, o maior de todos | pagamento do plantio |
| 14:50 | "porém, é só um pouco mais alto que um humano" | virada |
| 15:07 | comentários "quarto vídeo do Aatrox" | objeção do público |
| 15:32 | "é um cenário hipotético, não sei se conta" | ressalva de fonte |
| 15:38 | "isto, sim, é canônico" | prova |
| 15:54 | "alguém mais aparece nesta cena" | ponte |
| 16:30-17:05 | medição ao vivo com a Kai'Sa | clímax de método |
| 17:12 | "a lista não estava em ordem" | fecho |

São 35 puxões em cerca de 1.000 s de conteúdo (sem o patrocínio), **um a cada 28 s em média**. O intervalo encurta dentro dos itens com mais escala (Galio: 4 puxões nos primeiros 30 s) e fica longo nos mini-contos (Nautilus: de 8:10 a 8:55 sem rehook, segurado pelo suspense do próprio conto).

**Plantios e pagamentos:**
- "Excluindo as entidades cósmicas e Cho'Gath" (3:31) é pago no bloco de menções honrosas (13:37, "por isso não o pus na lista principal", 13:51, com a grade dos oito por cima).
- O tamanho de Galio (0:14) vira unidade em Cho'Gath (3:05).
- A regra dos deuses espíritos, que mudam de tamanho com a fé do povo (6:39), é cobrada em Anivia (10:35, "como os irmãos") e em Aurelion Sol (14:02, "como os deuses espíritos").
- Os Vigias que criaram Cho'Gath (2:25) voltam em Vel'Koz (11:06, "o primeiro nascido do Vazio que os Vigias criaram").
- Kayle e Morgana (0:56) voltam marcadas na arte do Aatrox (15:28). Taliyah (4:51) volta como régua ao lado de Rek'Sai (16:24). Ashe (6:22) volta em Anivia (10:46).
- A cena da estátua do Aatrox (15:38) serve de ponte para Rek'Sai, que aparece nela (15:54).

**Estrutura:** grade com os oito itens; oito itens principais de 67 a 137 s, sem ordem de tamanho (o próprio fecho admite isso); patrocínio no meio (5:09-6:10), com ponte verbal a partir da última frase do item; bloco de menções honrosas com quatro itens menores (de 44 a 76 s), introduzido pela grade que desliza para o título; o último item vira uma medição feita na tela; fecho curto (30 s) com a admissão, o pedido do próximo tema e o crédito a quem já fez o mesmo assunto.

**Tratamento das objeções:**
- Fonte contraditória: artes com tamanhos diferentes são explicadas por uma regra do universo (6:18-6:45).
- Fonte fraca: "é um cenário hipotético" (15:32), "a cinemática é de 12 anos atrás" (11:49), "a imagem não tem mais nada para comparar" (11:20).
- Pouca história: "aviso, entramos na especulação" (2:38).
- O público cansado do mesmo personagem: prints dos comentários (15:07).
- A própria conta: "não confiem nas minhas estimativas" (17:05).

**Clímax e fecho:** o clímax é de método, não de história: o narrador mede Rek'Sai na frente do público, com régua, ajuste, contagem e conta. O fecho volta ao começo (tamanho, ordem) e empurra para o próximo vídeo ("todos os campeões do menor ao maior?").

**Fórmula reutilizável (lista por tamanho com medição):**
1. Grade com todos os itens no primeiro quadro.
2. Gancho de contraste: a versão comum e a versão real, em dois cortes.
3. Por item:
   1. Nome e a afirmação de tamanho.
   2. A medida, com um número, e a prova (arte oficial, página oficial, wiki).
   3. Uma comparação com algo conhecido: um objeto real ou um item já visto.
   4. Uma pergunta que abre a origem.
   5. O mini-conto de por que ele é tão grande.
   6. O jogo contra a história.
   7. Uma ressalva honesta sobre a fonte.
   8. Um fato final de presente ou emoção.
4. Um elo com outro item a cada dois ou três.
5. Os excluídos de propósito viram bloco de menções honrosas, com o motivo da exclusão.
6. O último item tem a medição feita na tela, passo a passo.
7. Fecho que admite o critério, pede o próximo tema e credita quem já tratou o assunto.

## 4. Ponto forte: mostrar tamanho
Sem foco pedido, o que este vídeo faz melhor que os outros do canal é **tornar o tamanho visível**. As mecânicas, na ordem em que aparecem:

1. **Contraste jogo contra história no gancho** (0:01-0:07): dois modelos pequenos do jogo lado a lado na página branca e, em corte seco na palavra "this" de "this is them in the lore", a arte em que o mesmo par tem escalas absurdas. A tela faz a comparação antes de qualquer número.
2. **Medida escrita com seta de cota** (0:11-0:20; 9:32; 15:14; 16:30): seta vertical dupla branca com contorno e o número ao lado ("↕25m"), de cerca de 20% da altura, posta sobre o corpo do ser no slot em que ele está, na fala do número (15,39 s). Na página branca, a medida é texto grande ao lado do recorte ("~7 - 8 meters tall", "170 cm"). Para envergadura, uma linha horizontal sobre o contorno, com "137 meters" em cima; o contorno entra sozinho em 9:32.75 e a cota só aparece na fala do número ("137" em 9:36.19). A medida fica na tela enquanto a montagem continua mudando (a faixa do topo desce em 17,87 s e a seta "25m" continua visível embaixo).
3. **Comparação com objeto real** (0:20.62; 9:39.87): o braquiossauro entra como cartão de cerca de 57% da largura sobre a montagem, com "8-14 m tall" escrito no canto, na palavra que o nomeia; o campo de futebol entra sozinho na página branca, com "120 m" em cima e o nome embaixo.
4. **Contorno sobreposto ao objeto real na mesma escala** (cerca de 9:44-9:47): o contorno cinza das asas, que tinha aparecido sozinho com a linha "137 meters", é posto por cima do campo, maior que ele, na frase "ela é maior que isso" ("larger" em 9:46.05). Não há animação: são três cortes (contorno, campo e os dois juntos), cada um na sua frase.
5. **Personagem conhecido como unidade de medida** (16:30-17:05): Kai'Sa recortada com "170 cm" na página branca; o quadro da cinemática com 9 cópias pequenas dela empilhadas ao longo do corpo de Rek'Sai (na palavra "stack", 16:42.93); mais duas para a cauda (16:53.69); "1 Rek'Sai = ~11 Kai'Sa" com os dois recortes (16:57.28); "11 x 1.7 =" (16:59.08); o resultado "~19 meters" com o recorte (17:02.48) e, em 17:06, o mascote sobe pela borda de baixo e abraça o recorte em cerca de 0,25 s, sem overshoot. Cada passo da conta é um corte na palavra que ele escreve.
6. **Recorte que cresce em degraus** (5:02.65-5:09.73; 2:37.93): o modelo animado do jogo, no branco, passa de cerca de 30% para 45%, 90% e mais que a tela, um corte por palavra de crescimento ("grows", "armor", "however", "true"), com o pé sempre perto da base, como se a câmera recuasse. Em Cho'Gath, é um salto só, de cerca de 2,5 vezes, entre o fim de "larger" e "becomes" (2:37.4-2:37.9), seguido de um avanço lento que continua até o fim da cena (cerca de 10% a mais em 0,4 s).
7. **Figura pequena marcada como régua** (6:22 "Atreus" com seta curva branca; 11:57 "Lissandra" com seta curva; 15:28 "Kayle" e "Ryze" com elipses vermelhas à mão; 16:2x Kai'Sa e Taliyah com elipses vermelhas): a figura humana minúscula da arte é o que dá a escala, então ela ganha nome e marca. A arte entra limpa no corte e a marca entra depois, perto da fala do nome: a arte do Aatrox corta em 15:28.47 e as elipses vêm com "Rise" e "Kale" (15:33.1-15:33.7); o quadro de Rek'Sai corta em 16:19.05 e as elipses vêm com "Kaisa" e "Talia" (16:27.9-16:28.4); "Lissandra" entra por fade logo depois do corte de 11:57.00 e acompanha o movimento da câmera.
8. **Pan rápido até a figura pequena** (10:02.72): na palavra "you" de "você pode ver como os dragões são pequenos" (10:02.73), a câmera desce pela arte larga da ave até os seres no chão em cerca de 0,25 s, ainda assentando em 0,3 s, com desfoque de movimento.
9. **Itens anteriores como régua** (3:05.73, Galio e Cho'Gath em 1/2 + 1/2; 9:22.17, os três irmãos recortados juntos; 14:02.48, os espíritos ao lado de Aurelion Sol): o item já explicado vira a unidade do seguinte.
10. **Prova oficial com a frase marcada** (4:13.97, a página do campeão com o título sublinhado em vermelho e "3000 years old" escrito por cima; 12:31.30, o trecho da wiki com a frase marcada em azul): a fonte da medida aparece com a palavra exata em destaque.
11. **Mosaico de versões para a contradição** (6:18.60): quatro artes do mesmo ser em 2x2, cada uma com escala diferente, na frase "é retratado de formas diferentes"; depois o painel citado cresce até a tela cheia em cerca de 0,25 s (6:22.43).

Também estão presentes, já conhecidos do canal:
- A fila de capítulos em círculos, nas 9 viradas.
- O som de virada.
- A contração com entrada lateral (0:11.6).
- A faixa do topo (0:17.87).
- A página contínua com pan lateral (3:34.19).
- O painel viajante (6:22.43).
- O diálogo em dois círculos (4:54.95).
- O círculo citado sobre a arte (8:10.82, "scavenger").
- O detalhe em janela no canto (15:51).
- A pergunta curta com resposta imediata (0:25, gato com "how?").
- O beat de reação (ganso, gato, meme).
- O crédito da fonte (2:55.58, "r/leagueoflegends post by u/...").

## 5. Classificação dos achados

### Lacunas (não fazemos; entram)
| # | Achado | Decisão | Motivo |
|---|---|---|---|
| L1 | Medida escrita com seta de cota | Adotar | Converte o número dito em forma na tela. Serve para qualquer medida (altura, idade, distância). |
| L2 | Contorno sobreposto ao objeto real na mesma escala | Adotar | É a forma mais clara de mostrar "maior que isso". Precisa de escala correta, então é dado editável. |
| L3 | Personagem conhecido como unidade de medida | Adaptar | Uma vez por vídeo, no item que pede conta. Na referência é o clímax do vídeo. |
| L4 | Recorte que cresce em degraus | Adotar | Torna literal o verbo crescer. Difere de "Aproximação seca" por serem vários degraus presos às palavras. |
| L5 | Figura pequena marcada como régua | Adotar | Difere de "Rótulos e setas sobre o quadro de vídeo" pelo papel: a marca existe para dar a escala, em arte parada ou em vídeo. |
| L6 | Pan rápido até a figura pequena | Adotar | Complementa "Pan que revela a ameaça": aqui é rápido (0,25 s) e serve à escala, não ao suspense. |
| L7 | Prova oficial com a frase marcada | Adaptar | A página oficial entra como cartão, com a frase sublinhada ou marcada. Na referência, a wiki atravessa a tela como faixa, o que contrariaria "Sem tarja e sem imagem reduzida"; aqui ela vira cartão. |
| L8 | Gancho de contraste entre duas versões | Adotar | Abre o vídeo com a tese em dois cortes, antes de qualquer número. |
| L9 | Menções honrosas fora da grade | Adotar | Dá lugar ao que foi excluído sem quebrar a grade e paga o plantio da exclusão. |
| L10 | Mosaico de versões para a contradição | Adotar | Prova visual de que as fontes divergem, antes da explicação. |
| L11 | Ressalva sobre a fonte da medida | Adotar | Classificar cada prova (canônica, hipotética, antiga) dá credibilidade ao número. |
| L12 | Fórmula de lista por tamanho com medição | Adotar | É uma fórmula própria, diferente das listas por adjetivo, poder ou sofrimento. |

### Já temos (confirma ou refina)
| Item da lista | O que este vídeo acrescenta |
|---|---|
| Fila de capítulos em círculos | 9 viradas, incluindo a das menções honrosas, em que a grade desliza e cede lugar ao título (13:36). |
| Assobio reverso na virada de capítulo | Um evento de 0,98 s em todas as 9 viradas, a -17,5 dB na primeira. |
| Analogia de fora com imagem ao lado | Braquiossauro (0:20.62) e campo de futebol (9:39.87), sempre com a medida escrita. |
| Elo cruzado entre itens da lista | O item anterior vira régua do seguinte (3:05, 9:22, 14:02). |
| Contradição de fontes com prova e duas hipóteses | Ornn (6:18-6:45, uma explicação) e Bard (14:50-15:04, duas hipóteses). |
| Pergunta curta com resposta imediata | Gato com "how?" na pergunta de origem (0:25.33). |
| Objeção antecipada do público | Prints dos comentários na tela (15:07.65). |
| Beat de reação com mascote | Ganso próprio em 6 cenas, além de memes de terceiros. Entrada medida em 17:06.0: sobe pela borda de baixo e abraça o recorte do item em cerca de 0,25 s, sem tirar o número da tela. |
| Diálogo de interação em dois círculos | 4:54.95, com os círculos recortados do painel anterior. |
| Círculo citado sobre a arte | "scavenger" (8:10.82), "Earth Magic" translúcido (13:14). |
| Painel viajante | O painel do 2x2 cresce até a tela cheia (6:22.43). |
| Contração com entrada lateral, Faixa do topo, Página contínua com pan lateral | 0:11.6, 0:17.87 e 3:34.19, com os mesmos tempos das outras referências. |
| Detalhe em janela no canto | Uma arte já vista volta em janela grande no canto para comparar com a cena (15:51). |
| Aproximação seca | Corte do plano aberto da estátua para um recorte de cerca de 1,6 vezes do mesmo quadro (15:44.27); em Cho'Gath, o salto vem seguido de avanço lento contínuo (2:37.4-2:38.2). |
| Troca dentro da janela | O par Galio e Cho'Gath, emoldurado sobre três faixas de arte, troca para o planeta dentro da mesma moldura (3:05.7-3:12.8). || Crédito discreto da fonte na tela | Crédito do post de onde veio o print (2:55.58) e "art by ..." na ilustração (5:55). |
| Palavra-chave em vermelho na citação | 5 citações, sempre com 1 a 4 palavras em vermelho. |

### Conflitos
Nenhum conflito novo. O vídeo só reforça os que já esperam o Felipe:
- Música e SFX (Conflito 1 de PM4DC7FWjzI): mais um vídeo sem música, com leito a -41 dB, e com som só na virada de capítulo. Esse item já foi decidido; este vídeo só acrescenta o dado.
- Faixa escura sob a citação (Conflito 1 de ExPa35wsIHA): 4 citações em faixa escura (perto de 0:56, 6:53, 13:47, 14:34) e uma, a do Monólito, no slot branco sem faixa (3:43). A versão sem faixa existe e funciona.
- Memes de terceiros (Conflito 3 de Fp9rWZhfSRc): gato, homem perdido de filme, clipe de Volibear gritando.

## 6. Viabilidade
| Achado | Dados | Material | Ferramenta | Situação |
|---|---|---|---|---|
| L1 Medida com seta de cota | o número vem do roteiro; a posição da seta e o tamanho são campos editáveis | nenhum | peça de canvas (render direto) | viável |
| L2 Contorno sobreposto | escala de cada imagem (metros por pixel) em campo editável | contorno: gerar pelo recorte (borda do alfa) ou desenhar; objeto real de domínio público | canvas | a confirmar em teste (gerar contorno a partir do recorte) |
| L3 Personagem como unidade | altura da unidade, número de cópias e caminho no quadro, editáveis | recorte da unidade no acervo | canvas | viável; o caminho das cópias é manual, a confirmar em teste |
| L4 Cresce em degraus | palavras de crescimento e escala de cada degrau | recorte ou modelo sem fundo | canvas | viável |
| L5 Figura marcada | posição da figura (ponto de interesse) | nenhum | canvas (elipse à mão e seta) | viável; a detecção da figura não é automática, fica editável |
| L6 Pan rápido | ponto final do pan, editável | arte larga | canvas | viável |
| L7 Prova com frase marcada | trecho e posição da frase no print | print da página oficial ou da wiki, guardado no acervo com origem | canvas | a confirmar: captura automática da página |
| L8 a L12 | roteiro | arte e modelos do acervo | diretor (Opus) | viável |

## 7. O que não copiar
- A fonte manuscrita arredondada e o ganso, que são a identidade do canal da referência.
- O patrocínio e a ponte para ele ("YOU").
- Texto da wiki pequeno em faixa (12:31): ilegível no celular, com cerca de 2% da altura.
- A data em letra miúda sobre o quadrinho (1:56, "293 AN - 349 AN", cerca de 2% da altura): abaixo do mínimo do item "Tamanho".
- Prints de vídeos de outros criadores com números (17:23): usar só o crédito escrito, se for o caso.
- A ordem e o ritmo exatos da montagem de Galio (contração, seta, faixa, cartão, desmontagem): é a sequência que entrega a produção em série se repetida.

## 8. Limites
- **Medido:** cortes, durações, palavras, tempos das palavras, leito, eventos sonoros, batida e LUFS.
- **Julgado no olho:** porcentagem por tipo de cena (margem de alguns pontos), tamanhos em porcentagem da tela e duração dos movimentos (pela grade de 0,03 s das sequências). O instante em que entram o contorno sobre o campo, as elipses e a cota "137 meters" cai dentro de cenas longas, sem corte próprio: as sequências mostram que essas marcas não estão no corte, e o momento foi preso à palavra da transcrição ("larger" em 9:46.05, "Rise" e "Kale" em 15:33, "Kaisa" e "Talia" em 16:28, "137" em 9:36.19), sem quadro que prove o décimo exato.
- **Armadilha das folhas de cena:** o quadro "início" às vezes já mostra o que entra depois do corte (rótulo de "Lissandra", elipses do Aatrox, cópias da Kai'Sa). A primeira leitura tomou alguns desses como presentes no corte; a revisão corrigiu pelas sequências.
- **Não verificado:** o timbre e a identidade do som de virada (os rótulos do CLAP variam) e se algum dos "glitch" ou "bass_drop" é som de edição (não houve escuta dos `som/*.flac`). A emoção da voz também não foi verificada.
