# Análise — dPl10unTdSU

## 1. Cabeçalho
- **Título:** The Demons in League of Legends Lore Explained in 10 Minutes
- **Canal:** Navi (o mesmo de PM4DC7FWjzI, Fp9rWZhfSRc, ExPa35wsIHA e yTE1U3MzFkY)
- **Link:** https://www.youtube.com/watch?v=dPl10unTdSU
- **Duração:** 10:38 (638 s), 60 fps, 1920x1040, inglês, publicado em 24/08/2025.
- **Audiência:** 422.987 views contra 34.800 inscritos (lido em 16/12/2026): cerca de 12 vezes o tamanho do canal.
- **Foco pedido:** material visual apoiando o roteiro.
- **Fontes lidas:** as 18 folhas de cena (todas as 171 cenas); 39 folhas de sequência espalhadas de 0:00 a 10:32 (lista no fim de `notas_folhas_cena.md`); `tabela.txt` inteira; `transcricao.txt` inteira; `transcricao.json` (contagem de palavras e tempo de 25 palavras-chave); `eventos.json` (eventos e as 64 janelas de leito); `estado.json`. O `ocr.json` não tem campo de texto legível pelo método de busca usado e não foi aproveitado; o texto de tela foi lido nas folhas.

## 2. Números medidos
| Medida | Valor | Fonte |
|---|---|---|
| Cortes detectados | 170 (171 cenas), 2 transições suaves | tabela |
| Duração da cena | média 3,73 s, mediana 3,37 s | tabela |
| Cena mais longa | 15,67 s (9:45.82, a fome do último item) | tabela |
| Palavras | 1.456, cerca de 137 por minuto | transcricao.json |
| Frase | cerca de 15 palavras em média | transcrição, contagem no olho |
| Volume integrado | -19,7 LUFS | estado.json (ebur128) |
| Leito musical | 63 de 64 janelas com música tensa, de 16,4 a 25,1 dB abaixo da voz (cerca de -20 dB em média); a última janela (10:30) é silêncio | eventos.json |
| Corte a até 50 ms da batida | 23,5% contra 26,5% do acaso: nenhuma sincronia | tabela |
| Corte com SFX a até 150 ms | 4,1% contra 4,5% do acaso: nenhuma | tabela |
| Corte a até 150 ms de início de frase | 21,2% (56,5% de qualquer palavra, que não prova nada) | tabela |
| Rótulos do CLAP | bass_drop 84, vazamento_voz 33, musica 10, pop_clique 8, dinheiro 1 | tabela |
| Imagem contra o substantivo que ela mostra | mediana de 0,23 s antes; de 0,89 s antes a 0,29 s depois, em 12 casos medidos | cortes da tabela contra `transcricao.json` |

Leitura dos números:
- **O corte não segue batida nem som, e também não segue frase.** Só 21% dos cortes caem perto de um início de frase. O que os cortes seguem é o sintagma: em 12 palavras-chave medidas, o corte cai no artigo ou adjetivo que abre o grupo do substantivo ("a farm boy": corte em 51.88, "farm" em 52.16; "former life": 400.50 e 400.86; "except for joy": 405.78 e 405.96; "personal memories": 168.98 e 169.68; "even craft illusions": 170.85 e 171.74; "without a crown": 93.85 e 94.74). As duas exceções são rótulos postos depois do nome, quando o nome é a informação nova ("Swain" 0,29 s depois; "Tibbers" 0,15 s depois).
- **Há música, ao contrário dos outros quatro vídeos do canal.** Um leito tenso fica sob a voz do começo ao fim, a cerca de -20 dB, e alterna de 10 em 10 s entre cerca de -17 e -22 dB, o que sugere um laço musical de cerca de 20 s. A música não para nas viradas de item nem nas páginas brancas. Os 84 "bass_drop" (cerca de 8 por minuto) não coincidem com cortes; pelo leito constante, devem ser golpes da própria música. Não foram conferidos no áudio separado e não entram como técnica.
- **A batida não é confiável.** O BPM salta de 60 a 154 e a força fica entre 0,01 e 0,18.
- **Volume:** -19,7 LUFS, cerca de 5,7 dB abaixo do alvo comum do YouTube (-14). Não é referência para o nosso mixador.

Percentual do tempo por tipo de cena (contagem no olho nas 171 cenas, somando as durações da tabela):
| Tipo | Cenas | Tempo |
|---|---|---|
| Arte, cinemática ou quadro em tela cheia | 67 | cerca de 337 s (53%) |
| Página branca com um elemento (cartão com legenda, recorte, ícones, texto sozinho ou vazia) | 88 | cerca de 289 s (45%) |
| Grade de capítulos (8 viradas) | 16 | cerca de 12 s (2%) |

Dentro da página, cerca de 20 cenas (cerca de 12% de todas) usam material de fora do universo: pinturas clássicas, gravuras, diagramas, ícones de linha, fotos e vídeos virais.

## 3. Roteiro
**Pergunta central:** quais são os demônios de Runeterra, de que emoção cada um se alimenta e por onde cada um cruza a história dos campeões?

**Gancho:** não há introdução. No primeiro quadro está a grade com os oito itens e a voz diz o primeiro nome sozinho (0:00). Em 10 s: o epíteto ("demon of fear") e o grupo ("one of the ten primordial demons, also known as the ten kings"). Em 30 s: a definição abstrata (emoções que nasceram do mundo) fecha em "Fiddlesticks is fear itself" (0:33), com a equação na tela.

**Itens e tamanhos:** Fiddlesticks 0:00-1:40 (101 s), Raum 1:41-3:05 (85 s), Atakhan 3:05-4:27 (82 s), Tybaulk 4:27-5:49 (82 s), Ashlesh 5:49-6:50 (62 s), Evelynn 6:50-8:01 (71 s), Nocturne 8:01-9:13 (72 s), Tahm Kench 9:13-10:38 (85 s). O primeiro é o mais longo porque carrega a explicação do grupo.

**Puxões e pagamentos:**
| Tempo | Puxão | Pagamento |
|---|---|---|
| 0:08 | "also known as the ten kings" (selo na tela) | 1:13 o poema; 1:28 a especulação; 5:53 e 6:14 no quarto item |
| 0:36 | "initially thought to be a myth" | duas versões (0:40, 0:48), depois "until disappearances" (1:05) |
| 1:28 | "the one without a crown is..." | 1:35, o nome e "the most ancient and powerful" |
| 1:45 | Raum como fonte do poder de Swain | 2:55-3:05, Swain engana o demônio |
| 1:54 | "a reference to Raum in real demonology" | gravura na tela em 1:59 |
| 2:05 | "however this is not yet clear" | sem pagamento (ressalva honesta) |
| 2:19 | "No one knows where he came from" | sem pagamento (mistério assumido) |
| 2:26 | a Rosa Negra procura o poder do demônio | 4:11 o elmo chega a ela; 4:51 o frasco |
| 3:13 | "one of the two powerful demon beasts" (dois círculos) | 4:31 "the other of the two... along with Atakhan" |
| 3:30 | "Originally, it had no true form" | 3:37 o cheiro da guerra o leva ao acampamento |
| 4:23 | "in exchange for the demon's freedom" | sem pagamento (gancho para outro vídeo) |
| 4:28 | "also known as Tibbers" | a revelação do nome conhecido |
| 5:05 | "who is also Annie's mother" | 5:08-5:34, o curta da menina e do urso |
| 5:53 | "along with Fiddlesticks" | volta ao primeiro item |
| 7:03 | "That was the case until the Rune Wars" | 7:51, a mesma arte com o nome |
| 7:48 | "never felt a pleasure so great" | 7:53, o sonho de anarquia |
| 8:28 | "From this horror emerged..." | 8:36, "It became Nocturne" (o nome como fecho) |
| 9:37 | "This could also be a play on words" | 9:40, "a catfish both literally and metaphorically" |
| 10:15 | "His price is always hidden" | 10:18-10:38, os devorados e o afundamento |

São cerca de 25 puxões em 632 s de fala: um a cada cerca de 25 s.

**Estrutura:** lista pura de oito itens, sem atos. Cada item tem a mesma ordem: nome sozinho na grade → epíteto ("is the demon of X", "is the bringer of ruin", "is the River King") → grupo ou elo com outro item → origem (como nasceu, com uma virada "until" ou "originally") → aparência física (só em alguns) → um episódio com um campeão conhecido → estado atual ou ameaça. As objeções aparecem como ressalvas curtas ("however this is not yet clear", "people speculate").

**Clímax e fecho:** não há clímax; a tensão é a mesma do começo ao fim (o leito também). O fecho é a última frase do último item ("dragged beneath the tide") com o vídeo submarino, e a música some em 10:30. Não há resumo, pedido de comentário nem ponte para o próximo vídeo.

**Fórmula reutilizável (bestiário por emoção):**
1. Grade com todos os itens no primeiro quadro, sem introdução.
2. Por item: nome sozinho; epíteto em uma frase com a emoção ou o papel; elo com o grupo ou com outro item.
3. Origem como lenda: versões contadas como "uma história diz... outra diz...", depois o fato que tirou o ser do mito ("até que...") e a prova escrita (poema, registro) com especulação atribuída ("muitos acreditam").
4. A ligação com um campeão conhecido, contada como episódio curto e com o material oficial dele.
5. Fecho do item numa frase de ameaça presente.
6. Itens com elos plantados entre si (o mesmo grupo, a mesma organização, o par de feras), cobrados sem anúncio.

## 4. Ponto forte: material visual apoiando o roteiro
O vídeo tem um princípio só: **cada sintagma com imagem possível ganha a sua imagem, e a legenda é o próprio sintagma**. A seguir, as mecânicas, com o que é preciso para reproduzi-las.

1. **Imagem no começo do sintagma.** O corte cai no artigo ou adjetivo que abre o grupo do substantivo, cerca de 0,2 s antes da palavra (mediana medida de 0,23 s); a legenda entra no mesmo quadro que a imagem. Quando a informação nova é o nome próprio, o rótulo vem logo depois do nome (0,15 a 0,3 s).
2. **Página branca com um elemento e a legenda falada.** Elemento centralizado de 30% a 70% da largura, legenda de uma a quatro palavras embaixo, cerca de 4% a 5% da altura, sem moldura nem sombra, ícone do item no canto e nome do item no alto. A página alterna com tela cheia quase a cada corte (88 e 67 cenas).
3. **Ilustração de fora para a palavra abstrata.** O que o universo não tem em imagem vem do mundo real: roda das emoções em "fundamental emotions" (0:11.97), pinturas clássicas em "farm boy" e "bad harvest" (0:51.88, 0:53.48), coroa pintada em "without a crown" (1:33.85), gravura de demonologia em "real demonology" (1:59.38), mandala em "collective unconscious" (8:23.47), caixa de lembranças em "former life" (6:40.50).
4. **Trocadilho visual.** Programa de mitos em "myth" (1:05.80), papagaio em "voice", desenho de telepata em "memories", gato e moeda em "craft illusions" (2:48.32-2:52.82, três cortes seguidos, um por verbo), emoji proibido em "except for joy" (6:45.78).
5. **Ícones de linha para pares de conceitos.** Dois ícones pretos de traço fino com a palavra embaixo, um por palavra dita ("tales", "stories" em 1:00.72; "Memories", "Emotions" em 2:40.20). Variante: o recorte do sujeito cai por cima dos dois ícones quando a frase diz que as histórias são sobre ele (1:05.6).
6. **Termo e imagem lado a lado.** Palavra à esquerda, imagem à direita, para definição de grupo: "Primordial" e o manuscrito (0:04.35), "10 Kings" e o selo (0:08.38), "myth" e a arte (0:35.93). O texto pode nascer grande e centralizado e, no corte seguinte, ficar menor à esquerda para a imagem entrar à direita (5:55.75 → 5:57.03).
7. **Equação.** O recorte do sujeito desliza para a esquerda e encolhe em cerca de 0,45 s, e "= fear" surge à direita cerca de 0,6 s antes de "fear" (0:32.72-0:33.15).
8. **O mesmo painel para o mesmo conceito.** O selo "10 Kings" volta igual quatro vezes (0:08, 1:15, 5:58, 6:17), o manuscrito três (0:04, 1:31, 5:57), a roda das emoções duas (0:12, 6:43), a Rosa Negra duas (2:26, 4:11). A arte da guerra aparece sem legenda em 7:04 e volta com "The Rune Wars" em 7:51.
9. **Várias formas para o que não tem forma.** Folha de estudos com versões numeradas percorrida pela câmera em "had no true form" (3:30.83, 6,65 s); partículas abstratas em tela cheia em "she, or it" (6:54.62); livro com "different face & name" (9:25.22).
10. **Pan que revela a ameaça.** A câmera anda devagar por uma arte e só no fim mostra o perigo: olhos vermelhos nos galhos (0:16.97-0:25.42) e a sombra ao lado da moça que dorme (8:38.93-8:47.63).
11. **Par de imagens opostas.** "memories, hopes and dreams" em pintura muito colorida e "fears and darkness" em preto e branco, em cortes seguidos (8:12.35, 8:15.88); a forma sedutora e a forma real em dois cortes (7:34.92, 7:39.67).
12. **Recorte com epíteto na abertura do item.** Depois da grade, o primeiro cartão é o próprio demônio, sem fundo ou em arte, com o epíteto embaixo ("demon of secrets", "Bringer of Ruin", "The Lord of Joy", "The Demon of Agony", "The River King").
13. **Material oficial contado quadro a quadro.** Quadrinho em movimento na janela, com as onomatopeias do próprio quadrinho e a legenda do vídeo no verbo da frase ("Bind it to Khatash-Li's helmet", "Enslaved Atakhan", 3:37-4:07); o curta em giz contando a história da mãe e do urso, um plano por frase (5:00-5:26); dois cortes de 0,52 e 0,33 s em "summon Atakan" (4:16.22).
14. **Rótulo sobre a arte no nome.** "Swain" em branco, sem caixa, sobre a cabeça do personagem 0,29 s depois do nome, durante uma aproximação (1:48.97).

## 5. Classificação dos achados
### Lacunas (não fazemos; entram)
| # | Achado | Decisão | Motivo |
|---|---|---|---|
| L1 | Imagem no começo do sintagma (mecânica 1) | Adotar | Dá regra medida para o diretor posicionar cada imagem pela palavra, coerente com a linha do tempo presa às palavras do roteiro. |
| L2 | Ilustração de fora para a palavra abstrata (3) | Adaptar | Resolve conceito sem arte oficial; usar domínio público ou material livre, nunca foto de pessoa real reconhecível sem direito. |
| L3 | Trocadilho visual (4) | Adaptar, com conflito | Ver Conflito 2. |
| L4 | Ícones de linha para conceitos (5) | Adotar | Barato, sai do núcleo como peça de tela, e funciona em qualquer canal. |
| L5 | Termo e imagem lado a lado (6) | Adotar | Definição de grupo com prova ao lado. |
| L6 | Várias formas para o que não tem forma (9) | Adotar | O roteiro dirige a escolha, como pede o CLAUDE.md. |
| L7 | Pan que revela a ameaça (10) | Adotar | Movimento com função, não decorativo. |
| L8 | Par de imagens opostas (11) | Adotar | Frase com contraste pede contraste de cor. |
| L9 | Recorte com epíteto na abertura do item (12) | Adotar | Fixa o item na memória logo após a grade. |
| L10 | Quadrinho quadro a quadro na janela (13) | Adotar | Estende a mineração de cinemática a quadrinhos oficiais. |
| L11 | Fórmula de bestiário por emoção (seção 3) | Adotar | Formato de lista diferente das fórmulas já propostas. |
| L12 | Do mito à aparição (seção 3, passo 3) | Adotar | Sequência de roteiro para origem lendária. |
| L13 | Origem real do nome (1:54, 9:37) | Adotar | Puxão curto e com prova visual. |

### Já temos (confirma ou refina)
- **Fila de capítulos em círculos:** confirma a grade no primeiro quadro e em cada virada (8 viradas, uma a cada cerca de 79 s). Refina: aqui não há deslize lateral; a grade fica parada 0,37 s e aproxima em 1,0 a 1,1 s até o círculo do próximo item enquanto o nome é dito (1:40.90-1:42.30).
- **Cabeçalho corrido do capítulo:** confirma, com o ícone do item no canto superior esquerdo. O cabeçalho tem cerca de 3% da altura, pequeno como na outra referência.
- **Cartão com legenda na página branca:** confirma, com 45% do tempo e legenda igual ao sintagma ouvido. O conflito já registrado com "Sem tarja e sem imagem reduzida" continua (ver Conflito 1).
- **Ícone recorrente:** confirma com o selo, o manuscrito, a roda das emoções e a Rosa Negra.
- **Slot vazio preenchido na palavra:** confirma (2:40.20, 4:28.43, 7:48.60), mas aqui a página fica inteira vazia por até 2,67 s (1:28.70), o que parece erro de montagem.
- **Soma de figuras com sinal:** confirma com "= fear".
- **Cinemática minerada plano a plano** e **Golpe da cinemática no verbo:** confirmam (curta em giz; cortes de 0,52 e 0,33 s em "summon").
- **Rótulos e setas sobre o quadro de vídeo:** confirma com o nome "Swain".
- **Elo cruzado entre itens da lista:** confirma (o par de feras em 3:13 e 4:31; os dez reis em 5:53).
- **Movimento interno lento:** este vídeo não confirma: só 7 de 171 cenas se movem. Não muda o item.

### Conflitos (para o Felipe; nada decidido aqui)
1. **Imagem reduzida com margem branca e faixa sob a citação.** O vídeo usa cartão reduzido na página em 45% do tempo e põe o poema numa faixa escura translúcida (1:17.20). Reforça o Conflito 1 de Fp9rWZhfSRc (imagem reduzida com margem branca) e o Conflito 1 de ExPa35wsIHA (faixa sob a citação), contra o item adotado "Sem tarja e sem imagem reduzida".
2. **Memes e fotos virais.** O trocadilho visual usa material de terceiros (programa de TV, vídeos de animais, desenho conhecido, emoji). Reforça o Conflito 3 de Fp9rWZhfSRc (memes e tom). A proposta "Trocadilho visual da palavra" vai adaptada (imagem própria ou livre), mas a decisão sobre tom é do Felipe.
3. **Música sob a voz.** Este é o primeiro vídeo do canal com leito musical constante (cerca de -20 dB, inclusive nas páginas brancas e viradas), e continua sem SFX nos cortes. É dado novo para o Conflito 1 de PM4DC7FWjzI, que pergunta exatamente se a música fica sob a voz nos trechos de página.

## 6. O que não copiar
- Página inteira vazia por 2 s ou mais (1:28.70, 4:28.43): o vazio só serve se o painel chegar logo.
- Clipe usado até o quadro preto final dentro da janela (7:19-7:25).
- Vídeo escuro e borrado, quase ilegível (1:07.47, 2:36.58).
- Texto de data com cerca de 2,5% da altura (8:56.30): ilegível no celular; vale o item "Tamanho".
- Crédito de artista de terceiros visível no canto da arte (8:19.25) sem padrão de crédito.
- Fecho sem nenhuma chamada nem resumo: a última imagem é forte, mas o vídeo termina sem pedir nada.
- Fotos de pessoas reais conhecidas como piada visual.

## 7. Viabilidade
- **Imagem no começo do sintagma:** temos os tempos por palavra do Whisper e a linha do tempo presa às palavras; falta o diretor marcar o início do sintagma (artigo, adjetivo). A confirmar em teste.
- **Ícones de linha:** precisa de uma biblioteca de ícones livres no núcleo (peça de tela). A confirmar a licença.
- **Ilustração de fora:** precisa de busca em acervos de domínio público na busca do núcleo, com a mesma conferência e nota mínima. A confirmar em teste.
- **Pan que revela e folha de estudos percorrida:** render direto em canvas com o ponto de interesse já previsto; a posição final da câmera precisa ser campo editável.
- **Quadrinho quadro a quadro:** depende de achar o quadrinho oficial no acervo e recortar painel por painel; recorte por painel a confirmar.
- **Termo e imagem lado a lado, equação, epíteto:** peças de texto simples, viáveis no render direto.

## 8. Limites
- **Medido:** cortes, durações, palavras, LUFS, leito, coincidência com batida e SFX, 12 distâncias entre corte e palavra.
- **Julgado no olho:** tipos de cena e percentuais por tipo, tamanhos na tela, duração do deslize em "= fear" (cerca de 0,45 s), aproximação da grade (cerca de 1,0 s), sentido das panorâmicas.
- **Não verificado:** os "bass_drop" no áudio separado; o timbre e a emoção da voz e da música; o momento exato em que algumas legendas entram dentro da cena (#69, #123, #135, #162), porque as sequências não cobrem todas.
