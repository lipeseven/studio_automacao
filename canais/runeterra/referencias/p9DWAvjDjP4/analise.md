# Análise — p9DWAvjDjP4

## 1. Cabeçalho
- **Título:** The Lore of Every LoL Music Band Explained
- **Canal:** Navi (o mesmo de PM4DC7FWjzI, Fp9rWZhfSRc, ExPa35wsIHA, yTE1U3MzFkY, dPl10unTdSU e VE07xZXDxkg)
- **Link:** https://www.youtube.com/watch?v=p9DWAvjDjP4
- **Duração:** 20:55 (1.255 s), 60 fps, 1920x1040, inglês, publicado em 08/10/2026.
- **Audiência:** 468.454 views contra 34.800 inscritos (lido em 16/12/2026): cerca de 13 vezes o tamanho do canal, em pouco mais de dois meses.
- **Foco pedido:** o uso de muitas imagens tiradas de vídeo, de fanarts e de cinemáticas; o vídeo é visto como "bem completo".
- **Fontes lidas:** as 30 folhas de cena (todas as 232 cenas); 41 folhas de sequência espalhadas de 0:00 a 20:42 (lista e leitura no fim de `notas_folhas_cena.md`); `tabela.txt` inteira; `transcricao.txt` inteira; `transcricao.json` (contagem de palavras); `eventos.json` (eventos de som e as 126 janelas de leito); `estado.json`. O `ocr.json` não foi usado; o texto de tela foi lido nas folhas.

## 2. Números medidos
| Medida | Valor | Fonte |
|---|---|---|
| Cortes detectados | 231 (232 cenas), 14 transições suaves | tabela |
| Duração da cena | média 5,41 s, mediana 5,04 s | tabela |
| Cena mais longa | 17,82 s (20:05.87, o conto lido sobre o livro e o mosaico dos deuses) | tabela |
| Palavras | 3.788 em cerca de 1.252 s de fala: cerca de 182 por minuto | transcricao.json |
| Frase | cerca de 230 finais de frase: cerca de 16 palavras por frase | transcricao.txt (contagem de pontos, aproximada) |
| Volume integrado | -17,5 LUFS | estado.json (ebur128) |
| Leito musical | as 126 janelas de 10 s ficam de 38 a 45 dB abaixo da voz; 119 rotuladas silêncio e 7 com rótulo fraco de música (confiança de 0,46 a 0,96) no mesmo nível | eventos.json |
| Corte a até 50 ms da batida | 13,9% contra 26,8% do acaso: abaixo do acaso; sem música, a batida não significa nada | tabela |
| Corte com SFX a até 150 ms | 10,4% contra 7,9% do acaso: quase igual ao acaso | tabela |
| Corte a até 150 ms de início de frase | 71,0% (88,7% de qualquer palavra, que não prova nada) | tabela |
| Rótulos do CLAP | vazamento_voz 334, bass_drop 117, beep_ui 87, glitch 80, música 14, dinheiro 8, reverso 4, pop_clique 4, whoosh 1, riser 1 | tabela |
| Corte do membro contra o nome dele | quando a frase começa pelo nome, o corte cai de 0,01 s depois a 0,06 s antes do nome (Akali 0:16.78, Echo 2:43.68, Heartsteel 13:34.45, Karthus 17:55.57, Olaf 18:56.62); quando começa por "o próximo membro é", o corte cai no começo da frase | tabela |
| Rótulo sobre o quadro de clipe contra a palavra | de 0,13 a 0,25 s depois da palavra (Placidium 5:39.68 contra 5:39.55; "MORE" 6:18.28 contra cerca de 6:18.05) | sequências contra tabela |

Leitura dos números:
- **Ritmo de fala alto, tela calma.** 182 palavras por minuto é o mais rápido dos vídeos do canal já analisados (VE07xZXDxkg tinha 166). A cena média de 5,4 s não é rápida, mas o detector subestima: nas caças aos detalhes o clipe roda dentro da mesma cena e as sobreposições trocam a cada frase (ver 4.2).
- **O corte segue a frase.** 71% dos cortes caem a até 150 ms de um início de frase. Em fala tão rápida isso é fraco como prova, mas a leitura das folhas confirma: a troca de tela é na frase, a troca de sobreposição é na oração.
- **Não há música.** O leito fica a cerca de -40 dB da voz do começo ao fim. É o quarto vídeo do canal sem música, contra um com música constante (dPl10unTdSU). Alimenta o Conflito 1 de PM4DC7FWjzI.
- **Um som só, na virada de capítulo.** As cinco viradas da grade (0:00.47, 6:40.81, 13:33.33, 16:24.74, 17:17.66) têm um som de 0,82 a 0,86 s a cerca de -18 dB da voz (o CLAP chama quatro de reverso e um de pop; deve ser o mesmo som). O único pico acima da voz é um whoosh de 0,22 s em 0:01.70, colado no primeiro corte (capa do álbum). Os outros cerca de 640 eventos não coincidem com nada visto nas 41 sequências e o corte com SFX não passa do acaso; pelo rótulo dominante devem ser picos da própria voz. Não foram conferidos no áudio separado.
- **Volume:** -17,5 LUFS, mais alto que VE07xZXDxkg (-22), ainda cerca de 3,5 dB abaixo do alvo comum do YouTube (-14).

Percentual do tempo por tipo de cena (classificação no olho das 232 cenas, somando as durações da tabela; a cena conta no tipo que domina):
| Tipo | Cenas | Tempo |
|---|---|---|
| Arte cheia, oficial ou fanart, com ou sem sobreposição | cerca de 95 | cerca de 560 s (45%) |
| Quadro de clipe ou cinemática, com ou sem sobreposição | cerca de 80 | cerca de 300 s (24%) |
| Página branca (grade, termo e recorte, cartões, citações) | cerca de 40 | cerca de 180 s (14%) |
| Foto de pessoa real em painel ao lado do personagem | cerca de 15 | cerca de 80 s (6%) |
| Print de plataforma ou documento | cerca de 12 | cerca de 70 s (6%) |
| Meme, mascote ou desenho de terceiros | cerca de 9 | cerca de 40 s (3%) |

Cerca de 45 cenas (1 em cada 5) usam fanart como peça principal.

## 3. Roteiro
**Pergunta central:** quem é cada integrante de cada banda do universo musical do jogo, e o que esse universo esconde?

**Gancho:** sem pergunta. Em 10 s: a premissa ("é um universo alternativo") e a lista das cinco bandas, que é a promessa de completude do título. Em 30 s: a citação que define o primeiro grupo (0:11), a fundadora (0:16) e o primeiro elo entre universos ("ela era, e ainda é, do K/DA", 0:19). O vídeo aposta no inventário completo, não no mistério; o mistério só aparece no fim.

**Capítulos e tamanhos:** True Damage 0:00-6:40 (400 s, dos quais 181 s de caça aos detalhes no clipe e 14 s de pedido de inscrição), K/DA 6:40-13:33 (413 s, com 89 s de caça aos detalhes), Heartsteel 13:33-16:24 (171 s), DJ Sona 16:24-17:17 (53 s), Pentakill 17:17-20:42 (205 s), fecho 20:42-20:55.

**Ficha de cada membro**, repetida cerca de 20 vezes, sempre na mesma ordem: papel na banda → passado antes do grupo → traço de personalidade com anedota → curiosidade com prova (produto, número, referência ao jogo) → quem dá a voz na vida real. A ficha dura de 20 a 60 s.

**Puxões e pagamentos:**
| Tempo | Puxão | Pagamento |
|---|---|---|
| 0:05 | a lista das cinco bandas | os cinco capítulos |
| 0:52 | "a identidade dos pais é desconhecida, talvez a gente descubra" | não pago (gancho de série) |
| 1:26 | a skin rara ("não pode mais ser obtida") | 1:50, ainda há um jeito de comprar |
| 2:06 | contrato com um produtor suspeito | 2:12, o produtor é o Thresh |
| 3:25 | "o clipe tem muitos easter eggs" | 3:29-6:26, a caça aos detalhes |
| 6:26 | "outro fato interessante" | o pedido de inscrição com o print do painel |
| 6:41 | "o grupo que dispensa apresentação" | 6:45-7:36, números de sucesso |
| 8:19 | "ela não sumiu só para descansar" | 8:25, ela fugiu das gravadoras |
| 10:19 | "o Karthus, do Pentakill, de quem vamos falar depois" | 17:55, o capítulo do Karthus |
| 10:34 | "namorados que desapareceram misteriosamente" | humor, sem pagamento |
| 11:08 | "é um mistério de onde ela vem" | 11:20, as quatro línguas e as duas teorias |
| 11:39 | "os clipes também têm easter eggs" | 11:45-13:08, segunda caça |
| 11:48 | o pôster da DJ Sona no metrô | 16:25, "de quem vimos referências", com a janela "Pop Stars MV" |
| 14:28 | a entrevista do lobo | 14:43-14:52, o guaxinim |
| 17:02 | "a história dela ainda é um mistério" | 17:07, ela é do Pentakill (e volta em 19:16) |
| 18:06 | "você pode achar que ele era metaleiro, mas..." | 18:09, recitador em funerais |
| 19:47 | "todos têm poderes sobrenaturais na música" | 19:52-20:31, não é metáfora: há deuses e um quarto deus oculto |

Intervalo médio entre os puxões principais: cerca de 70 s (17 em cerca de 1.250 s). Dentro dos capítulos, cada novo membro funciona como reinício a cada 20 a 60 s.

**Plantios e pagamentos visuais:** o pôster da DJ Sona (11:48) volta como janela no capítulo dela (16:25); o Karthus aparece em retrato ao lado da Evelynn (10:19) antes do capítulo dele; o logotipo "THE LINE" aparece em 3:52 e é reconhecido de novo em 5:02 e 6:13 ("a THE LINE de novo").

**Tratamento das objeções:** duas vezes a voz antecipa a leitura do público e a derruba: "você pode achar que..., mas" (18:06) e "à primeira vista pode parecer só um jeito criativo de dizer que são bons, porém pode ser literal" (19:52).

**Clímax e fecho:** o clímax é a reinterpretação: o exagero repetido em todo o capítulo (notas que afundam continentes, baixo que liquefaz areia) vira pista de uma mitologia própria do universo, revelada por um conto oficial citado pelo nome. O fecho recomenda ler o conto, pergunta se o público quer outros universos de skins (empurrão para o próximo vídeo) e agradece.

**Fórmula reutilizável:**
1. Premissa em uma frase e a lista completa do que vai ser coberto, mostrada na grade de capítulos.
2. Por grupo: identidade, números de sucesso com print como prova.
3. Por membro: papel, passado, traço com anedota, curiosidade provada, pessoa real por trás.
4. No meio de um grupo, troca de modo: caça aos detalhes numa cinemática, guiada pela posição na tela.
5. Elos cruzados entre grupos plantados cedo e cobrados no capítulo do outro.
6. Último grupo puxa o exagero recorrente para uma revelação que reinterpreta o vídeo.
7. Indicação da fonte oficial e pergunta sobre o próximo tema.

## 4. Ponto forte (o foco): imagens tiradas de vídeo, fanarts e cinemáticas
### 4.1 Como o material é escolhido
- **Cada tipo de material tem uma função.** A arte oficial apresenta o membro; a fanart encena a anedota pessoal que nenhuma arte oficial mostra (estúdio, selfie, sessão de fotos, quadro de investigação dos namorados desaparecidos em 10:34, batalha de rap em 9:33); o quadro de clipe prova o que a fala diz que está no clipe; a foto real prova a ligação com o mundo real (dubladora, desfile, marca); o print prova o número.
- **A fanart encena a frase literalmente.** "Namorados que desapareceram misteriosamente" → fanart de quadro de investigação com fotos e notas (10:34.43); "descoberta numa batalha de rap" → fanart de batalha com plateia (9:28-9:37); "o Lucian a ajudou" → fanart dela ao celular com rótulo "Lucian" e seta para a tela (2:25). A fanart nunca é decoração genérica.
- **Crédito na tela.** A assinatura do artista fica visível na fanart (0:16.78) e o vídeo de terceiros leva crédito escrito no canto ("video: SkinSpotlights", 16:53.95).

### 4.2 Mecânicas com o clipe e a cinemática
1. **A caça aos detalhes com o clipe rodando.** O clipe passa em tempo real e na ordem dele por 3 minutos (3:29-6:26). A narração guia o olho pela posição ("no canto inferior direito", "à esquerda", "no meio", "um pouco mais atrás", "ainda mais atrás", "na extrema esquerda") e cada detalhe ganha uma sobreposição. Ela entra por fade de cerca de 0,1 s quando o detalhe está no quadro e sai por fade de cerca de 0,3 s quando a câmera do clipe já vai embora (3:44.80-3:45.00; 3:58.52-3:58.82; 4:09.02-4:09.25). O clipe nunca é congelado.
2. **Insígnia oficial sobre o detalhe.** Em vez de só apontar o letreiro borrado, a versão limpa do emblema entra perto dele: o brasão da casa com a personagem em recorte (3:31.38), o logotipo do estúdio (3:52.88), o nome do jogo novo trocando a palavra "Fight" escrita no quadro (4:26.97 e depois cerca de 4:32), os brasões de região (5:18 e 5:48).
3. **Texto do quadro reescrito no lugar.** O texto pequeno do cenário é reescrito grande, na mesma posição, por fade de cerca de 0,2 s: "Placidium Square Garden" sobre o degrau (5:39.68), "102709" e depois "10.27.09" com o cartão da data de lançamento (3:44.77-3:52.88), "MORE" no degrau (6:18.28), que troca uma letra para "MOVE" na dúvida da narração (6:24).
4. **Referência com seta curva.** Uma imagem de referência em janela (sem moldura) e uma seta branca curva até o ponto do quadro: a Yuumi do neon (3:58.65), o telão do Ekko (4:05.72), a Senna minúscula no topo da arma gigante (4:45.38), o pôster RISE (11:57.68). Quando o detalhe é pequeno demais, um círculo vermelho à mão (5:02.05, 11:53.05).
5. **Rótulos que se acumulam no mesmo plano.** No quarto do clipe MORE, três rótulos com seta entram um por frase e ficam (12:59-13:08).
6. **O mesmo plano aceso e apagado.** O clipe tem a mesma cena com e sem luz; o editor corta da acesa para a apagada (9:13.02-9:13.05) e usa a apagada como fundo das citações.
7. **A cinemática citada vira card.** Quando a fala nomeia o clipe, o card de vídeo dele (miniatura, título, duração, views) aparece no branco (3:25.05, 6:54.55, 11:40.40).

### 4.3 Mecânicas com fotos e objetos reais
1. **Produto real ligado por seta.** A splash fica de fundo; a cada item nomeado, um cartão branco de loja (foto, nome, preço) entra num lado e uma seta curva vai até o item na arte (bolsa 1:19.15, botas 1:21.30, brinco 1:22.88). Antes, um trio: recorte da splash, modelo do jogo e a foto real do desfile no meio (1:12.22).
2. **Pessoa real ao lado do personagem.** Recorte ou arte do personagem num lado, foto da pessoa real no outro, nome manuscrito embaixo da foto (8:32.08, 10:40.82, 11:29.80, 13:08.68). Em 0:28.38 a foto real fica dentro da cena de fanart.
3. **Print da plataforma como prova.** O número dito aparece no print da plataforma: views no card do YouTube (6:54.55), posição na parada (6:58.97), ouvintes mensais (7:28.28), seguidores (13:26.90), visualizações por faixa (17:38.13).

### 4.4 Mecânicas de página
1. **Fileira nome a nome.** Na lista dos membros, a página limpa e uma tira vertical de rosto (cerca de 19% da largura) entra por nome, encostada à anterior (13:50.68-13:53.85); no Pentakill, ícones quadrados entram por nome e o sexto, que entrou depois na banda, fica numa segunda linha (17:45-17:55).
2. **Diálogo de entrevista em páginas.** A pergunta e a resposta da entrevista viram páginas alternadas, com o trecho que vira piada em vermelho (14:28-14:52), ou entram uma depois da outra no mesmo quadro, com o nome de quem fala em cor (10:02.38 e 10:08.7).
3. **Citações que se acumulam.** Três elogios de três integrantes entram um por frase sobre o mesmo fundo escuro (9:13-9:28).

## 5. Classificação dos achados

### Lacunas (não fazemos)
| # | Achado | Decisão | Motivo |
|---|---|---|---|
| L1 | Sobreposição que vive enquanto o detalhe está no quadro do clipe | Adotar (refina "Rótulos e setas sobre o quadro de vídeo") | É a mecânica central do foco; permite usar cinemática rodando sem congelar |
| L2 | Insígnia oficial sobre o detalhe | Adotar | Troca o "olha ali, borrado" pela versão legível; o acervo tem brasões e logotipos |
| L3 | Texto do quadro reescrito no lugar | Adotar | Lê para o espectador o texto pequeno da cena; barato de fazer |
| L4 | Produto ou objeto real ligado por seta | Adaptar | Serve para armas e objetos lendários com equivalente real ou para skins de colaboração; no lore puro aparece menos |
| L5 | Pessoa real ao lado do personagem | Adaptar | Para dubladores, artistas de conceito e escritores dos contos; nunca para assunto de lore puro |
| L6 | Print da plataforma como prova do número | Adotar | Dá prova ao número dito; o mesmo princípio do documento |
| L7 | Fanart que encena a frase | Adotar | Responde direto ao foco; cobre a vida pessoal que a arte oficial não tem |
| L8 | Crédito discreto da fanart e do vídeo de terceiros | Adotar | O resumo da publicação já guarda créditos; a tela também deve mostrar |
| L9 | Fórmula de universo paralelo por grupos e membros | Adotar | Fórmula nova para vídeos de universo de skins ou de facções |
| L10 | Caça aos detalhes como troca de modo | Adotar | Quebra a repetição da ficha de membro com um bloco de outra natureza |
| L11 | Mistério final que reinterpreta o vídeo | Adotar | Clímax forte sem precisar de gancho no começo |

### Já temos (confirma ou refina)
| Item já existente | O que este vídeo acrescenta |
|---|---|
| Fila de capítulos em círculos | Abre o vídeo com zoom de cerca de 2x no primeiro círculo em 1,1 s; nas viradas, a grade corre em cerca de 1,1 s (6:40.62-6:41.70) |
| Assobio reverso na virada de capítulo | Cinco viradas, todas com som de 0,82 a 0,86 s a cerca de -18 dB |
| Rótulos e setas sobre o quadro de vídeo | Rótulo com o clipe rodando, entrada de 0,1 s e saída de 0,3 s junto com a câmera do clipe; círculo vermelho à mão para detalhe pequeno |
| Cinemática citada pelo nome | O card de vídeo (miniatura, título, views) no branco quando o clipe é nomeado |
| Cinemática minerada plano a plano | Uma caça inteira guiada pela posição na tela, seguindo a ordem do clipe |
| Fileira montada nome a nome | Tiras verticais de rosto; o membro tardio entra numa segunda linha |
| Palavra-chave em vermelho na citação | O vermelho marca exatamente as palavras que a narração repete (0:11.23, 10:54.03, 14:35) |
| Texto que se acumula | Três citações de três pessoas entram uma por frase (9:13-9:28) |
| Diálogo resumido em texto de tela | Entrevista em páginas alternadas, com o nome de quem fala em cor |
| Troca de estado no mesmo quadro | O mesmo plano do clipe aceso e apagado; o rótulo "MORE" que troca uma letra |
| Detalhe em janela no canto | O vilão em janela no canto (2:10), a máscara (6:01), a janela "Pop Stars MV" (16:25) |
| Elo cruzado entre itens da lista | O pôster visto no clipe de um grupo vira a abertura de outro capítulo |
| Promessa de cobrança adiante | "de quem vamos falar depois" (10:25) pago em 17:55 |
| Objeção antecipada do público | Duas vezes (18:06 e 19:52) |
| Resumo montado com painéis já vistos | As artes já vistas voltam em mosaico deslizando da esquerda em cerca de 0,3 s (19:47) |
| Página que fica transparente | Variante: o recorte e o nome ficam e o branco some, revelando a fanart do mesmo assunto (0:45.32-0:45.77) |
| Termo e imagem lado a lado | "Thresh Records" (2:11.87), "The 4 String Fanatic" (19:37.57), "Olaf" (18:56.62) |
| Página contínua com pan lateral | A página corre para a esquerda e o print entra pela direita em cerca de 0,25 s (1:35.02) |

### Conflitos (levar ao Felipe, sem decidir)
1. **Sem música (Conflito 1 de PM4DC7FWjzI).** Quarto vídeo do canal sem música; só a virada de capítulo leva som. O dado entra no item pendente; a decisão continua do Felipe.
2. **Memes e desenhos de terceiros (Conflito 3 de Fp9rWZhfSRc).** O pedido de inscrição usa um ganso desenhado de terceiros reagindo (6:18-6:40); há quadrinho de meme (18:12), meme "HUE" (18:44) e meme de série de TV no fim (20:42). Cerca de 3% do tempo, bem abaixo dos 23% de VE07xZXDxkg. Proposto só como reforço do item "Beat de reação com mascote", com mascote próprio.
3. **Faixa escura sob a citação (Conflito 1 de ExPa35wsIHA).** As citações de fonte escrita usam faixa escura embaixo (0:11.23, 8:19.45, 19:25.35). Não proposto de novo; reforça o conflito.
4. **Imagem reduzida com margem branca (Conflito 1 de Fp9rWZhfSRc) e fundo desfocado fora do luto (Conflito 2 de yTE1U3MzFkY).** Cartões e recortes no branco (1:27.92, 1:45.22, 8:32.08) e uma fanart reduzida sobre a própria cópia escurecida (7:45.52). Não proposto de novo; reforça os dois.

### Descartados
| Achado | Motivo |
|---|---|
| Três cortes escuros de 0,3 s com luz piscando antes de um número (7:27.40) | Uma ocorrência só; parece reaproveitar um efeito do próprio clipe; o som não foi conferido |
| Tela dividida na diagonal entre arte e foto (13:38.80) | Uma ocorrência; o item "Tela dividida de cinemática" já cobre a divisão; a diagonal fica como variação livre do diretor |
| Print com número diferente do falado (a voz diz 9,5%, a tela mostra 8,7%, 6:29) | Erro; a nossa prova precisa bater com a fala |
| Meme de série de TV no "THE END" (20:42) | Imagem de terceiros sem relação com o assunto |
| Pedido de inscrição no meio do vídeo | Decisão de canal, fora da análise de estilo |

## 6. Viabilidade
| Achado | Dados | Material | Ferramenta | Situação |
|---|---|---|---|---|
| L1 sobreposição presa ao detalhe | precisa do tempo em que o detalhe entra e sai do quadro | cinemáticas no acervo | o motor que compõe vídeo com camadas; tempos como campos editáveis | a confirmar em teste (detectar o intervalo do detalhe sem olhar quadro a quadro) |
| L2 insígnia oficial | nome do emblema | brasões e logotipos no acervo do canal | camada de imagem com fade | viável |
| L3 texto do quadro reescrito | posição e texto do letreiro | — | camada de texto com fade | viável; posição a confirmar em teste |
| L4 objeto real com seta | nome do objeto | foto real limpa (fundo branco) | seta curva como peça editável | a confirmar: precisa de busca de foto de produto |
| L5 pessoa real | nome do dublador ou artista | foto com licença de uso | página com dois painéis | a confirmar: direito de imagem |
| L6 print da plataforma | o número e a fonte | captura de tela | — | a confirmar: captura automática de página |
| L7 fanart que encena a frase | a anedota | fanarts etiquetadas por cena no acervo | busca do núcleo com conferência | a confirmar: etiqueta por conteúdo da cena, não só por personagem |
| L8 crédito | origem do arquivo | — | texto pequeno no canto | viável; o resumo já guarda a origem |
| L9 a L11 roteiro | — | — | diretor | viável |

## 7. Sincronia entre fala e tela
- **O que aparece em qual palavra.** Quando a frase começa pelo nome, a imagem do membro entra junto com o nome (de 0,06 s antes a 0,01 s depois). Quando começa por "o próximo membro é", a imagem entra no começo da frase, cerca de 1 s antes do nome. Na caça aos detalhes, o rótulo chega de 0,13 a 0,25 s depois da palavra que o nomeia: a palavra puxa o olho e o rótulo confirma.
- **Ilustra, prova ou contradiz?** A fanart ilustra; o quadro do clipe, o print e a foto real provam. Uma vez a tela contradiz por engano (6:29, 9,5% falado contra 8,7% na tela).
- **Quanto o quadro segura depois da frase.** As citações seguram de 5 a 15 s (0:11.23-0:16.78; 9:13.05-9:28.28). Os rótulos da caça somem com a câmera do clipe, não com a frase: duram o tempo em que o detalhe está visível (cerca de 2 a 6 s).
- **O que se acumula.** Os rótulos do quarto (12:59-13:08), as citações dos três elogios (9:13-9:28), as tiras dos membros (13:50-13:53), os ícones do Pentakill (17:45-17:55) e o cartão de data depois do número (3:44.77-3:52.88).

## 7.1 Som
- **Música:** nenhuma (ver 2).
- **SFX:** um som por virada de capítulo e um whoosh no primeiro corte; nada mais confirmado. Cerca de 0,3 som de desenho por minuto.
- **Voz:** rápida (182 palavras por minuto), sem pausas longas; os únicos respiros são as viradas de capítulo. Tom informativo e leve, com piadas curtas ("talvez diga só MOVE, não dá para saber", 6:24).
- **Fontes dentro do vídeo:** entrevistas e posts viram texto de tela (citação, diálogo); o áudio dos clipes nunca é usado, mesmo sendo um vídeo sobre música. Não verificado: timbre e emoção da voz.

## 8. O que não copiar
- Texto de tela pequeno demais: as citações em faixa (0:11.23) e as fichas oficiais com texto em chinês (13:57.72) ficam ilegíveis no celular.
- Número na tela diferente do número falado.
- Memes de terceiros e fotos sem relação com o assunto.
- A ordem fixa da ficha do membro, repetida cerca de 20 vezes; para nós, o diretor deve variar a ordem das batidas entre membros, conforme a regra de não repetir sequência.

## 9. Limites
- **Medido:** cortes, durações, palavras, leito, eventos de som, tempos de corte contra palavra (tabela), tempos de entrada e saída nas 41 sequências.
- **Julgado no olho:** tipo de cena e percentual do tempo, contagem de fanarts, função de cada material, origem provável das imagens (fanart contra oficial).
- **Não verificado:** os eventos de som no áudio separado; timbre e emoção da voz; se o ganso é desenho próprio ou de terceiros; licença das fanarts e fotos.
