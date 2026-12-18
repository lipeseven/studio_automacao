# Análise — BNsLO0pgnx4

## 1. Cabeçalho
- **Id:** BNsLO0pgnx4 (https://www.youtube.com/watch?v=BNsLO0pgnx4)
- **Título:** Every Couple in League of Legends Lore Explained in 33 Minutes
- **Canal:** Navi. **Publicado em:** 01/03/2026. **Idioma:** inglês.
- **Duração:** 33:40 (2.020 s), 1920x1040, 60 fps.
- **Audiência:** 673.484 views contra 34.800 inscritos (lido em 16/12/2026), cerca de 19 vezes o tamanho do canal.
- **Foco pedido:** nenhum em especial. A análise cobre roteiro, imagem e som por igual e dá peso ao que é próprio deste vídeo: o casal como unidade visual (dois parceiros sempre lado a lado), a escada de provas de cada romance, o uso de fontes muito variadas (quadrinho, série, jogo, site oficial, Reddit) e o gesto de troca dentro do slot, que domina o movimento do vídeo.
- **Fontes lidas:** `tabela.txt` (440 cenas, 439 cortes, 51 transições suaves), `transcricao.txt` e `transcricao.json` (5.668 palavras, 371 segmentos), `eventos.json` (968 eventos e 202 janelas de leito), `estado.json` (ficha e LUFS), as 50 folhas `cenas_*.jpg` sem exceção, 34 folhas de transição suave `seq_s*` lidas nesta passada (de 0:15 a 33:33) e 30 folhas de corte `seq_k*` lidas na passada anterior do mesmo dia (de 0:00 a 33:12); são 64 sequências ao todo, listadas em `notas_folhas_cena.md`. Não foi lido `ocr.json` à parte: o texto de tela foi lido nas folhas.

## 2. Números medidos
| Medida | Valor | Fonte |
|---|---|---|
| Cenas | 440 (439 cortes; 51 transições suaves de 0,2 a 0,77 s) | tabela |
| Duração média e mediana da cena | 4,59 s e 3,92 s | tabela |
| Palavras por minuto | cerca de 169 (5.668 palavras em 33,6 min de fala, de 0:00.40 a 33:38) | transcricao.json |
| Tamanho das frases | cerca de 330 finais de frase detectados, média perto de 17 palavras; a transcrição perde a pontuação em 22:56-23:30 | transcricao.txt |
| Volume integrado | -18,8 LUFS | estado.json (ebur128) |
| Leito musical contra a voz | "silêncio" em todas as 202 janelas, de -37,6 a -47,1 dB | eventos.json |
| Corte a até 50 ms da batida | 23,5% contra 27,3% do acaso | tabela |
| Corte a até 150 ms de SFX | 7,1% contra 6,9% do acaso | tabela |
| Corte a até 150 ms do início de frase | 51,3% (o script não calcula o acaso) | tabela |
| Corte a até 150 ms de qualquer palavra | 77,2% (não prova sincronia) | tabela |
| BPM a cada 30 s | de 60 a 177, força de 0,02 a 0,29 | tabela |
| Troca dentro do slot (gesto dominante) | 22 de 34 transições suaves vistas; de 0,16 a 0,35 s, mediana perto de 0,22 s; 19 por cima e 3 por baixo | folhas `seq_s*` |

**Duração dos capítulos** (das viradas da fila de círculos): Katarina e Garen 299 s; Ashe e Tryndamere 212 s; Viego e Isolde 198 s; Diana e Leona 170 s; Illaoi e Gangplank 85 s; Yasuo e Ahri 190 s; Graves e Twisted Fate 86 s; Vi e Caitlyn 157 s; Ekko e Jinx 117 s; Mel e Jayce 95 s; Jarvan e Shyvana 93 s; Xayah e Rakan 104 s; Kalista e Ledros 84 s; Senna e Lucian 55 s; Kai e Valmar 28 s; Lux e Ezreal 39 s; fecho 8 s. Média de 126 s. Os quatro primeiros somam 44% do vídeo, e os três últimos, juntos, cabem em 2 minutos.

**Tempo por tipo de cena** (classificação feita no olho pelas folhas, somando as durações da tabela por faixa; margem de alguns pontos):
| Tipo | Cenas | Tempo | % |
|---|---|---|---|
| Arte de jogo (splash, cartas, arte de evento) em 1 a 3 slots ou cheia | cerca de 170 | cerca de 830 s | cerca de 41% |
| Quadros de série e cinemática (Arcane, cinemáticas, animação 2D) | cerca de 120 | cerca de 560 s | cerca de 28% |
| Quadrinho, painel a painel | cerca de 65 | cerca de 330 s | cerca de 16% |
| Página branca com memes, emojis, emotes, renders e o gráfico | cerca de 35 | cerca de 120 s | cerca de 6% |
| Prints de site, mapa, documento, gravação de tela | cerca de 12 | cerca de 50 s | cerca de 2,5% |
| Fila de círculos | 32 | cerca de 38 s | cerca de 2% |
| Outros (fundo desfocado com texto, preto) | cerca de 6 | cerca de 90 s | cerca de 4% |

Memes, emojis e emotes aparecem em cerca de 30 cenas, uma a cada 67 s, menos que nas outras referências do canal (de 9% a 13% das cenas). As citações em faixa (cerca de 18) estão contadas dentro dos tipos de arte e de cinemática.

**Leitura:**
- Não há música sob a voz em nenhum momento: todas as 202 janelas dão "silêncio", com o leito a cerca de -41 dB. A batida medida é ruído (força quase sempre abaixo de 0,12), e o corte fica abaixo do acaso (23,5% contra 27,3%).
- Não há SFX de edição. Cortes com SFX: 7,1% contra 6,9% do acaso. Dos 968 eventos, 502 são "vazamento_voz" e 755 ficam a -23 dB ou menos da voz.
- O volume é o mais alto das referências do canal (-18,8 LUFS, contra -23,8 em 8NUL-nWqUHE), ainda cerca de 4 dB abaixo do alvo comum de plataforma.
- O ritmo é mais lento que o das outras referências (mediana de 3,92 s contra 2,67 s em 8NUL-nWqUHE): o vídeo conta histórias longas e segura mais cada quadro de série ou de quadrinho. O que mantém a tela viva entre os cortes é a troca dentro do slot: a cena dura 4 s, mas metade dela muda no meio.
- "Corte detectado não é cena" pesa aqui: a rolagem da página de campeões (0:55-0:58) deu 7 cortes, e a tomada única da adaga em câmera lenta (9:38-9:50) deu 11. Descontando esses e outros casos parecidos vistos nas folhas, o vídeo tem cerca de 415 cenas de verdade. No sentido oposto, as trocas dentro do slot não contam como corte, e só parte delas aparece como transição suave.

## 3. Roteiro

**Pergunta central:** quais são os casais da história do jogo e quanto de cada romance é oficial?

**Gancho:**
- **0-10 s:** a grade com os 16 casais no primeiro quadro, aproximando até o primeiro par em 0,25 s; o nome do casal dito duas vezes ("Garen and Katarina, Garen and Katarina have..."); a classificação do item ("um dos romances mais românticos"); e a analogia de fora ("a história clássica do amor proibido entre duas pessoas de lados opostos"), com a pintura clássica ao lado.
- **10-30 s:** o retrato do primeiro parceiro (origem, família, por que é assassina), sem introdução nem promessa do vídeo. A promessa é o título ("todos os casais em 33 minutos"), cumprida pela grade no primeiro quadro.

**Tabela de puxões** (amostra; o vídeo tem cerca de 45 puxões contando as 16 viradas, um a cada 45 s em média):
| Tempo | Puxão | Tipo |
|---|---|---|
| 0:00 | grade com os 16 casais | promessa visual |
| 0:50 | "e é assim que ela conheceu Garen" | plantio |
| 1:17 | "dá para ver como isso pode ser um problema" | tensão |
| 1:28 | "vamos voltar um pouco" | volta no tempo |
| 3:29 | "e no que ela pensou? Sim, nele" | pergunta curta com resposta |
| 3:40 | "então eles não são um casal? Bem, sim e não" | objeção antecipada |
| 4:46 | "não é dito, mas é fortemente sugerido" | veredito com ressalva |
| 4:59 | Ashe e Tryndamere, "o primeiro casal casado da lista" | virada e categoria |
| 6:05 | "Tryndamere, por outro lado..." e "uma noite..." | retrato B e conto |
| 8:07 | "fora da história, eles são uma referência ao cofundador" | curiosidade real |
| 8:33 | Viego e Isolde, "uma das histórias de amor mais trágicas" | virada e categoria |
| 9:36 | "não demorou para tentarem matá-lo" | ameaça |
| 10:15 | "quando ela voltou, já era tarde" | virada |
| 10:40 | "mas ela voltaria como espectro" | virada |
| 11:18 | "e esse amor levou à Ruína" | consequência |
| 11:49 | Diana e Leona, abertura em poema | virada de registro |
| 13:42 | "era tudo um mal-entendido" | virada |
| 14:16 | "parecia que ia dizer não, mas disse 'ainda não'" | suspense curto |
| 14:34 | "se quiserem a história de como viraram aspectos, comentem" | pedido |
| 15:38 | "ou assim ela pensou" | virada |
| 17:10 | o pesadelo e o amante morto | revelação |
| 18:30 | "a história dele é parecida com a dela" | paralelo |
| 19:45 | "tiveram de fingir ser um casal" | virada |
| 20:24 | "não está em nenhum lugar da história, mas a Riot confirmou que são um casal" | prova oficial |
| 20:45 | "aviso de spoiler" | quebra |
| 22:18 | "essa dinâmica culminaria quando..." | clímax do item |
| 23:30 | "tudo mudou depois do incidente" | virada |
| 24:18 | "isso mudaria depois do universo alternativo" | virada |
| 25:10 | "se quiserem isso em mais detalhe, comentem" | pedido |
| 26:13 | "Mel, por outro lado, o usava" | contraste |
| 26:58 | "foi um grande erro" | ameaça |
| 27:55 | "nenhuma delas é ela" | revelação |
| 32:43 | "contei isso em dois vídeos meus" | ponte para o canal |
| 33:12 | o gráfico do Reddit e "em um deles, eles namoram" | fecho especulativo |

**Plantios e pagamentos:** o vídeo planta num capítulo e paga em outro, quase sempre sem avisar.
- A morte do rei de Demacia (0:33) paga no capítulo de Jarvan (28:14, "honrar o desejo do pai").
- Garen amigo de Jarvan (1:11) paga na conversa sobre casamento (27:48).
- A rebelião de Sylas e Lux (1:55) paga em Jarvan capturado (27:39) e no capítulo final de Lux.
- Kalista salvando Viego (9:40) paga no capítulo de Kalista e Ledros (30:55).
- Illaoi e Nagakabouros como prova no capítulo 1 (3:54) pagam no capítulo de Illaoi (14:39).
- O universo alternativo de Ekko (24:18) paga em Jayce (26:26, "depois da experiência no universo alternativo").

**Estrutura:** lista de 16 itens sem introdução nem conclusão, em ordem de peso: os casais mais contados primeiro, os mais rasos por último. Cada item é um mini-ato com o próprio clímax, e o vídeo não tem um clímax geral. O tratamento das objeções é explícito e honesto: o roteiro diz o tempo todo o grau de oficialidade ("casados", "primeiro casal oficial", "não é dito mas é sugerido", "não são um casal, mas"), e nunca vende como canônico o que é fã. A virada "X, por outro lado," abre o retrato do segundo parceiro em 9 itens (1:44, 2:50, 6:05, 13:31, 21:21, 24:07, 26:13, 28:14 e, como "by contrast", 29:07).

**Clímax e fecho:** o último item é o mais leve (um par que nem se conhece, popular entre os fãs) e termina numa especulação aberta sobre um gráfico de fãs ("quem sabe", 33:28). Depois vêm o agradecimento e a lista de membros. Não volta ao começo e não aponta um próximo vídeo; as pontes para outros vídeos ficam no meio (14:34, 25:10, 32:43).

**Fórmula reutilizável (lista de pares por status):**
1. Grade com todos os pares no primeiro quadro; em cada virada, o nome do par dito sozinho sobre a fila e repetido no começo da frase seguinte.
2. Primeira frase do item com a categoria do par (casados, oficial, trágico, opostos que se atraem, não oficial).
3. Retrato do parceiro A (origem, família, poder) e do parceiro B com a virada "já ele, por outro lado...".
4. O encontro, contado em ordem, com a fonte (quadrinho, série, conto, cinemática) mostrada.
5. A virada ou o obstáculo do romance.
6. A escada de provas, da mais fraca para a mais forte: falas do jogo, interações do jogo de cartas, nome do casal entre os fãs, quadrinho, confirmação da empresa.
7. Veredito com ressalva sobre o grau de oficialidade, e às vezes um gancho para frente ("quem sabe um dia", "comentem").
8. Itens encolhendo para o fim; o último é o mais leve e fecha em especulação.

## 4. Som
- **Música:** não existe. As 202 janelas de 10 s dão "silêncio" sob a voz, de -37,6 a -47,1 dB. O vídeo inteiro é voz sobre nada; o único "silêncio" que muda a sensação é o preto de pelo menos 0,23 s em 11:51.95, antes do poema.
- **SFX:** nenhum som de edição medido acima do acaso (7,1% dos cortes com SFX contra 6,9% do acaso). Só três eventos que não são voz passam de -20 dB: um "pop_clique" a -3,0 dB e 0,52 s em 4:59.98, durante a primeira caminhada da fila de círculos; um "beep_ui" a -4,8 dB em 19:11.96, sobre uma cinemática; e um "glitch" a -15 dB em 32:19.87. Em 9 das 15 viradas de capítulo há um evento de -21 a -26 dB perto do corte, baixo demais para afirmar que é um som de transição. Nenhum desses foi conferido no áudio separado.
- **Voz:** cerca de 169 palavras por minuto, frases médias de 17 palavras, tom de conversa. As pausas maiores ficam nas viradas de capítulo, onde a fila de círculos segura de 1,8 a 2,4 s com o nome do par.
- **Fontes dentro do vídeo:** nenhuma fala original toca. Diálogos do jogo, da série e do quadrinho entram só como texto: citação em faixa, troca de falas com o nome de quem fala, ou balão do próprio quadrinho.
- **Volume:** -18,8 LUFS integrados.

## 5. Sincronia entre fala e tela
- **O nome do item puxa a imagem.** O mosaico desfocado com "3 Tribes" entra no corte da palavra "three" (5:16.55, a palavra vem 0,11 s depois). Cada coluna entra no próprio nome, sobre o desfoque: "Winter's Claw" em 5:19.55, "Frostguard" em 5:22.9, "Avarosa" em 5:25.6. A tela prova a contagem e depois a desmonta na ordem da fala.
- **O adjetivo cai no retrato de quem ele descreve.** Em "Rakan is optimistic and easygoing", o close de Rakan desce no slot direito com o adjetivo preso, na palavra "optimistic" (29:00.80). "fierce & uncompromising" já está no slot de Xayah no corte de "Xayah, by contrast" (29:07.80). A tela ilustra, e as duas legendas ficam lado a lado até 29:17.
- **A resposta preenche o vazio.** Em "Caitlyn would ask Vi if she was still in this fight", a pergunta citada fica à esquerda com o slot da direita em branco (23:09.60). Em "to which Vi would reply", a resposta preenche esse slot (23:14.55). O vazio segura 4,95 s e só se resolve na palavra "reply".
- **O aviso vem na própria palavra.** "spoilers warning" com o emote de Caitlyn corta em "Spoilers" (20:47.85) e segura 3,43 s; o segundo aviso, com o emote de Jinx, entra no meio da frase "spoiler warning again" (#303).
- **A prova chega antes do nome.** O cartão "Rakkor" sobe no começo de "raised it as a member of the Rakor" (12:23.88), cerca de 2,5 s antes de a palavra ser dita. O print do conto entra em "In the Boys and Bambolini short story" (19:45.97), na mesma frase que cita a obra. As miniaturas do canal entram no corte de "I've explored... in two of my other videos" (32:43.05) e seguram 10,3 s.
- **A tomada segura a frase inteira.** A adaga em câmera lenta começa em "was" (9:38.22) e segura até 9:50, atravessando "Assassination" e "Kalista"; a tela acompanha o tempo do atentado em vez do ritmo da fala.
- **O que se acumula:** na dupla fixa, o parceiro que não está sendo falado fica parado enquanto o outro troca de imagem (Katarina "Noxus" segura de 0:13.58 a 0:27 enquanto o slot da esquerda troca quatro vezes). O que liga os dois entra por cima, na costura, e sai no corte seguinte.

## 6. Ponto forte

Sem foco pedido, o que o vídeo tem de mais próprio é tratar o casal como uma unidade visual, provar cada afirmação com a fonte certa e trocar a imagem sem trocar a página.

1. **A dupla fixa.** O casal ocupa 2 slots lado a lado, com o mesmo recorte e o rótulo de cada um, parceiro A à esquerda e B à direita, de preferência olhando para a costura (Katarina e Garen em 4:23; Jayce e Mel em 26:44). A dupla volta como "casa" sempre que a frase cita os dois (Tryndamere e Ashe voltam 6 vezes entre 7:21 e 8:11), e o que liga os dois entra na costura entre os slots: o círculo "bloodsworn pledge" (7:34.60) e a foto real do casal que inspirou os nomes (8:11.75), ambos secos e parados.
2. **A troca dentro do slot.** Num 2 slots, um lado fica parado e o outro recebe a imagem nova por cima, empurrando a antiga para fora pela base, em cerca de 0,22 s (de 0,16 a 0,35 s), desacelerando, sem overshoot, sem inclinação e sem sombra. O rótulo vem preso à imagem; quando o nome é dito um pouco depois, chega no fim (1:05.77, 7:28.80). O lado que muda é o do personagem de que a frase fala; o outro segura (0:20.33; 8:59.68; 23:41.35; 26:18.70).
3. **A fila de pares.** A fila de capítulos é feita de pares de círculos com "&" no nome. Na virada, ela fica 0,57 s no par anterior enquanto o primeiro nome é dito, anda até o par novo e segura cerca de 1,8 s enquanto o nome do par termina; o corte para o conteúdo cai na repetição do nome (4:59.10-5:01.53; igual em 8:31, 11:49, 14:39 e nas outras).
4. **A prova com a fala de cada lado.** As falas do jogo entram como citação sob o retrato de quem fala, e a cor da palavra-chave segue o personagem: "to him" em azul sob Katarina e "to her" em vermelho sob Garen (4:23.33); "silver's glow" em azul e "golden flame" em amarelo no poema de Diana e Leona (11:52); o nome do deus em verde (3:58, 14:56). Nas trocas de falas, cada fala fica no painel de quem fala (23:09-23:18) ou leva o nome antes ("Ahri: ... Yasuo: ...", 17:47).
5. **A fonte mostrada.** Cada afirmação aparece na própria fonte: quadrinho painel a painel (1:33-2:46), quadros da série (20:41-26:49), a tela do jogo com a caixa de diálogo (28:03), o print da página oficial do conto (19:45.97), a página oficial de campeões rolando (0:55), o gráfico do Reddit com o cartão do autor (33:12) e as miniaturas dos próprios vídeos quando o narrador os cita (32:43).
6. **O cartão de grupo.** Para um povo ou facção, um cartão branco com o nome e uma fileira de figuras recortadas sobe sobre a cena parada em cerca de 0,27 s (12:23.73-12:24.00).
7. **A contagem que se desmonta.** Um mosaico de povos vira o mesmo mosaico desfocado com "3 Tribes" grande no centro, e cada povo desce por cima do desfoque, uma coluna por nome, em 0,25 s cada (5:16.55-5:25.9).
8. **A tomada que segura a frase.** Na frase do atentado, uma só tomada de cinemática em câmera lenta da adaga cruzando a tela segura cerca de 12 s, com "Assassination" e "Kalista" entrando sobre ela; entra por um borrão horizontal de 0,1 s da pintura anterior (9:38.22).

## 7. Classificação dos achados

### Lacunas (não fazemos, entra)
- L1. Dupla fixa como âncora do par (casal ou par em conflito em 2 slots fixos que voltam, olhando para a costura, com o elo na costura).
- L2. Rolagem da lista oficial até o escolhido (uma lista longa rolando até o item da frase).
- L3. Cartão de grupo com figuras que sobe.
- L4. Troca de falas citada com o nome de quem fala, e a resposta que preenche o slot vazio.
- L5. Página da fonte quando a obra é citada.
- L6. Vitrine dos vídeos do canal na menção.
- L7. Aviso de spoiler com emote.
- L8. Emote do personagem como reação (emote oficial do jogo no lugar de meme de terceiro).
- L9. Câmera lenta que segura a frase.
- L10. Respiro preto antes do registro solene.
- L11. Roteiro: categoria na primeira frase do item; dois retratos com a virada "por outro lado"; escada de provas; pedido de comentário como fecho do item; último item leve com especulação aberta; fórmula de lista de pares por status.

### Já temos (confirma ou refina)
- "Empurrão vertical": refina com medida (0,16 a 0,35 s, mediana perto de 0,22 s), com a direção mais usada (por cima, 19 de 22) e com o rótulo preso à imagem. É o gesto mais frequente do vídeo.
- "Fila de capítulos em círculos": refina com pares, a fila parada no par anterior no primeiro nome e o nome dito duas vezes.
- "Palavra-chave em vermelho na citação": refina com a cor que segue o personagem quando dois falam na mesma tela.
- "Contagem sobre a imagem": refina com o mosaico desfocado sob o número e as partes que descem uma a uma sobre o desfoque.
- "Slot vazio preenchido na palavra": confirma em 6 casos, com o vazio branco, escuro ou desfocado, preenchido por cima (11:33, 14:46, 17:37, 23:14).
- "Contração com entrada lateral": refina com a citação que aparece em fusão no espaço que a arte abriu (18:45.0).
- "Par de imagens opostas": refina com adjetivos opostos escritos nos dois retratos, cada um preso à imagem de quem descreve (29:00.8 e 29:07.8).
- "Detalhe em janela no canto": confirma, com janela que entra deslizando (25:04, pela esquerda; 15:12.9, por baixo) e rótulo de detalhe escondido.
- "Crédito discreto da fonte na tela": refina com o cartão do autor do gráfico de fã, que entra com o corte e sai antes da aproximação.
- "Documento percorrido pela câmera": confirma com o gráfico do Reddit (33:12-33:28).
- "Pessoa real ao lado do personagem" e "Origem real do nome": confirmam (8:07-8:16).
- "Círculo na costura": confirma (7:34.60).
- "Rajada de cinemática em tela cheia": confirma (6 cortes de 0,3 a 0,8 s em 22:18-22:24), no verbo do clímax do item.
- "Analogia de fora com imagem ao lado": confirma (0:07.60 e 4:53), com a pintura emoldurada que cai sobre a página.
- "Quadrinho quadro a quadro na janela": confirma em escala maior (o encontro inteiro em quadrinho, 1:33-2:46).
- "Diálogo resumido em texto de tela": confirma (9:28.73 e 29:50.30).
- "Esteira": confirma (3:54.08, 17:47.77, 20:09.37).
- "Janela que cresce até a tela cheia": confirma (6:21.47, cerca de 0,2 s).
- "Objeção antecipada do público", "Pergunta curta com resposta imediata", "Veredito com ressalva", "Elo cruzado entre itens da lista": confirmam no roteiro.
- "Texto do quadro reescrito no lugar": confirma (balão "who tf are you", 1:45), mas o tom entra no Conflito 3 de Fp9rWZhfSRc.
- "Beat de reação com mascote": confirma, com a colagem de 5 reações montada em cerca de 0,15 s (14:22.22-14:22.35).

### Conflitos
Nenhum conflito novo. O vídeo reforça os que já esperam o Felipe:
- **Conflito 1 de PM4DC7FWjzI (música e SFX):** nenhuma música nas 202 janelas e nenhum SFX de edição acima do acaso, em 33 minutos.
- **Conflito 3 de Fp9rWZhfSRc (memes e tom):** cerca de 30 cenas com meme, emoji ou balão reescrito com palavrão abreviado.
- **Conflito 1 de ExPa35wsIHA (faixa sob a citação):** todas as cerca de 18 citações usam a faixa escura.
- **Conflito 2 de yTE1U3MzFkY (fundo desfocado fora do luto):** pelo menos 8 cenas com laterais desfocadas, nenhuma de luto.
- **Conflito 1 de Fp9rWZhfSRc (imagem reduzida com margem branca):** pelo menos 11 cenas; os slots brancos que esperam a palavra (11:30, 17:33, 23:09, 30:55) também mostram branco na tela, por alguns segundos.

## 8. Adotar, adaptar ou descartar
| Achado | Decisão | Motivo |
|---|---|---|
| Dupla fixa como âncora do par | Adotar | Dá ao par (casal, rivais, mestre e aprendiz) uma "casa" que o olho reconhece, e a costura vira o lugar natural do que liga os dois. |
| Empurrão vertical medido, com rótulo preso | Adotar (refina item existente) | É o gesto que mantém a tela viva com cenas de 4 s; agora há medida para reproduzir. |
| Fila de pares com nome dito duas vezes | Adotar (refina item existente) | Encaixa na capa em grade do canal; a fila parada no par anterior cobre o primeiro nome sem pressa. |
| Rolagem da lista oficial até o escolhido | Adaptar | Boa para "se há um campeão que..."; em vez de gravar a tela do site, rolar uma grade montada com o acervo, no render direto, terminando no item. |
| Cartão de grupo com figuras que sobe | Adotar | Resolve "o povo X" com uma imagem só; montável com recortes do acervo. |
| Cor da palavra-chave que segue o personagem | Adaptar (refina item existente) | Mantém o vermelho como padrão e usa a cor do personagem só quando há dois lados na mesma tela; sem a faixa escura (Conflito 1 de ExPa35wsIHA). |
| Troca de falas citada com o nome de quem fala, e a resposta no slot vazio | Adotar | Prova o diálogo sem tocar áudio e deixa claro quem disse o quê. |
| Contagem sobre o mosaico desfocado que se desmonta | Adotar (refina item existente) | Transforma uma enumeração em número e depois mostra as partes na ordem da fala. |
| Slot vazio preenchido por cima | Adotar (refina item existente) | Confirma o item com mais casos; o vazio deve ser escuro ou desfocado enquanto o Conflito 1 de Fp9rWZhfSRc não for decidido. |
| Citação em fusão no espaço aberto pela arte | Adotar (refina item existente) | Dá lugar à citação sem tarja e sem cobrir a arte. |
| Página da fonte quando a obra é citada | Adaptar | Mostrar a página oficial da obra (conto, quadrinho) na frase que a cita; print guardado no acervo com a origem. |
| Vitrine dos vídeos do canal na menção | Adaptar | Só quando o canal tiver os vídeos citados; as miniaturas saem do acervo do próprio canal. |
| Aviso de spoiler com emote | Adaptar | Útil em itens tirados de série; texto em português e emote oficial do personagem. |
| Emote do personagem como reação | Adaptar | Substitui o meme de terceiro por arte oficial do jogo; pode ser a saída para o Conflito 3, mas a frequência continua com o Felipe. |
| Câmera lenta que segura a frase | Adaptar | Só com câmera lenta que já vem na fonte; desacelerar um vídeo de 60 fps derruba a fluidez, a confirmar em teste. |
| Respiro preto antes do registro solene | Adaptar | Um por vídeo, na troca de tom (do leve para o poema); duração a confirmar no vídeo, que só foi medida até 0,23 s. |
| Detalhe em janela no canto, com entrada deslizando | Adotar (refina item existente) | Mostra o detalhe sem tirar a cena que segue rodando. |
| Cartão do autor sobre o gráfico de fã | Adotar (refina item existente) | Crédito claro quando a fonte é de fã. |
| Adjetivos opostos nos dois retratos | Adotar (refina item existente) | Torna visível a frase "personalidades opostas". |
| Analogia de fora emoldurada que cai sobre a página | Adotar (refina item existente) | Mantém a página do item embaixo e deixa claro que a pintura é de fora. |
| Rajada no verbo do clímax do item | Adotar (refina item existente) | Confirma o uso só no clímax. |
| Roteiro: categoria na primeira frase, dois retratos com "por outro lado", escada de provas, pedido de comentário, último item leve, fórmula por status | Adotar ou adaptar (ver propostas) | Formam uma fórmula nova para listas de pares, diferente das listas de poder e de sofrimento. |
| Gravação de tela com cursor | Descartar | O cursor e a página real envelhecem e dependem de site de terceiros; a rolagem montada faz o mesmo. |
| Nota de rodapé minúscula no quadro (2:54) | Descartar | Ilegível no celular. |
| Memes de terceiros (Eminem, Shrek, gato, lobo) | Descartar | Já está no Conflito 3; aqui só se registra que o vídeo os usa. |
| Balão reescrito com palavrão | Descartar | Tom; fica no Conflito 3. |

## 9. Viabilidade
- **Dupla fixa, empurrão vertical, cartão de grupo, contagem que se desmonta, fila de pares, adjetivos nos retratos, troca de falas citada, slot vazio preenchido:** cabem no render direto (canvas), com recortes e textos do acervo. Os recortes de personagem já fazem parte do acervo do canal. A confirmar em teste: o desfoque forte do mosaico inteiro a 60 fps na placa, e se o empurrão de 0,22 s fica fluido a 60 fps (são cerca de 13 quadros).
- **Olhar para a costura:** precisa saber para que lado o rosto olha em cada arte; é um campo novo no acervo (ou espelhar a arte quando permitido), a confirmar.
- **Rolagem até o escolhido:** render direto de uma grade longa com câmera; precisa do retrato de cada campeão no acervo. A confirmar em teste.
- **Cor que segue o personagem:** precisa de uma cor por personagem no acervo do canal (dado novo, editável).
- **Página da fonte, vitrine do canal, cartão do autor:** precisam guardar o print e a origem na entrada do acervo. A busca do núcleo já guarda a origem; o print da página é um passo a mais a confirmar.
- **Câmera lenta que segura a frase:** depende de achar na cinemática um trecho que já venha em câmera lenta e que dure a frase; a busca precisa medir a duração da tomada sem corte. A confirmar em teste.
- **Emotes oficiais:** precisam entrar no acervo como categoria própria; a confirmar se a fonte de emotes é estável.
- **Respiro preto:** trivial; a duração ideal fica a confirmar.

## 10. O que não copiar
- A gravação de tela com cursor e o site de terceiros.
- A nota de rodapé minúscula escrita no quadro (2:54) e textos de site lidos de longe (barra de navegação, 19:45).
- Memes de terceiros e balões de quadrinho reescritos com palavrão.
- A faixa escura sob a citação, as margens brancas e o slot vazio branco, enquanto os conflitos não forem decididos.
- A dependência de uma série inteira (Arcane ocupa 18% do vídeo em quadros da série): o canal deve alternar fontes.
- O mesmo gesto em quase toda troca: o vídeo usa o empurrão por cima em 19 de 22 trocas de slot. O canal deve variar a direção e alternar com outras entradas, para o ritmo não ficar previsível.

## Limites
- **Medido:** cortes, durações, palavras, pontuação, leito, eventos, batida, LUFS e os tempos lidos nas folhas (os quadros das folhas de sequência têm cerca de 1/30 s entre si, então as durações das animações têm erro de cerca de 0,03 s).
- **Julgado no olho:** a classificação por tipo de cena, as velocidades e a desaceleração das animações, a direção do olhar nos retratos, a contagem de memes e citações e o número de cenas reais.
- **Não verificado:** os três eventos altos que não são voz (4:59.98, 19:11.96, 32:19.87) e os eventos fracos nas viradas de capítulo não foram ouvidos no áudio separado; o timbre e a emoção da voz não foram avaliados; a duração do preto em 11:51.95 passa de 0,23 s, mas o fim não foi medido; 17 das 51 transições suaves não foram vistas.
