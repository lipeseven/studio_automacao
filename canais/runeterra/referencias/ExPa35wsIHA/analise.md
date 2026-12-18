# Análise — ExPa35wsIHA

## 1. Cabeçalho
- **Título:** The Most Terrifying Characters in League of Legends Lore Explained
- **Canal:** Navi (o mesmo de PM4DC7FWjzI e Fp9rWZhfSRc)
- **Link:** https://www.youtube.com/watch?v=ExPa35wsIHA
- **Duração:** 19:49 (1189 s), 60 fps, 1920x1040, inglês, publicado em 05/09/2026.
- **Audiência:** 887.543 views contra 34.800 inscritos (lido em 15/12/2026): cerca de 25 vezes o tamanho do canal. Viralizou bem acima da base.
- **Foco pedido:** transições, uso da tela, sobreposições, elementos que passam por cima de outros, assets que não respeitam espaços pré-definidos e invadem outros assets (uso interessante, a fazer com cuidado).
- **Fontes lidas:** 22 folhas de cena (todas as 151 cenas), 44 folhas de sequência (de 0:00 a 19:01), `tabela.txt`, `transcricao.txt` inteira, `eventos.json` (eventos e as 119 janelas de leito), `estado.json`. Notas por faixa em `notas_folhas_cena.md`.

## 2. Números medidos
| Medida | Valor | Fonte |
|---|---|---|
| Cortes detectados | 150 (151 cenas), 22 transições suaves | tabela |
| Duração da cena | média 7,87 s, mediana 6,6 s | tabela |
| Palavras | cerca de 3.200, cerca de 165 por minuto (contagem aproximada pela transcrição, 1:26 a 19:46) | transcrição |
| Frase | cerca de 15 palavras em média (estimativa) | transcrição |
| Volume integrado | -18,3 LUFS | estado.json (ebur128) |
| Leito musical | 110 de 119 janelas de 10 s em silêncio; a música fica 38 a 44 dB abaixo da voz em todas | eventos.json |
| Corte a até 50 ms da batida | 28,0% contra 28,1% do acaso: nenhuma sincronia | tabela |
| Corte com SFX a até 150 ms | 14,0% contra 6,5% do acaso: o dobro, mas em números pequenos (cerca de 21 cortes) | tabela |
| Corte a até 150 ms de início de frase | 76,7% (e 88,0% de qualquer palavra) | tabela |
| SFX por rótulo do CLAP | reverso 6, whoosh 3, beep_ui 69, bass_drop 101, glitch 46, dinheiro 7, pop_clique 4; vazamento_voz 255 | tabela |

Leitura dos números:
- **O corte segue a frase, não a batida.** A proporção de 76,7% em início de frase é alta, mas o método avisa que, em fala de 165 palavras por minuto, quase todo instante fica perto de uma palavra. O que confirma a intenção é o olho: nas sequências, o corte cai na primeira palavra do assunto novo (0:55.00 em "Jhin has an obsession", 4:34.13 em "as in Katarina", 9:50.22 em "And this is how").
- **Não há música.** As 9 janelas fora do silêncio (0:00, 1:20, 2:50, 5:30, 7:50, 10:10, 11:10, 12:30, 16:10) caem quase todas nas viradas de capítulo, onde o detector achou SFX "reverso" de 0,8 s a -17,5 dB (0:00.47, 2:55.87, 10:19.12, 11:18.30, 12:38.20, 16:17.80) e "whoosh" (5:38.00, 7:57.80). É o único desenho de som claro do vídeo.
- **Os 220 eventos curtos (beep, bass_drop, glitch) ficam entre -23 e -28 dB e duram de 0,05 a 0,3 s.** Pelo tamanho e pelo volume, a maioria deve ser sobra de voz (plosivas, respiração) no stem sem voz. Não foi conferido no áudio separado, então não entram como técnica.
- **Batida:** o BPM pula de 60 a 176 entre janelas, com força de 0,03 a 0,2. Sem música, a "batida" é ruído de voz; não serve para nada aqui.

Percentual do tempo por tipo de cena (contagem no olho nas 151 cenas, não medida):
| Tipo | Parcela aproximada |
|---|---|
| Arte em tela cheia (com ou sem faixa de citação, com ou sem algo por cima) | cerca de 50% |
| Painéis encostados (2 ou 3 colunas, 2x2) | cerca de 25% |
| Página branca com recortes, círculos, ícones ou texto | cerca de 17% |
| Grade de capítulos | 8 viradas, cerca de 4% |
| Capturas e meme (estatística do canal, vídeo real, mascote) | cerca de 4% |

## 3. Roteiro

**Pergunta central:** quem são os personagens mais assustadores do universo, e o que, em cada um, assusta de verdade?

**Gancho:**
- Primeiros 10 s: a grade com os 8 rostos e, na mesma respiração, um paradoxo: o primeiro é "dos mais assustadores, mas não do jeito convencional". A ressalva promete uma explicação.
- Até 30 s: a ideia perturbadora concreta ("acha que deixa alguém perfeito se o matar") e a prova visual (o teaser oficial mostrado como cartão de vídeo que cresce até a tela).

**Puxões e pagamentos** (intervalo médio entre puxões: cerca de 50 s dentro dos capítulos e 2 min entre capítulos):
| Tempo | Puxão | Tipo |
|---|---|---|
| 0:29 | "o vídeo mostra como ele mata quatro pessoas" | plantio |
| 0:47 | "se você prestou atenção, eu disse quatro pessoas" | pagamento + revelação (obsessão pelo 4) |
| 1:03-1:22 | enumeração de quatros, cada um com prova | acúmulo |
| 1:48 | "o que é ainda mais interessante" | rehook |
| 2:14 | "você adivinhou: 4 balas" | cumplicidade |
| 2:40 | "poderíamos listar para sempre" | fecho do bloco |
| 3:11 | "ouvimos o ponto de vista de uma das vítimas" | mini-conto |
| 4:34 | "Ela, no caso, Katarina" | revelação de uma palavra |
| 5:37 | "só 7,5% de quem assiste está inscrito" | pedido no meio, com dado e meta |
| 7:57 | "Falando em assustador..." | ponte entre itens |
| 8:29 | "como você deve ter adivinhado, todos mortos por Thresh" | cumplicidade |
| 8:34 | "mas a história não termina aí" | rehook |
| 9:38 | "insinua-se que ele sabia" | segredo |
| 10:20 | "talvez não seja tão poderoso quanto os outros da lista" | comparação com o já visto |
| 10:51 | "há uma teoria popular" | especulação |
| 12:58 | "numa reviravolta talvez cármica" | ironia |
| 14:20 | "já que estamos nas Ilhas das Sombras, não dá para não falar de..." | item bônus fora da grade |
| 15:26 | "um fato interessante: a lança é a mesma" | ligação entre personagens |
| 17:06-18:47 | desvio no documento, assumido ("nos perdemos um pouco") e volta | desvio controlado |
| 18:59 | "na mesma história de que falamos antes" | pagamento do plantio de 17:06 |
| 19:22 | "tem muito mais, fica para outro vídeo" | empurra para o próximo |

**Plantios e pagamentos:** o "quatro" do teaser (0:29 → 0:47); o conto "Voices" (17:06 → 18:59); a Névoa Negra e a Ruína plantadas em Thresh (9:44) e cobradas em Karthus (13:40) e Hecarim (15:37); Tahm Kench como demônio usado de régua em Thresh (8:50, "Thresh não é um demônio como Tahm Kench").

**Estrutura:** lista de 9 itens em ordem crescente de escala, do assassino humano ao demônio primordial ("e finalmente"). Cada item tem a mesma espinha, com variação de tamanho (Twitch tem 1 minuto; Jhin e Tahm Kench têm 3).

**Objeções:** tratadas como ressalva no próprio item ("não é tão poderoso, mas..."; "não confirmado"; nota em corpo mínimo "just speculation" na tela em 16:23).

**Clímax e fecho:** o último item é o mais antigo e abstrato, com o desvio pelo documento. O fecho admite que sobrou assunto, pede comentário com "o que eu esqueci?" e "quem é o próximo?" escritos na tela.

**Fórmula reutilizável (lista por adjetivo):**
1. Grade com todos os itens no primeiro quadro e mergulho no primeiro.
2. Para cada item: afirmação do adjetivo com uma ressalva que gera curiosidade.
3. O que ele é, numa frase.
4. Um mini-conto de fonte oficial contado do ponto de vista da vítima.
5. Três provas curtas do mesmo padrão (falas de interação do jogo, cada uma com quem ouve, o que essa pessoa quer e o que é oferecido).
6. Origem ou transformação.
7. Um "fato interessante" que liga o item a outro personagem.
8. Opinião pessoal em uma frase.
9. Ponte verbal para o próximo item ("falando em...", "já que estamos em...").
10. Ordem crescente de escala; o último pode ter um desvio assumido com volta.
11. Fecho que deixa sobra para outro vídeo e pede o próximo tema.

## 4. Ponto forte: transições, uso da tela e invasões (o foco)

### 4.1 Transições
1. **Mergulho na grade e fusão casada (0:00-0:01.58 e 2:55.8-2:57.4).** Na abertura, a grade de 8 círculos (2 fileiras de 4) é aproximada pela câmera até o primeiro círculo ocupar cerca de 40% da largura, em cerca de 1,3 s, com aceleração constante; corte seco em 1:58 para a arte do personagem. Na virada para o segundo item (s005-s006), a grade já aproximada desliza para a esquerda uma largura de círculo em cerca de 0,9 s até o próximo círculo ficar no centro, e então faz uma fusão de cerca de 0,45 s (2:56.92 a 2:57.40) para a arte cheia do personagem; o rosto do círculo é um recorte da mesma arte, então a fusão casa olhos e boca no mesmo lugar. O som é um whoosh reverso de 0,8 s.
2. **Troca de fileira na grade (10:19.07-10:20.12).** Quando o próximo item está na fileira de baixo, a câmera recua até mostrar as duas fileiras e desce na diagonal até o círculo seguinte, em cerca de 1 s, sem corte.
3. **Janela que cresce até a tela cheia (0:31.17-0:31.67 e 17:38.68-17:39.05).** O cartão do teaser fica em cerca de 50% da largura sobre o próprio quadro desfocado e, na palavra que o descreve, cresce até cobrir a tela em cerca de 0,5 s, com desaceleração no fim; a borda do cartão sai pelas laterais. Em 17:38 o mesmo gesto leva o documento (ao lado do mapa) até a tela cheia em cerca de 0,35 s, e o rótulo "Demonic Compendium" some em fusão durante o crescimento.
4. **Empurrão vertical em tela cheia (9:50.22-9:50.62).** A arte nova desce do alto e empurra o quadrinho para baixo em cerca de 0,4 s; entre as duas aparece uma calha escura de cerca de 5% da altura que anda junto. Cai em "And" (início de "e foi assim que...") com um SFX grave 0,34 s depois. Em slot: 6:40.53-6:40.92 e 9:33.08-9:33.52.
5. **Esteira e contração (3:20.9, 8:41.9, 12:44.6, 14:58.4).** Painel novo entra pela borda e empurra a fila (0,2 a 0,35 s); o painel do meio anda para o lado e cresce cerca de 10% (8:41.97, sequência k067). Em 12:44.63-12:44.82 a arte cheia é comprimida para a direita enquanto o painel novo entra pela esquerda em cerca de 0,2 s.
6. **Página que fica transparente (16:43.7-16:51).** O diálogo na página branca perde opacidade e a arte do próximo assunto aparece por trás; no corte seguinte a arte fica na metade de cima e o texto continua embaixo, no branco.
7. **Dissolve de escurecimento (19:01.57-19:01.82).** Na palavra "terroriza", a arte da aldeia escurece em 0,25 s e um rosto fantasma surge na fusão.
8. **Aproximação seca (10:45.43 e 13:26.63).** Mesma imagem, corte para um enquadramento cerca de 2 vezes mais próximo na frase-piada, às vezes com um detalhe novo (lágrima desenhada em 13:26.65).
9. **Corte seco** continua sendo a maioria: o detector achou 150 cortes e só 22 transições suaves, e as animações de painel (empurrão, esteira, mergulho) quase sempre terminam num corte seco.

### 4.2 Invasões: elementos que não respeitam o slot
1. **Círculo citado sobre a arte (cerca de 10 vezes).** Quando a fala cita outro personagem, lugar ou conceito, um círculo de cerca de 25% a 35% da altura, sem contorno, pousa sobre a arte que está na tela, sem trocar a arte: 6:06 (dois círculos com rótulo "Vladimir" e "Hemomancy", um de cada lado do rosto de Briar), 7:05 (dois experimentos), 8:55.9 (Tahm Kench e Evelynn nos lados, rosto central livre), 9:19-9:28 ("World Runes" sobre o painel da direita), 12:02, 13:26 ("Undead" cobre metade da ilustração), 17:06 ("Fear" e "Joy" ladeando o selo). O círculo flanqueia o sujeito; ele não cobre o rosto.
2. **Círculo na costura (3:28).** O círculo grande (cerca de 55% da altura) pousa exatamente na divisa entre a arte da esquerda e o esboço da direita e cobre metade da citação que já foi lida. Quebra a grade de propósito para dizer "isto une os dois".
3. **Painel que cai sobre a página (4:47).** Na página de diálogo (dois círculos e fala), um painel alto de quadrinho (cerca de 45% da largura, altura toda) cai no centro e cobre a fala já lida e parte dos dois círculos. A página vira fundo.
4. **Recorte que cruza a borda (0:08 e 0:49).** Recorte de corpo inteiro na página à esquerda e painel ou mosaico à direita; a mão e a arma do recorte passam por cima da borda do painel (0:49), ou o painel passa por cima do braço (0:08). As duas ordens de camada aparecem.
5. **Carimbo sobre o conjunto (0:52 e 1:47).** Um "4" branco com contorno preto, cerca de 35% da altura, é carimbado no centro do mosaico 2x2, sobre as quatro imagens de uma vez, na palavra "quatro". Em 6:56.63 as barras de cela descem sobre a arte, o emote e o recorte, todos ao mesmo tempo.
6. **Mascote fixo com fundo que troca (5:37-6:06).** O pato do canal ocupa cerca de 45% da largura e sai pela borda de baixo; ele fica parado enquanto o painel de estatística desliza para a direita e sai em cerca de 0,3 s (5:48.18-5:48.45) e a captura seguinte entra por trás. O mascote muda de expressão (lágrima, "!", coroa) a cada frase, sem sair do lugar.
7. **Os anteriores em pilha (10:23.30-10:23.50).** Na frase "talvez não seja tão poderoso quanto os outros da lista", os recortes dos itens já vistos (emote de Jhin, Tahm Kench, Thresh) sobem do canto inferior esquerdo em cerca de 0,2 s, um sobre o outro, e o recorte do item atual anda cerca de 15% da largura para a direita para dar espaço.
8. **Vídeo e mascote sobem juntos (10:32.42-10:32.70).** Um painel de vídeo real sobe de baixo cobrindo o canto inferior esquerdo da arte, e ao mesmo tempo o mascote com olhos de X sobe no canto inferior direito, em cerca de 0,25 s; os dois cobrem a arte e o mascote encosta no painel.

**O cuidado que o vídeo mostra (e onde falha):**
- O invasor cobre respiro, a parte da arte sem sujeito, ou texto que já foi lido. Os círculos ficam nos lados do rosto (6:06, 8:55).
- Falha 1: em 18:14 o pato cobre a metade direita do diagrama enquanto a fala ainda trata "do resto dessas palavras", e em 18:37 o selo cobre os números 5 a 7 logo depois de eles aparecerem. O invasor escondeu o que estava sendo explicado.
- Falha 2: em 6:36-6:46 sobra no alto do painel uma faixa rosa da camada anterior; parece descuido, não intenção.

### 4.3 Texto e prova na tela
- **Palavra-chave em vermelho.** Citação em serifada itálica com só 1 a 3 palavras em vermelho (0:19.55 "cruelty"; 3:39.83 "single ship" e "fleet"). No diálogo de 4:16.92, o vermelho começa em "strength" e passa para "I can help you" quando a narração parafraseia essa parte (cerca de 4:22).
- **Diálogo de interação em dois círculos.** Página branca, quem fala à esquerda e quem ouve à direita (círculos de cerca de 40% da altura), fala do jogo centralizada embaixo, cerca de 4,5% da altura. Aparece 5 vezes (4:16, 4:29, 4:42, 5:21, 16:43).
- **Legenda que se preenche (2:04.88-2:18).** Quatro ícones em fileira entram juntos no corte; a legenda de cada um só aparece quando a fala chega nele ("4 bounces" em 2:07, "marks for 4 seconds" em 2:08, "reveals for 4 seconds" em 2:12, "4 bullets" em 2:16).
- **Contagem sobre a imagem.** Números 1 a 4 surgem sobre as figuras da arte (2:44.78-2:49.80) e números 1 a 9 sobre as palavras do documento (18:37).
- **Documento percorrido pela câmera (17:38-18:47).** A câmera entra no documento e desce por ele em cerca de 0,7 s por trecho (17:42.32-17:43.00), na ordem em que a fala lê as palavras; recortes do personagem aparecem colados ao lado da palavra citada (17:45, 18:05).

## 5. Classificação dos achados

### Lacunas (não fazemos; entram)
| Achado | Decisão | Motivo |
|---|---|---|
| Círculo citado sobre a arte | Adotar | Liga a fala a quem é citado sem trocar a cena; usa os círculos que já temos da capa em grade. |
| Círculo na costura | Adaptar | Forte, mas só quando a frase une as duas coisas, e nunca sobre texto ainda não lido. |
| Painel que cai sobre a página | Adaptar | Só sobre conteúdo já lido; no máximo uma vez por capítulo. |
| Recorte que cruza a borda | Adotar | Dá profundidade à página e quebra a rigidez dos slots. |
| Mascote fixo com fundo que troca | Adaptar | Depende do mascote próprio (Conflito 3 de Fp9rWZhfSRc segue com o Felipe). |
| Os anteriores em pilha | Adotar | Comparação visual com o que já foi visto, em 0,2 s, sem frase extra. |
| Fusão do círculo para a arte | Adaptar | Ver Conflito 2. |
| Janela que cresce até a tela cheia | Adotar | Entrada natural para cinemática ou documento. |
| Palavra-chave em vermelho, com destaque que muda | Adotar | Guia o olho para a parte da citação que a fala explica. |
| Diálogo de interação em dois círculos | Adotar | Formato limpo para fala do jogo usada como prova. |
| Página que fica transparente | Adotar | Liga a prova (texto) à cena seguinte sem corte. |
| Aproximação seca | Adotar | Ênfase barata e legível no celular. |
| Contagem sobre a imagem | Adotar | Ilustra a enumeração no próprio quadro. |
| Documento percorrido pela câmera | Adotar | Para mapas, diagramas e textos oficiais. |
| Assobio reverso na virada de capítulo | Adaptar | Som próprio; informa o Conflito 1 de PM4DC7FWjzI, que continua aberto. |
| Fórmula de lista por adjetivo, mini-conto da vítima, três falas como prova, ponte entre itens | Adotar | Roteiro de lista que ainda não temos. |

### Já temos (confirma ou refina)
- **Fila de capítulos em círculos:** confirmada; este vídeo acrescenta o mergulho de abertura e a troca de fileira na diagonal.
- **Empurrão vertical, Esteira, Contração com entrada lateral, Painel viajante:** confirmados com tempos de 0,2 a 0,45 s.
- **Sobreposição literal do verbo:** barras de cela de novo (6:56.63) e o "4" carimbado.
- **Texto que se acumula:** três citações em 1:03-1:16 e legendas em 2:04-2:18.
- **Quadro emoldurado sobre a tela cheia:** pintura em cerca de 62% sobre a arte escurecida (12:57).
- **Beat de reação com mascote:** cerca de 8 momentos em 20 min, um a cada 2,5 min (menos que os 9% de Fp9rWZhfSRc).
- **Dissolve semântico:** a fusão de 19:01.57 cai em "terroriza" e faz aparecer um fantasma; confirma o uso na palavra.

### Conflitos (para o Felipe; nada decidido aqui)
1. **Faixa escura sob a citação.** Todas as citações do vídeo usam faixa translúcida no terço de baixo; isso contraria o item adotado "Sem tarja e sem imagem reduzida". Não entra como proposta; a palavra-chave em vermelho foi proposta sem a faixa.
2. **Fusão do círculo para a arte contra "Dissolve semântico".** O item adotado diz que a única fusão do vídeo fica na palavra de aparecer. A fusão casada da virada de capítulo seria uma segunda fusão. A proposta diz isso no texto.
3. **Conflito 1 de PM4DC7FWjzI (som), ainda pendente.** Segunda referência do mesmo canal sem música sob a voz e com transições de página mudas; a única exceção é o som da virada de capítulo. Entra como evidência, sem decidir.
- O painel reduzido com margem branca (4:34, Katarina) é o mesmo caso do Conflito 1 de Fp9rWZhfSRc; não gerei proposta nova.

## 6. Viabilidade
| Técnica | Dados | Material | Ferramenta | Situação |
|---|---|---|---|---|
| Círculos (citado, na costura, grade, fusão) | dados da capa em grade e etiquetas do acervo | recortes em círculo já existem na capa | render direto (canvas) | viável; fusão casada a confirmar em teste (precisa do foco do recorte alinhado ao da arte) |
| Recorte de corpo inteiro que cruza a borda | ponto de interesse da arte | arte sem fundo; nem toda arte tem versão recortada | remoção de fundo no acervo | a confirmar em teste |
| Janela que cresce, empurrão, esteira, transparência, aproximação seca | linha do tempo presa às palavras | qualquer arte ou vídeo | render direto ou Remotion | viável |
| Pilha dos anteriores | lista de itens já vistos no vídeo | recortes dos itens anteriores | render direto | viável se houver recorte |
| Diálogo em dois círculos e palavra-chave vermelha | texto da fala e trecho destacado por palavra | círculos | render direto | viável; a fala precisa vir do roteiro com a marcação do trecho |
| Documento percorrido | posições das palavras no documento (campo editável) | imagem do documento em alta | render direto | viável; posições marcadas à mão ou por OCR, a confirmar em teste |
| Mascote fixo | mascote próprio | não existe ainda | — | depende do Felipe (Conflito 3 de Fp9rWZhfSRc) |
| Assobio reverso | eventos da linha do tempo | SFX do acervo de sons | mixador do núcleo | viável |

## 7. O que não copiar
- Pato, emotes, desenhos de fã e capturas do canal da referência: são a identidade deles.
- Rosto de personagem colado em ilustração genérica de banco de imagens (13:23): meme de terceiro.
- Invasor que cobre o que está sendo explicado (18:14, 18:37).
- Sobra de camada anterior visível (faixa rosa em 6:36-6:46).
- Notas de rodapé em corpo mínimo ("just speculation", "Sadly this is from his old retconned lore"): ilegíveis no celular; se a ressalva importa, ela vai na voz.
- Fonte das citações em corpo mínimo.
- Capítulo fora da grade (Hecarim, 14:20): quebra a regra de um círculo por capítulo da capa em grade. Descartado.
- O pedido de inscrição com dado do canal no meio (5:37-6:06) é recurso deles; o tom fica para o Felipe.

## 8. Limites
- **Medido:** cortes, transições suaves, durações, leito musical, eventos de som, LUFS, transcrição com tempo.
- **Julgado no olho:** tipos de cena e suas parcelas, tamanhos em porcentagem da tela, durações das animações (lidas nas sequências, com quadros a cada cerca de 0,03 a 0,1 s, então a margem é de 1 a 3 quadros).
- **Não verificado:** os eventos curtos de SFX no stem sem voz (provavelmente sobra de voz); o timbre do whoosh reverso; o tom e a emoção da narração; o instante exato em que alguns círculos pousam (vistos só no início e no fim da cena: 3:28, 5:00, 12:02).
- Palavras por minuto e tamanho de frase são estimativas pela transcrição, sem contagem automática.
