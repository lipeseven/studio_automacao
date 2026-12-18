# Análise — PM4DC7FWjzI

## 1. Cabeçalho
| Campo | Valor |
|---|---|
| Link | https://www.youtube.com/watch?v=PM4DC7FWjzI |
| Título | The Noxian Invasion of Ionia Lore Explained in 11 Minutes |
| Canal | Navi |
| Duração | 11:08 (668 s), 60 fps, 1920x1040, inglês |
| Publicado | 07/02/2026 |
| Audiência | 98.310 views contra 34.800 inscritos (2,8 vezes o tamanho do canal), lido em 15/12/2026 |
| Foco pedido | Como o vídeo usa sobreposições, transições de tela variadas e o espaço da tela |
| Fontes lidas | `tabela.txt` (165 cenas e 18 transições suaves), `transcricao.txt`, `eventos.json` (219 eventos e 67 janelas de leito), `batida.json` (pelo resumo da tabela), `ocr.json`, as 19 folhas de cena (todas) e 50 folhas de sequência (46 de corte e 4 de transição suave, de 0:04 a 10:38) |

Notas por faixa: `notas_folhas_cena.md`.

## 2. Números medidos
| Medida | Valor | Leitura |
|---|---|---|
| Cenas | 165 (164 cortes) | — |
| Duração média / mediana | 4,05 s / 3,73 s | Ritmo médio, mas enganoso: muitas "cenas" longas têm trocas internas de painel que o detector não pega (#33 tem 15,9 s e quatro trocas de painel). |
| Cenas abaixo de 0,5 s | 21 | 12 delas têm movimento alto (12 a 35) e são deslizes de painel lidos como corte; 7 são a rajada do raio (6:10.0-6:12.2); 2 são da cinemática da Rosa Negra. |
| Cenas acima de 7 s | 18 | Splashes de revelação (Bard 8,1 s, Varus 5,1 s), a citação muda da Irelia (11,5 s) e o encerramento. |
| Transições suaves (0,2 s ou mais) | 18 | Todas entre 0,20 e 0,42 s; nas sequências são deslizes de painel, não fusões. |
| Palavras | cerca de 1.746 (1.765 menos a frase final duplicada pela transcrição) | — |
| Palavras por minuto | cerca de 157 (cerca de 160 sem a pausa de 7:38) | Fala rápida e constante. |
| Frases | cerca de 100, média de 17 palavras | Contagem no olho pela transcrição. |
| Corte até 150 ms do início de frase | 51,2% | O script não dá o acaso. Calculei à mão: cerca de 100 inícios de frase em 667 s e janela de 0,3 s dão cerca de 4,5% por acaso. **O corte no início de frase é real.** |
| Corte até 150 ms de qualquer palavra | 79,3% | Não prova nada (armadilha do método: fala rápida). |
| Corte até 50 ms da batida | 21,3% contra 27,8% do acaso | **Abaixo do acaso: não há corte na batida.** A força da batida é de 0,02 a 0,14 e o BPM pula de 60 a 171; não existe batida estável para casar. |
| Corte com SFX até 150 ms | 6,1% contra 4,0% do acaso | Praticamente nenhuma transição é sonorizada. |
| Volume integrado | −20,4 LUFS | Baixo para o YouTube (que normaliza em −14); o vídeo soa mais baixo que a média. |
| Leito musical | 67 janelas de 10 s, todas "silêncio", com música entre −38 e −43 dB abaixo da voz | **Sem leito musical audível.** O vídeo é voz pura. |
| Tempo por tipo de cena (no olho, pelas folhas) | Tela cheia cerca de 40%; dois ou mais painéis, ou painel com slot de texto, cerca de 50%; janela sobreposta e tira cerca de 3%; cartão branco (meme, pergunta, encerramento) cerca de 5% | Estimativa, não medida. |

## 3. Roteiro
**Pergunta central:** como e por que Noxus invadiu uma Ionia que vivia em paz, e o que essa guerra fez nascer.

**Gancho:** em 0-10 s, a promessa é de lugar ("uma das histórias mais ricas"), sem conflito. Em 0:20 vem a exceção: "There is one case, though, where war came to Ionia." Em 0:24-0:30, uma antítese em frase paralela apresenta os dois lados. Aos 30 s o espectador já sabe quem ataca, quem defende e que haverá um "porquê".

### Puxões (rehooks e payoffs)
| Tempo | Puxão | Tipo |
|---|---|---|
| 0:20 | "uma vez a guerra chegou a Ionia" | premissa |
| 0:35 | "mas, além disso, Noxus é uma nação de sobreviventes" | nuance do agressor |
| 1:35 | relação secreta com a Rosa Negra | segredo |
| 1:44 | "isso, porém, teve um preço" | promessa |
| 2:12 | "e é por isso que ele mirou Ionia" | pagamento do porquê |
| 3:09 | Kai ferido de morte | perigo |
| 3:19 | "talvez fosse isso que os noxianos queriam" | especulação |
| 3:28 | "Kai e Valmar eram amantes" | camada emocional |
| 3:44 | "foi assim que Varus renasceu" | revelação de origem |
| 4:20 | Zed acha a caixa preta | objeto proibido |
| 5:09 | "um golpe sangrento" | violência |
| 5:20 | "na verdade, Zed convenceu Kusho a fingir a morte" | reviravolta |
| 6:09 | o raio corta a montanha ao meio | espetáculo |
| 6:43 | "teria sido um portal?" + pedido de comentário | pergunta aberta |
| 6:58 | "uma das reféns era Irelia, de 14 anos" | entrada da protagonista |
| 7:33 | a família morta + 11,9 s de silêncio | luto |
| 8:02 | o nome significa "ira" | significado |
| 8:28 | o braço de Swain decepado | clímax |
| 8:47 | "Swain, famosamente, sobreviveu" | reviravolta |
| 9:12 | "era o demônio Raum" | revelação |
| 9:30 | Swain derruba Darkwill | pagamento de 1:16 |
| 9:53 | armas químicas em Wuju | horror |
| 10:21 | "Master Yi, porém, sobreviveu" | reviravolta |
| 10:40 | as flores voltam a brotar | coda |

São 24 puxões de 0:20 a 10:40: **um a cada 27 s em média.**

### Plantios e pagamentos
- Darkwill (1:16) → derrubado por Swain (9:30); o mesmo painel de quadrinho volta em 9:29.
- Placidium de Navori (2:28) → capturado por Swain (6:52) → onde Irelia estudava (7:27).
- Bastião Imortal (0:39) → onde Swain acha o demônio (9:05); o mesmo painel vermelho volta.
- Um corvo aparece no painel "War" em 0:18 sem ser citado → o corvo de Swain em 8:47. É plantio só visual.
- "Empire above all" (Swain, 0:57) → Swain comanda o exército (6:51).
- "Natural magic, unspoiled beauty" (0:08) → as flores de espírito na coda (10:40).
- A Rosa Negra (1:35) → a "mulher pálida" da visão (8:53).

### Estrutura
1. Prólogo (0:00-1:05): o lugar, a exceção, os dois lados e a nuance.
2. Motivo (1:05-2:18): o líder agressor, o segredo, a obsessão, "por isso".
3. Frentes (2:18-6:51): capítulos geográficos ("No norte", "Em outra parte", "De volta ao oeste"). Cada frente termina numa origem de campeão (Karma, Varus, Zed, Bard).
4. Clímax (6:51-8:47): Irelia, com a origem, a perda, o nome e o ato simbólico.
5. Consequências (8:47-10:40): o derrotado volta mais forte e fecha o fio de Darkwill; a última frente, curta; o fim da guerra.
6. Coda (10:40-10:51): imagem poética que espelha a abertura.

As objeções não são tratadas: é narração de lore, não argumento. A dúvida aparece como especulação assumida ("Maybe", "Could this have been").

### Fórmula reutilizável
1. Apresentar o lugar em paz e declarar a exceção ("uma vez, a guerra chegou").
2. Pôr os dois lados numa frase paralela e logo humanizar o agressor.
3. Dar ao líder agressor um motivo pessoal com um segredo e fechar com "é por isso que".
4. Dividir o meio em frentes geográficas; cada frente termina revelando a origem de um personagem conhecido.
5. Na metade, uma reviravolta "na verdade...".
6. No meio (não no fim), uma pergunta aberta com pedido de comentário.
7. Clímax num personagem só: origem, perda (com silêncio), significado do nome e gesto simbólico.
8. Consequências que fecham os fios plantados no começo.
9. Uma última frente curta com "porém, sobreviveu".
10. Coda de uma imagem que espelha a primeira frase.

## 4. Ponto forte (o foco): sobreposição, transição e espaço
O princípio por trás de tudo: **a tela é uma página com slots, não um quadro por vez.** A maior parte das mudanças troca só um slot enquanto outro fica parado. O painel parado é a âncora: diz "ainda estamos falando disto" enquanto o slot ao lado avança com a fala.

### 4.1 Regras de espaço
1. **Nada de tarja preta nem imagem reduzida com borda.** O espaço que sobra vira slot branco com texto ou recebe outro painel. As imagens são sempre recortadas para caber no slot.
2. **Painéis encostados, sem calha.** A linha entre duas artes é o próprio encontro delas.
3. **Divisões usadas:** 1/2 + 1/2, cerca de 55/45, "L" (um painel alto e dois empilhados), faixa larga em cima com dois embaixo, 2x2, painel centralizado de cerca de 45% com branco dos lados (retrato) e faixa no terço central com branco acima e abaixo.
4. **O texto ocupa o espaço que a imagem deixa:** nome embaixo do painel, lugar em cima, conceito no slot branco e citação na parte escura de baixo da arte.
5. **O vazio também é intencional:** o branco sozinho dura um ou dois quadros no meio de um deslize (0:30.0, 4:40.4). Funciona como uma "virada de página".

### 4.2 Catálogo de transições (medido nas sequências; precisão de ±0,03 s, um quadro de amostra)
| # | Mecânica | Como é | Duração | Onde |
|---|---|---|---|---|
| T1 | Contração com entrada lateral | A arte cheia é recortada pela borda direita até ficar com 1/2 ou 2/3 da largura, e o conteúdo dela anda cerca de 5% para a esquerda. Ao mesmo tempo, o texto (ou um painel) entra pela direita no branco que se abre. | 0,23-0,3 s | 0:04.52, 9:37.12, 10:21.60 |
| T2 | Esteira horizontal | A fila inteira anda uma largura de painel: o painel de um lado sai e o novo entra pelo outro. Há os dois sentidos (para a esquerda em 0:07.72 e 9:40.68; para a direita em 1:52.55 e 2:19.07). Sem desfoque de movimento, velocidade quase constante, sem overshoot visível. | 0,2-0,3 s | 0:07.72, 1:52.55, 2:19.07, 4:40.17, 9:40.68 |
| T3 | Empurrão vertical | O painel novo entra por baixo (ou por cima) e empurra o anterior, que sai recortado pela borda. Vale para a tela toda ou só para um slot, enquanto o outro slot fica parado. | 0,1-0,3 s | tela: 0:29.92 (sai para baixo), 0:30.08 (entra de cima), 7:17.73, 10:10.23, 10:35.83; slot: 0:39.08, 1:48.55, 1:55.75, 6:00.33, 7:03.87 |
| T4 | Faixa que cai do topo | Uma faixa panorâmica desce de cima e ocupa a metade superior; a fila de baixo desce junto e perde a metade de cima por recorte (não diminui). | cerca de 0,1 s | 3:19.58 |
| T5 | Troca de slot com âncora | Um slot sai pela borda mais próxima (0,1 s) e outro entra pela mesma borda (0,1 s); o painel âncora não se mexe. Variação: o painel novo sai de trás da âncora (4:07.18). | 0,1 + 0,1 s | 1:16.42, 4:07.02 |
| T6 | Painel viajante | Quando o layout muda, o painel que continua não é cortado: ele viaja na diagonal até o lugar novo e cresce cerca de 5%, enquanto o texto entra pela direita. | cerca de 0,25 s | 1:21.42 |
| T7 | Recentralizar | Quando um slot é removido, o painel que sobra desliza cerca de 25% da largura até o centro, em vez de ficar encostado na borda. | cerca de 0,25 s | 2:30.32 |
| T8 | Janela sobreposta (PiP) com rajada | Uma janela de cerca de 85% da largura, com margens finas, fica sobre o mosaico anterior escurecido pela metade. Dentro dela há cortes de cerca de 0,3 s, um por palavra, e um quadro branco de flash. | 2,2 s, 7 cortes | 6:10.02-6:12.22 |
| T9 | Quadro emoldurado sobre a tela cheia | Uma arte com cerca de 83% da largura entra pela esquerda sobre a arte cheia anterior (sem escurecer) e assenta centralizada, com margens de cerca de 4%. | cerca de 0,27 s | 10:38.48 |
| T10 | Carta que fura a faixa | Sobre a tira horizontal central, uma carta quadrada mais alta que a tira aparece em corte seco e quebra as bordas dela. | instantâneo | 6:40.80 |
| T11 | Tira de filme | Uma faixa no terço central com branco acima e abaixo; cada clipe novo se prende à direita e a faixa anda para a esquerda. | cerca de 0,1 s por encaixe | 6:38.58-6:40.80 |
| T12 | Página de quadrinho rolando | O quadrinho original rola para cima (sai o quadro de cima, entra o de baixo), como leitura; depois um zoom lento. | cerca de 0,23 s | 5:09.82 |
| T13 | Troca dentro da janela | A moldura fica; só o conteúdo troca, em corte seco. | instantâneo | 3:40.75, 6:00 |
| T14 | Corte seco para tela cheia | Reservado a cinemáticas, memes, revelações e **mudanças de capítulo** (5:44, 6:51). | — | 0:30.22, 1:35.05, 1:44.75, 5:44.12, 8:47.13 |

Em quase todo painel parado há movimento interno lento (zoom ou deriva de poucos por cento): mapa em 2:21.37 e coluna da direita em 3:30.85.

### 4.3 Sobreposições
- **Sobre arte cheia:** o painel "War" sobe e cobre cerca de 60% da largura e 2/3 da altura da noite de Ionia, que continua de fundo (0:15.0-0:15.18). É um "por cima" sem escurecer.
- **Sobre mosaico escurecido:** a janela do raio (T8). Ela escurece o que está atrás porque o que vem é espetáculo.
- **Objeto recortado sem fundo** no meio do branco: relógio caindo e sendo empurrado pela carta de tarô (1:48.5-1:48.8), corvo recortado (9:05), caixa preta (4:22).
- **Fundo desfocado da própria arte** no lugar do branco, nos momentos de luto e de significado (7:23, 7:38, 8:02). O texto vira serifada itálica. A troca do branco pelo desfoque sinaliza mudança de tom.
- **Faixa escura semitransparente** embaixo da cinemática para o rótulo (1:37.6).
- **Balões do quadrinho preservados** como texto de prova sobre o painel.

### 4.4 Reaproveitamento como leitmotiv
O mesmo painel volta, com o mesmo recorte e o mesmo rótulo, quando o assunto volta: "Ionia" (floresta noturna) em 1:05 e 9:40; "Navori" em 2:19 e 7:02; Darkwill em 1:16, 1:47, 2:08 e 9:29; "Bastião Imortal" em 0:39 e 9:05; Master Kusho quatro vezes entre 4:12 e 5:38. Isso economiza material e ensina ao espectador um "ícone" por lugar ou pessoa.

## 5. Som
- **Música:** nenhuma audível (seção 2). O silêncio total é usado uma vez, como recurso: 11,9 s sem voz em 7:37.9-7:49.4, com a citação da Irelia parada na tela para ser lida.
- **SFX:** o CLAP marcou 98 eventos que não são vazamento de voz (39 "beep_ui", 33 "glitch", 21 "bass_drop", 3 "musica", 1 "whoosh", 1 "dinheiro"), cerca de 8,8 por minuto. Sem música e com apenas 6,1% dos cortes perto de um SFX (contra 4,0% do acaso), o mais provável é que sejam transientes da voz que vazaram nas outras faixas do Demucs. **Não conferi no áudio separado.** Tratar como "o vídeo praticamente não usa SFX".
- **Voz:** cerca de 157 palavras por minuto, tom de contador de histórias, pausas curtas entre frases; o único respiro longo é o de 7:38.
- **Fontes dentro do vídeo:** nenhuma em áudio. As fontes aparecem só na tela (quadrinhos com balões, citações escritas).

## 6. Sincronia entre fala e tela
| Momento | O que aparece e quando | Função |
|---|---|---|
| 0:04.52 | "The First Lands" entra no "In" do começo da frase, antes de a expressão ser dita | Ilustra e antecipa |
| 0:15.13 | O painel "War" sobe na palavra "mostly", antes de "wars" | Antecipa |
| 0:26.72 | "power & conquest" entra exatamente na palavra "Noxus" | Ilustra, junto |
| 1:16.43 | O rótulo "Boram Darkwill" entra em "before", cerca de meio segundo antes do nome | Antecipa o nome |
| 2:21.37 | O mapa entra em "which (is in the western part)", junto da explicação | Prova onde fica |
| 3:36.40 | Meme do Sr. Incrível "estranho" em "it was already too late" | Comenta com humor e quebra a tensão |
| 6:10.02-6:12.22 | Um corte por palavra: "he / released / a / giant / beam / and" | Ritmo pela fala |
| 6:42.13 | Travolta confuso em "disappeared" | Contradiz e comenta |
| 7:38.45 | A citação da família fica 11,5 s na tela, sem narração | A tela fala sozinha |
| 8:02.15 | "Irelia", depois "Irelius", depois "Ira / Wrath": o texto se acumula à medida que a etimologia é dita | Acumula |
| 9:37.13 | O diagrama "Trifarix" (três círculos) entra em "established", antes do nome | Antecipa |
| 10:21.60 | "survived" entra em "Master", cerca de 1,5 s antes da palavra | Antecipa a reviravolta |

O padrão:
- A troca de layout cai no início da frase (51% contra cerca de 4,5% do acaso), e o rótulo **antecipa** o nome em 0,5 a 1,5 s. O espectador lê e depois ouve.
- O quadro segura até a frase seguinte começar.
- Dentro de uma "página", a âncora fica e o slot ao lado avança de duas a quatro vezes (1:05-1:30, 4:04-4:44, 5:20-5:44). Assim a informação se acumula sem a tela "resetar".
- A tela quase sempre ilustra, prova com o quadrinho e o mapa, e comenta com memes.

## 7. Classificação dos achados
| # | Achado | Classe | Decisão | Motivo |
|---|---|---|---|---|
| A1 | Página de slots: a tela é dividida, e a troca é de slot, não de quadro | Lacuna | **Adotar** | É o centro do foco pedido e o que mais aproveita o espaço horizontal. |
| A2 | Painel âncora fixo enquanto o slot ao lado avança | Lacuna | **Adotar** | Acumula contexto sem resetar a tela. |
| A3 | Sem tarja nem imagem reduzida: recorte para caber, e o vazio vira slot de texto | Lacuna | **Adotar** | Uso total da tela. |
| A4 | Catálogo de transições T1-T13 (deslizes de 0,1 a 0,3 s, nos dois eixos e nos dois sentidos) | Lacuna | **Adotar** | Variedade com uma gramática só ("a página se move"). |
| A5 | Painel viajante (T6) e recentralizar (T7) | Lacuna | **Adotar** | Continuidade entre layouts. |
| A6 | Janela sobreposta com rajada por palavra e flash (T8) | Lacuna | **Adaptar** | Só em momento de espetáculo; o flash branco de um quadro precisa de teste (conforto visual). |
| A7 | Fundo desfocado da própria arte como slot nos momentos de luto ou significado, com serifada itálica | Lacuna | **Adotar** | Muda o tom sem sair da gramática da página. |
| A8 | Reaproveitamento do mesmo painel como ícone de lugar ou pessoa | Lacuna | **Adotar** | Economiza acervo e ensina o espectador. |
| A9 | Troca de layout no início da frase, com o rótulo antecipando o nome em 0,5 a 1,5 s | Já temos (a linha do tempo presa às palavras) | **Refinar** | Dá a regra de quando: início de frase, rótulo antes do nome. |
| A10 | Corte seco nas mudanças de capítulo | Já temos (blocos por capítulo, junção sem recodificar) | **Confirma** | A referência faz o mesmo, então a emenda sem recodificar não perde nada. |
| A11 | Diagrama de retratos em círculo ligados por linhas (Trifarix) e ícone circular (Master Yi) | Já temos (capa em grade com círculos) | **Confirma e amplia** | A peça de círculos pode servir também como diagrama de relação. |
| A12 | Fórmula de roteiro (seção 3) com puxão a cada 27 s | Lacuna | **Adotar** | Estrutura de lore por frentes, que serve a vários temas de Runeterra. |
| A13 | Plantio só visual (o corvo em 0:18) | Lacuna | **Adotar** | Custo baixo e recompensa quem presta atenção. |
| A14 | Silêncio total longo com texto na tela | Lacuna | **Adaptar** | Usar uma vez por vídeo, no luto do clímax; o tamanho vem do texto (tempo de leitura). |
| A15 | Pedido de comentário no meio, ligado a uma pergunta aberta | Lacuna | **Adotar** | Pede no ponto de curiosidade, não no fim. |
| A16 | Vídeo sem música e sem SFX nas transições | **Conflito 1** | Levar ao Felipe | Ver abaixo. |
| A17 | Memes de outras franquias (Sr. Incrível, Travolta, gato, emoji) | — | **Descartar** | É identidade e material de terceiros fora do assunto. Se quisermos humor, só com arte do próprio universo e com decisão do Felipe. |
| A18 | Fundo branco puro e fonte arredondada casual | Decisão de estilo | **Adaptar** | A mecânica de slots independe da cor. O fundo do canal (branco, papel, escuro) e a fonte são do Felipe; o branco puro e essa fonte são a cara do Navi. |
| A19 | Quadrinhos oficiais com balões como prova | Lacuna | **Adaptar** | Depende de os quadrinhos estarem no acervo, com recorte por quadro. |

### Conflitos (para o Felipe decidir)
1. **Música e SFX.** A referência tem 2,8 vezes mais views que inscritos sem leito musical audível e sem SFX nas transições. As nossas regras pressupõem música com batida ("momentos fortes casam com a batida") e SFX acompanhando o que aparece. Não proponho trocar nada. A pergunta é se, no Runeterra, as transições de página devem ter som (um "papel" ou "whoosh" leve) ou ficar mudas como aqui, e se a música fica sob a voz ou some nos trechos de página.

## 8. Viabilidade
| Item | Dados | Material | Ferramenta | Situação |
|---|---|---|---|---|
| Página de slots (A1-A5) | A linha do tempo por palavra já existe; falta o formato do dado: layout, slots, âncora, direção de entrada e foco do recorte | Acervo do canal | Remotion (mistura vídeo e imagem, peça com campos editáveis); só imagem pode ir pelo render direto em canvas | A confirmar em teste: qual motor fica mais rápido para deslizes de 0,1 a 0,3 s a 60 fps |
| Foco do recorte | Cada arte precisa de um ponto de interesse para recortar em quadrado, alto ou largo sem cortar o rosto | — | Campo editável com padrão no centro; detecção automática, se houver, fica para depois | A confirmar |
| Desfoque como slot (A7) | — | A própria arte | Desfoque na GPU (canvas ou CSS) | A confirmar o custo de render |
| Janela com rajada (A6) | Tempo por palavra | Cinemáticas recortadas | Remotion | A confirmar |
| Quadrinhos (A19) | — | Não sei se há no acervo | Recorte por quadro | A confirmar |
| Corte seco entre capítulos (A10) | — | — | Já funciona com a emenda atual | Viável |

A transição de página nunca deve cruzar a fronteira de um bloco: dentro do capítulo pode deslizar; entre capítulos, corte seco. É o que a referência faz e o que a emenda sem recodificar exige.

## 9. O que não copiar
- Memes e personagens de outras franquias.
- A errata na tela ("East* my bad", 3:01): corrigir na edição, não no vídeo.
- Texto pequeno no slot branco (cerca de 2,5% da altura): no celular fica pequeno. Usar no mínimo o dobro.
- Rótulo cortado pela borda ("coup d'éta", 9:30).
- −20,4 LUFS: o nosso mixador segue o próprio alvo.
- A resolução de 1920x1040.
- Encerramento falado longo (16 s de agradecimento).
- O fundo branco puro e a fonte casual como identidade (A18), sem decisão do Felipe.
- Nenhum texto, arte ou música do vídeo.

## 10. Limites
- **Medido:** cortes, durações, palavras, batida, leito, rótulos de SFX, LUFS e tempos das transições (pelas sequências, com amostra de cerca de 0,033 s).
- **Julgado no olho:** a proporção de tempo por tipo de layout, as porcentagens de largura dos painéis, a ausência de overshoot e a curva de velocidade dos deslizes (as amostras não bastam para medir a aceleração).
- **Não verificado:** o áudio não foi ouvido. Os rótulos de SFX do CLAP não foram conferidos nas faixas separadas; timbre, emoção e qualidade da voz também não. O acaso do corte no início de frase foi calculado à mão, com uma contagem aproximada de frases.
- O `video.mp4` não foi apagado por esta análise; a limpeza fica com a fila, depois da confirmação.
