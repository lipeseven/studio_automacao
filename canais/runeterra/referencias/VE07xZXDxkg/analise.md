# Análise — VE07xZXDxkg

## 1. Cabeçalho
- **Título:** Which LoL Champions have suffered the most in the lore?
- **Canal:** Navi (o mesmo de PM4DC7FWjzI, Fp9rWZhfSRc, ExPa35wsIHA, yTE1U3MzFkY e dPl10unTdSU)
- **Link:** https://www.youtube.com/watch?v=VE07xZXDxkg
- **Duração:** 18:54 (1.134 s), 60 fps, 1920x1040, inglês, publicado em 11/04/2026.
- **Audiência:** 526.951 views contra 34.800 inscritos (lido em 16/12/2026): cerca de 15 vezes o tamanho do canal.
- **Foco pedido:** os muitos mosaicos e as sobreposições.
- **Fontes lidas:** as 23 folhas de cena (todas as 174 cenas); 48 folhas de sequência espalhadas de 0:03 a 17:36 (lista no fim de `notas_folhas_cena.md`); `tabela.txt` inteira; `transcricao.txt` inteira; `transcricao.json` (contagem de palavras e de frases e o tempo de 14 palavras-chave); `eventos.json` (219 eventos e as 113 janelas de leito); `estado.json`. O `ocr.json` não foi usado; o texto de tela foi lido nas folhas.

## 2. Números medidos
| Medida | Valor | Fonte |
|---|---|---|
| Cortes detectados | 173 (174 cenas), 20 transições suaves | tabela |
| Duração da cena | média 6,52 s, mediana 5,88 s | tabela |
| Cena mais longa | 22,37 s (2:08.53, a coluna de citações do conto) | tabela |
| Palavras | 3.093 em cerca de 1.121 s de fala: cerca de 166 por minuto | transcricao.json |
| Frase | 192 finais de frase: cerca de 16 palavras por frase | transcricao.json |
| Volume integrado | -22 LUFS | estado.json (ebur128) |
| Leito musical | 107 das 113 janelas de 10 s são silêncio, de 38 a 44 dB abaixo da voz; as 6 restantes têm rótulo fraco (confiança de 0,48 a 0,96) no mesmo nível, de -33,6 a -43,9 dB | eventos.json |
| Corte a até 50 ms da batida | 13,3% contra 27,1% do acaso: abaixo do acaso; sem música, a batida não significa nada | tabela |
| Corte com SFX a até 150 ms | 8,1% contra 2,7% do acaso (14 cortes); quase todos são as viradas de capítulo | tabela |
| Corte a até 150 ms de início de frase | 59,0% (74,6% de qualquer palavra, que não prova nada) | tabela |
| Rótulos do CLAP | vazamento_voz 111, beep_ui 47, bass_drop 29, glitch 19, pop_clique 6, whoosh 4, reverso 2, dinheiro 1 | tabela |
| Imagem contra o substantivo que ela mostra | mediana de cerca de 1,0 s antes; de 2,3 s antes a 0,0 s, em 8 casos medidos | cortes e sequências contra `transcricao.json` |

Leitura dos números:
- **Ritmo calmo para o tamanho.** A cena média tem 6,5 s, quase o dobro do vídeo dPl10unTdSU (3,7 s), mas a tela não fica parada: dentro de uma cena o mosaico ganha, troca ou divide painéis de duas a quatro vezes. O "corte" do detector conta só a troca de tela inteira; a mudança dentro do mosaico não aparece na tabela (ver 4).
- **O corte segue a frase.** 59% dos cortes caem a até 150 ms de um início de frase, contra 21% em dPl10unTdSU. A troca de tela inteira acontece na frase; a troca de painel acontece na oração (ver 7).
- **Não há música.** O leito fica a cerca de -40 dB da voz em todo o vídeo, nível de ruído. É o terceiro vídeo do canal sem música, contra um (dPl10unTdSU) com música constante. Isso alimenta o Conflito 1 de PM4DC7FWjzI.
- **Um som só, na virada de capítulo.** As 7 transições suaves de cerca de 0,9 s são as viradas da grade (3:27.97, 5:15.13, 7:46.55, 9:22.55, 11:15.88, 14:54.28, 16:42.23) e todas têm um evento de som a +0,15 a +0,28 s (o CLAP chama de whoosh, reverso, pop ou beep; deve ser o mesmo som). Os outros cerca de 100 eventos não coincidem com nada na tela nas 48 sequências vistas; pelo rótulo dominante (vazamento_voz) e pela ausência de música, devem ser picos da própria voz. Não foram conferidos no áudio separado.
- **Volume:** -22 LUFS, cerca de 8 dB abaixo do alvo comum do YouTube (-14). Não é referência para o nosso mixador.

Percentual do tempo por tipo de cena (classificação no olho das 174 cenas, somando as durações da tabela; a cena conta no tipo que domina):
| Tipo | Cenas | Tempo |
|---|---|---|
| Mosaico (dois ou mais painéis, na página, no preto ou sobre arte) | 60 | cerca de 437 s (39%) |
| Arte cheia sem nada por cima (com ou sem título) | 54 | cerca de 344 s (30%) |
| Arte cheia com sobreposição (círculo, janela, cartão, faixa de citação, recorte) | 29 | cerca de 250 s (22%) |
| Página branca com um elemento só | 20 | cerca de 86 s (8%) |
| Grade de capítulos | 9 | cerca de 15 s (1%) |
| Página preta com frase | 2 | cerca de 3 s (0,2%) |

Mosaico e sobreposição somam cerca de 61% do tempo. Reações com meme, emoji, foto de pessoa real ou desenho de terceiros aparecem em cerca de 40 cenas (cerca de 23%), muito acima dos 9% de Fp9rWZhfSRc.

## 3. Roteiro
**Pergunta central:** quais campeões mais sofreram na história oficial, e o que cada sofrimento fez com o corpo e com a mente deles?

**Gancho:** não há introdução. A grade com os oito itens é o primeiro quadro e a voz diz o primeiro nome sozinho (0:00.21). Em 10 s: o antes e o depois numa frase só ("antes de virar uma abominação morta-viva, era um herói de guerra", 0:01-0:07) e a medida do herói ("nunca recuou de uma batalha"). Em 30 s: o feito brutal (matou o rei com as mãos, 0:16-0:27) e a homenagem póstuma; em 0:34.6 o primeiro puxão: "como vocês sabem, esse não foi o fim da história".

**Itens e tamanhos:** Sion 0:00-3:27 (208 s), Dr. Mundo 3:27-5:14 (107 s), Urgot 5:14-7:46 (151 s), Aatrox 7:46-9:22 (96 s), Renekton 9:22-11:15 (113 s), Rell 11:15-14:53 (218 s), Amumu 14:53-16:41 (168 s), Yorick 16:41-18:42 (121 s). Não há ordem crescente clara; os dois mais longos são o primeiro e o sexto, os dois com um conto oficial inteiro recontado.

**Puxões e pagamentos:**
| Tempo | Puxão | Pagamento |
|---|---|---|
| 0:34.6 | "esse não foi o fim da história" | 0:37-0:53, a ressurreição |
| 1:45 | "pelo lado bom, ele não sente nada disso" | 1:54.9, "o motivo de ele estar na lista, porém..." |
| 1:54.9 | "às vezes ele tem momentos chamados..." | 2:01.4, "the clarity" na página preta |
| 2:02.8 | o conto curto citado pelo nome | 2:08-3:02, o conto contado pelas citações |
| 2:30.9 | "ele não sabe que está morto" | 2:37, acha que está sendo torturado pelo inimigo |
| 3:02.9 | opinião ("acho isso muito triste") | 3:17-3:27, a ironia final (morrer em batalha lhe é negado) |
| 4:48.8 | "foi assim que ele virou doutor" | 4:51.4, o nome é uma leitura errada do uniforme |
| 5:08.8 | "um mundo inteiro lá fora para ser tratado" | fecho do item (ameaça presente) |
| 6:31.3 | "ou talvez estivesse só perdendo a cabeça" | 6:39, a epifania |
| 6:57 | gargalhada que expulsa a carcereira | 7:02, "dor é fraqueza" |
| 7:47.7 | "sei que é o quarto vídeo em que cito este, mas me escutem" | 7:56.4, a medida (tortura existencial, não física) |
| 8:37.7 | "e foi isso. Bom, não exatamente." | 8:39, o hospedeiro |
| 9:16.6 | "então ninguém terá" | 9:18, acabar com toda a existência |
| 9:29.9 | "um destino talvez pior" | 10:39-11:03, a tortura na tumba |
| 9:53 | a família do vilão escravizada | 10:41, a tortura como vingança por isso |
| 13:24 | "foi aí que percebeu que algo não estava certo" | 13:37.9, "na verdade era a vilã disfarçada" |
| 14:36.9 | especulação atribuída | 14:45, a promessa de vingança |
| 15:04.9 | "não se sabe como ele pegou a maldição" | 15:09-15:51, a lenda; 15:51, a outra teoria |
| 15:51.1 | "outra teoria, que acho que foi confirmada" | 16:02-16:41 |
| 16:29.7 | "fica ainda mais triste, porque eles são imortais" | 16:36, triste por toda a eternidade |
| 17:09.6 | elo com outro campeão | 17:15 |
| 18:25.3 | "um fato interessante" | 18:30-18:42, a capa de almas |

São 22 puxões em cerca de 1.121 s de fala: um a cada cerca de 51 s em média, mas concentrados: nos itens com conto (Sion, Urgot, Rell) o intervalo cai para cerca de 30 s.

**Plantios e pagamentos entre itens:** o general que ressuscita o primeiro item (0:40) volta como quem arruinou a família do sexto (11:22); o grupo que faz o ritual (0:48) volta como quem sequestra a sexta (13:47); a coroa do rei morto (0:16) volta como mandíbula (1:33); os barões químicos do segundo item (3:40) prendem o terceiro (5:33); a guerra que quebra o quarto (8:10) é a mesma do quinto (10:03, "lutando ao lado dele"). Nenhum desses elos é anunciado: a voz só diz o nome de novo, e a tela repete o mesmo retrato ou círculo.

**Estrutura de cada item:** nome sozinho na grade; antes e depois numa frase ("antes de virar X, era Y"; "virou o que é por causa da tortura"; "costumava ser"); quem causou; a tortura enumerada em itens concretos; a transformação do corpo e depois da mente; um detalhe que vira a ironia (não sabe que morreu; o nome é um erro de leitura; a dor vira revelação; o disfarce); a opinião curta ou a medida do sofrimento; e uma frase final de ameaça ou de condenação eterna.

**Objeções:** uma, tratada de frente (7:47.7): o público pode reclamar que o campeão aparece de novo; a resposta é mudar a medida (existencial em vez de físico).

**Clímax e fecho:** não há clímax de vídeo; cada item tem o seu. O fecho é seco: a última frase é um fato curioso do último item (18:25-18:42) e entra o cartão "Thanks for watching!" com créditos (18:42-18:54), sem pedido de comentário.

**Fórmula reutilizável (lista por sofrimento):**
1. Grade com todos os itens no primeiro quadro e o nome dito sozinho a cada virada.
2. Antes e depois numa frase: a glória ou a vida comum, e a forma atual.
3. Quem causou e por quê, em uma ou duas frases.
4. A tortura em três itens concretos, um por oração.
5. A transformação: primeiro o corpo, depois a mente ("mas foi a mente que mais sofreu").
6. A virada irônica, de preferência tirada de um conto oficial contado do ponto de vista da vítima.
7. A medida do sofrimento ou uma opinião curta, com a objeção respondida quando houver.
8. A frase final do item em ironia ou condenação eterna, que vira o título da página preta quando for curta.
9. Elos sem anúncio com itens anteriores; fecho curto, sem resumo.

## 4. Ponto forte (o foco): mosaicos e sobreposições
O vídeo trata a tela como uma mesa onde as peças chegam, mudam de lugar e se empilham conforme a fala. Mosaico e sobreposição ocupam cerca de 61% do tempo. As mecânicas, na ordem em que aparecem:

1. **O que está na tela abre espaço para a peça nova (painel viajante).** O elemento do centro desliza para um lado em cerca de 0,2 s, desacelerando, sem passar do ponto, e a peça nova entra pela borda oposta ao mesmo tempo até ocupar a metade livre. Exemplos medidos: 0:12.90-0:13.07 (a arte entra pela esquerda e o mascote vai para a direita); 0:40.02-0:40.25 (o retrato entra pela direita e a data vai para a esquerda); 1:11.55-1:11.78 (a cinemática entra pela direita e o busto vai para a esquerda); 14:59.52-14:59.68 (o painel alto anda cerca de 5% e o recorte entra pela direita). Às vezes o deslize vem primeiro e a peça nova aparece por corte no espaço já aberto (1:40.70-1:40.95). O que estava na tela nunca é cortado nem reduzido além de cerca de 5%.
2. **A peça nova sobe por baixo e reorganiza o mosaico.** Em 0:42.98-0:43.15 a data sobe do meio para o alto do slot esquerdo enquanto a foto nova sobe da borda de baixo até ficar sob ela; o retrato da direita não se mexe. O mosaico passa de duas para três peças em 0,17 s sem corte.
3. **Fileira que se monta item a item.** Em 4:13.80, 4:16.20 e 4:18.38 três quadrados do mesmo tamanho (cerca de 31% da largura) entram por corte, da esquerda para a direita, cada um com a legenda da tortura embaixo; nada se mexe além da peça nova.
4. **Slot que se divide.** O slot não é trocado: ele vira dois. Em 3:50.73-3:50.97 a arte do asilo sobe de baixo e ocupa cerca de 60% da metade esquerda, empurrando o sticker para cima e diminuindo o espaço dele; em 7:16.45 um recorte em cinza aparece sob o título da metade esquerda; em 8:00 (fim do #79) e 10:15 (fim do #102) o mesmo acontece. O L nasce de uma tela 1/2 + 1/2.
5. **Empurrão dentro do slot.** Em 3:42.45-3:42.80 o sticker desce de cima no slot esquerdo e empurra o recorte para fora por baixo, em cerca de 0,35 s; em 14:45.00-14:45.23 o retrato novo desce de cima no slot direito e empurra a imagem da runa, enquanto o retrato da esquerda fica parado. O outro lado do mosaico serve de âncora (3:35-3:53: o lugar e o chefe ficam 18 s à direita enquanto a esquerda troca três vezes).
6. **Painel que cai sobre a metade de uma arte cheia.** Em 7:23.78-7:24.12 um painel cai de cima na metade direita sobre a arte cheia, que continua visível à esquerda, e o título do lugar chega junto com ele; em 6:19.28-6:19.55 o mesmo num slot que já existia. Em 17:09.65-17:09.97 a arte nova desce de cima cobrindo os dois cartões e os empurra para fora.
7. **Painel ou cartão que flutua sobre a arte cheia.** O documento entra por corte sobre a cinemática em movimento (0:03.90), com cerca de 50% da largura e a altura toda; a folha de estudos branca sobe de baixo em cerca de 0,2 s até o centro, com cerca de 70% da largura, sem escurecer nada (15:16.92-15:17.12); duas janelas lado a lado flutuam sobre um splash, cada uma com cerca de 48% da largura, deixando a arte visível nas margens (fim do #99, cerca de 9:46); dois cartões com legenda flutuam sobre a arte do lugar sob o título (17:00.93). A arte de fundo nunca é escurecida nem desfocada.
8. **Círculo citado sobre a arte.** Doze vezes em 19 minutos um círculo (de 35% a 45% da altura, com o nome embaixo) pousa sobre a arte cheia quando a fala cita alguém ou um brasão: 0:16.38, 5:54.05, 6:57.15, 9:46.98 (dois), 10:03.43 (dois, com o nome da guerra e as datas entre eles), 11:17.42, fim do #118, 13:55 (um, depois outro), 15:21. O círculo pode viajar junto com a arte numa esteira (5:53.72-5:54.15).
9. **Círculo parado com o fundo andando.** Em 6:59.47-7:01.53 o círculo da carcereira fica no mesmo ponto enquanto a câmera atravessa uma panorâmica do lugar por 2,07 s.
10. **Círculos que saem de trás do sujeito.** Em 13:33.67-13:33.93 seis círculos de figuras encapuzadas se abrem para fora por trás do círculo da mentora, em cerca de 0,25 s, na palavra "several", 0,3 s antes de "cloaked" (814.11).
11. **Coroa de círculos para um grupo.** Em 8:32.77, 12 círculos pequenos cercam um grande sobre fundo preto, ocupando cerca de 57% da largura, e a frase do grupo fica na página ao lado.
12. **Painel ou recorte que cai sobre o mosaico já lido.** No fim do #43 (cerca de 4:23, "começou a mudar") o rosto transformado cai no centro, por cima do quadrado do meio da fileira; no fim do #100 a janela da criança escravizada cai por cima dos dois círculos; no fim do #166 (17:39.7, "o único que não fez isso") o recorte do campeão entra no meio dos três rostos.
13. **Detalhe em janela no canto.** Uma janela pequena (de 25% a 35% da largura) aparece num canto sobre a arte com o detalhe que a fala cita: o olho vermelho (1:21, canto superior direito), o mapa com rótulo (12:30, canto inferior esquerdo), um detalhe no canto superior direito (16:25), o frasco no centro (16:53), o retrato do imperador dentro do slot (5:16).
14. **Troca de estado no próprio quadro.** O gato ganha asas e chifres desenhados quando o hospedeiro é tomado (8:39-8:46); os três rostos somem quase até a transparência em cerca de 0,15 s e voltam com olhos de X (17:36.30-17:36.60); um X vermelho cobre a palavra negada (7:02-7:13) e o deus "dado como morto" (8:23); grades entram uma a uma pela esquerda em cerca de 0,2 s quando o campeão é posto na cela (4:00.38-4:00.55).
15. **Rótulo e seta sobre a imagem.** Seta curva branca com o nome da peça sobre o esboço (1:29, 1:37) e sobre o crachá lido errado (4:55).
16. **Coluna de citações que rola.** Uma coluna preta de cerca de 45% da largura recebe as falas do conto, uma por vez, empilhadas de cima para baixo, com o crédito pequeno embaixo de cada uma e 1 a 3 palavras em vermelho; quando a coluna enche, as antigas sobem e saem e as novas ocupam o lugar (2:08.53-2:30.90 e 2:49.03-3:02.88). A arte ao lado não muda.

Ritmo das peças: na média, uma mudança dentro do mosaico a cada 2 a 4 s, uma troca de tela inteira a cada 6,5 s. Movimento de entrada entre 0,17 e 0,35 s, sempre com desaceleração e sem passar do ponto; nenhuma inclinação, nenhuma sombra, nenhuma moldura. Painéis encostados, sem calha, salvo as janelas flutuantes, que deixam a arte aparecer em volta.

## 5. Classificação dos achados
| # | Achado | Classe | Decisão e motivo |
|---|---|---|---|
| 1 | Painel viajante (mecânica 1) | Já temos ("Painel viajante") | Adaptar o texto: vale também quando a peça entra, não só quando o layout muda; reforço com quatro exemplos |
| 2 | Peça que sobe por baixo e reorganiza (2) | Já temos ("Empurrão vertical" e "Texto que se acumula") | Refina "Fileira montada nome a nome"; entra lá |
| 3 | Fileira item a item (3) | Já temos ("Fileira montada nome a nome") | Adotar como reforço, com a medida de sincronia |
| 4 | Slot que se divide (4) | Lacuna | Adotar |
| 5 | Empurrão dentro do slot (5) | Já temos ("Empurrão vertical", "Âncora") | Reforço |
| 6 | Painel que cai sobre a metade da arte (6) | Já temos ("Empurrão vertical") | Reforço |
| 7 | Painel ou cartão sobre a arte cheia (7) | Já temos ("Painel sobre arte cheia,") | Reforço |
| 7b | Várias janelas flutuando juntas sobre a arte (7) | Lacuna | Adotar como "Mosaico flutuante sobre a arte" |
| 8 | Círculo citado sobre a arte (8) | Já temos | Reforço |
| 9 | Círculo parado com o fundo andando (9) | Lacuna | Adaptar (próximo do descartado "Mascote fixo com fundo que troca", mas a peça fixa é um círculo citado e o fundo é a mesma arte andando) |
| 10 | Círculos que saem de trás (10) | Lacuna | Adotar |
| 11 | Coroa de círculos para um grupo (11) | Lacuna | Adotar |
| 12 | Peça que cai sobre o mosaico lido (12) | Já temos ("Painel que cai sobre a página") | Reforço |
| 13 | Detalhe em janela no canto (13) | Lacuna | Adotar |
| 14 | Troca de estado, X, grades (14) | Já temos ("Troca de estado no mesmo quadro", "Sobreposição literal do verbo") | Reforço |
| 15 | Rótulo e seta (15) | Já temos ("Rótulos e setas sobre o quadro de vídeo") | Reforço: vale sobre arte e documento |
| 16 | Coluna de citações que rola (16) | Lacuna | Adotar |
| 17 | Antes e depois lado a lado (1:11, 9:05) | Já temos ("Par de imagens opostas", pendente) | Adaptar: variante lado a lado |
| 18 | Frase-chave sozinha na página preta (2:01, 9:16) | Lacuna, ligada a decisão pendente | Adaptar; ver Conflito 3 |
| 19 | Diálogo curto escrito ao lado do recorte (4:41, 6:03, 17:25) | Já temos ("Diálogo resumido em texto de tela") | Reforço |
| 20 | Imagem cerca de 1 s antes do substantivo | Já temos ("Imagem no começo do sintagma", pendente) | Refina: aqui a peça entra no início da oração |
| 21 | Grade de capítulos e som na virada | Já temos ("Fila de capítulos em círculos", "Assobio reverso na virada de capítulo") | Reforço |
| 22 | Mini-conto da vítima por citações (2:02-3:02; 6:34-6:57) | Já temos | Reforço |
| 23 | Elos sem anúncio entre itens | Já temos ("Elo cruzado entre itens da lista") | Reforço |
| 24 | Fórmula de lista por sofrimento | Lacuna | Adotar |
| 25 | Objeção antecipada do público (7:47) | Lacuna | Adaptar |
| 26 | Fecho do item em ironia | Lacuna | Adotar |
| 27 | Faixa cinza de citação (1:00, 2:30, 3:11, 7:33) | Conflito 1 | Não adotar sem decisão |
| 28 | Memes, emojis e fotos de pessoas reais (23% das cenas) | Conflito 2 | Não adotar sem decisão |
| 29 | Página preta | Conflito 3 | Depende de decisão pendente |
| 30 | Nenhuma música, som só na virada | Conflito 4 | Reforça o Conflito 1 de PM4DC7FWjzI |

**Conflitos (para o Felipe, sem decisão minha):**
1. **Faixa sob a citação.** Cinco citações ficam numa faixa cinza ou escura translúcida na parte de baixo (1:00.90, 2:30.90, 2:40.55, 3:11.10, 7:33.97), o que contraria o item adotado "Sem tarja e sem imagem reduzida" e reforça o Conflito 1 de ExPa35wsIHA. A coluna de citações (achado 16) resolve o mesmo problema sem tarja e é a forma proposta.
2. **Memes e pessoas reais.** Cerca de 40 cenas usam meme, emoji 3D, foto de pessoa real (inclusive um político, em 0:43, e atores de cinema) ou desenho de outro universo. Reforça o Conflito 3 de Fp9rWZhfSRc. Foto de político real fica fora em qualquer decisão.
3. **Página preta.** A frase-chave sozinha em página preta depende do item adotado "A cor do fundo dos slots fica a decidir pelo Felipe" e do pendente "Página escura para o nada".
4. **Música.** Nenhuma música no vídeo inteiro e um som só, na virada de capítulo. É mais um dado para o Conflito 1 de PM4DC7FWjzI (três vídeos sem música contra um com).

## 6. Viabilidade
- **Painel viajante, slot que se divide, empurrão no slot, fileira:** são transformações de retângulos com recorte pelo ponto de interesse; o motor direto (canvas) faz tudo isso. Dados: a linha do tempo precisa de um campo "layout" por trecho e de eventos de entrada presos à palavra. Temos. A confirmar em teste: o deslize de 0,2 s a 60 fps sem tremido no recorte.
- **Mosaico flutuante e painel sobre arte cheia:** canvas, sem escurecer o fundo. Temos.
- **Círculos (citado, coroa, que saem de trás, parado com fundo andando):** o círculo já existe na capa em grade e na fila de capítulos; falta o movimento radial (saída de trás) e a coroa de 12. A confirmar em teste: legibilidade dos 12 círculos pequenos no celular (cada um tem cerca de 9% da altura).
- **Detalhe em janela no canto:** precisa de um segundo recorte da mesma arte (o detalhe) ou de outra arte do acervo; a busca já entrega trechos com situação. A confirmar em teste: a busca achar o detalhe certo sem o Felipe descrever.
- **Coluna de citações:** precisa do texto do conto oficial, que vem da busca (fonte pública), e da tradução fiel; o diretor de roteiro escolhe as falas. A confirmar em teste.
- **Troca de estado (desenho por cima):** asas, chifres, X e grades são desenhos próprios; precisa de uma pequena biblioteca de traços do canal.
- **Coroa e grade de capítulos:** a ferramenta de capa em grade do núcleo já guarda os círculos; a coroa reaproveita os mesmos dados.

## 7. Sincronia entre fala e tela
Medidas com a palavra de `transcricao.json` contra o primeiro quadro da peça nas sequências:
| Peça | Entra em | Palavra | Diferença |
|---|---|---|---|
| Foto sob a data ("Noxus first") | 42.98 (sobe até 43.15) | "obsessed" 42.99; "Noxus" 44.17 | 0,0 s do verbo; 1,2 s antes do nome |
| Caveira com adaga | 100.95 | "dagger" 102.01 | 1,06 s antes |
| Grades da cela | 240.38 | "cell" 242.71 | 2,3 s antes |
| Quadrado "nerves prodded" | 253.80 | "nerves" 254.71 | 0,91 s antes |
| Quadrado "severed limbs" | 256.20 | "organs" 256.29 | 0,09 s antes |
| Quadrado "test medicine" | 258.38 | "medicine" 259.67 | 1,29 s antes |
| Painel "hemomancy" | 526.57 | "hemomancy" 527.81 | 1,24 s antes |
| Círculos que saem de trás | 813.67 | "cloaked" 814.11 | 0,44 s antes (na palavra "several") |

- **Antes, junto ou depois?** Antes, sempre: mediana de cerca de 1,0 s. A peça entra no começo da oração que contém o substantivo, não no substantivo; em dPl10unTdSU a antecipação era de 0,23 s, no começo do sintagma. Aqui a fala é mais rápida (166 contra 137 palavras por minuto) e a peça é parte de um mosaico, que precisa de tempo para ser lido.
- **Ilustra, prova ou contradiz?** Ilustra na maior parte (a fileira de torturas, as grades, o círculo citado); prova nas citações do conto (2:08-3:02) e na citação de um autor oficial (1:00.90); contradiz com humor nas reações ("On the bright side", 1:45, com o emoji de óculos sobre o corpo mutilado).
- **Quanto o quadro segura depois da frase?** A troca de tela inteira cai a até 150 ms do começo da frase seguinte em 59% dos cortes: a tela segura até a próxima frase começar e não sobra quadro parado. A exceção é a página preta com a frase-chave, que segura 1,4 s sozinha (2:01.38-2:02.78; 9:16.63-9:18.03).
- **O que se acumula?** O mosaico do item 2 é o melhor exemplo: em 3:35-3:53 (18 s) o lado direito fica fixo com o lugar e o chefe, e o esquerdo passa pelo recorte do campeão, pelo sticker do erro, pelo asilo subindo por baixo, e o rosto irritado cai sobre o chefe; em 4:13-4:23 a fileira de três torturas se monta e o rosto transformado cai por cima. Cada oração acrescenta uma peça; a tela inteira só troca quando a frase muda de assunto.

## 8. O que não copiar
- Memes, emojis 3D, fotos de banco, fotos de pessoas reais e desenhos de outros universos (cerca de 23% das cenas); foto de político, nunca.
- A faixa cinza sob a citação, com texto de cerca de 2,5% da altura, ilegível no celular.
- A colagem de capas de vídeos anteriores (7:48), com texto ilegível.
- A nota de ressalva em letra miúda sob o X (fim do #68), ilegível.
- A fonte arredondada de quadrinho dos rótulos, que é a identidade do canal de referência.
- O vídeo de reação de uma pessoa real em janela (6:57).
- O texto, as falas e a ordem de itens do vídeo.

## 9. Limites
- **Medido:** contagem de cenas, cortes e transições, duração, palavras e frases, volume integrado, leito, eventos de som e os 8 tempos de sincronia da tabela da seção 7.
- **Julgado no olho:** a classificação das 174 cenas por tipo e o tempo por tipo, as proporções de tela (larguras e alturas em porcentagem), as durações de movimento lidas nas sequências (resolução de cerca de 0,03 s) e a contagem de cenas com meme.
- **Não verificado:** o timbre e a emoção da voz, se os cerca de 100 eventos de som fora das viradas são mesmo picos de voz (não foram ouvidos no áudio separado), o som exato da virada de capítulo e os tempos de entrada das peças que não estão nas 48 sequências (citados como "fim do #N").
