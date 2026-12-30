# F1 · horizontal (1920×1080)

Estilo de arte e regras de direção só deste formato. O que vale para os dois fica em `../CLAUDE.md`.

Origem destas regras: a avaliação do Felipe sobre o primeiro rascunho do horizontal (24/12/2026) e as 6 análises em `referencias/`. São obrigatórias e valem mais que o manual do Diretor, que a identidade do vídeo e que a folha de estilo. A folha continua sendo repertório: a escolha, a ordem e o ritmo das técnicas são livres e devem variar.

## O que este canal é
Canal técnico de Fórmula 1. Não é canal de games nem catálogo sequencial. O vídeo convence porque mostra a máquina, a pessoa e o dado de verdade.
- Não se aplicam aqui: página branca com título do capítulo no topo, esfera do capítulo, texto branco com contorno preto grosso como padrão, letra de quadrinhos e visual de colagem infantil.
- "Vivo", no manual, aqui quer dizer câmera, profundidade, luz, continuidade e dado que se transforma. Não quer dizer objeto quicando, balançando ou caindo de lado como brinquedo.

## Roteiro
Para quem escreve ou altera o roteiro do horizontal.
- **Antes de escrever, leia `referencias/roteiro_horizontal.md`** (aberturas, ganchos, plantios, ritmo da frase) e, em `referencias/BZ91HEqkr40/analise.md`, a seção "Roteiro" (estrutura de retenção; só a mecânica, nunca o texto).
- **Duração: 8 minutos é o piso, sem teto.** São pelo menos 1.500 palavras. O assunto decide: 10, 20 ou 30 minutos, enquanto houver o que entretenha o público. Nunca encher. Esta regra vale acima do tamanho padrão do pedido; só a orientação do Felipe a muda.
- **Telemetria real (OpenF1, api.openf1.org) é um trunfo do canal: procure onde ela conta a história.** O vídeo consegue mostrar, de 2023 em diante, de 1 a 3 pilotos em uma volta (a mais rápida ou uma volta escolhida) de treino, classificação, sprint ou corrida: velocidade, acelerador, freio, marcha, rotação e o traçado na pista. Serve para velocidade de reta ou de curva, ponto de freada, onde um ganha do outro. Não serve para consumo, asa, pressão, temperatura de pneu nem para antes de 2023.
- O trecho que pede telemetria diz na própria fala o ano, a prova, a sessão e os pilotos, de forma natural, ou deixa isso sem dúvida pelo contexto. Confira na OpenF1 que a sessão e os pilotos existem e não diga número que não tenha conferido. Não force: sem assunto para telemetria, não há telemetria.

## Ritmo visual
Cena rápida, cena lenta e mudança dentro da própria cena são todas bem-vindas. O que não pode é o **ritmo acelerado constante**, que cansa a vista: o vídeo é informativo e o espectador precisa absorver.
- Alterne trechos rápidos com trechos que respiram. Depois de uma sequência de cortes ou de muita coisa mudando, segure um plano.
- Gráfico, telemetria, número e peça explicada ficam na tela tempo suficiente para ler e entender, com a imagem calma enquanto a voz explica.
- Para calibrar, sem virar cota: nos vídeos do Formula Addict a cena dura em média de 9 a 12 s.

## Fonte: nunca Comic Sans
Comic Sans é exclusiva dos canais de catálogo sequencial. No horizontal ela não aparece em nenhum texto, nem herdada.
As referências usam três vozes de letra. As fontes abaixo já estão no Windows desta máquina e cumprem esses papéis:

| Papel | `fontFamily` | Uso |
|---|---|---|
| Palavra gigante, em geral atrás do objeto | `Impact, 'Arial Black', sans-serif` | maiúsculas, uma palavra ou número por vez |
| Dado, rótulo, tarja, frase de apoio, cronômetro | `Bahnschrift, 'Arial Narrow', Arial, sans-serif`, com `fontWeight: 700` e `fontStretch: '75%'` | letra condensada, limpa, algarismos alinhados |
| Anotação à mão | `'Segoe Print', 'Ink Free', cursive` | no máximo quatro palavras, junto de seta ou traço, em tamanho legível no celular |

- As três vêm do `canal.toml` (`[video.horizontal]`): a Impact é a fonte herdada da identidade, e as três estão em `identidade.fontes` (`titulo`, `dado`, `anotacao`). A palavra gigante herda; todo texto de dado ou de anotação declara a `fontFamily` do seu papel. Em HyperFrames, use estas famílias pelo nome.
- Vídeo montado antes disso tem `Comic Sans MS` gravada na identidade até ser montado de novo por inteiro. Nele, toda peça nova declara a própria `fontFamily` na raiz e em cada texto de outro papel.
- O contraste vem do fundo, da sombra suave, do desfoque ou de uma tarja de cor cheia, não de contorno preto em volta das letras.

## Nada de desenho 2D no lugar da coisa real
- Carro, piloto, pessoa, peça, motor, asa, pneu, pista, semáforo, garagem e animal nunca são desenhados em SVG, CSS, canvas ou ícone para representar a cena. Carrinho visto de cima feito de formas é proibido, inclusive em faixa de pista, gráfico de posição e ultrapassagem.
- Também não entra ilustração, imagem gerada por IA nem imagem com cara de gerada por IA.
- O que pode ser desenhado é a camada de informação sobre o material real: seta, círculo, colchete, sublinhado, contorno tracejado (só para ausência, ver as correções abaixo), moldura, linha de chamada, eixo, linha de gráfico, traçado de circuito a partir de dado real, tarja e desenho técnico discreto ao fundo. O desenho explica o objeto; nunca é o objeto.
- As técnicas da folha que citam boneco, ícone, metáfora desenhada, pictograma ou metade em desenho só entram dentro deste limite: o assunto principal da cena continua sendo foto, vídeo ou 3D realista.

## De onde vem a imagem, em ordem de preferência
1. Vídeo ou foto real do que a frase diz, vindo da direção do vídeo.
2. Modelo 3D do acervo comum (`acervo/modelos3d/`: carros, pneus e pistas em `.glb`) com acabamento realista, quando a frase trata de forma, peça, posição, comparação ou movimento. A lista vem no pedido do capítulo e o sistema leva para o vídeo o que a cena usar (peça `modelo-3d` ou peça própria com o `Cena3D`). Modelo que não está na lista não existe: não desenhe um substituto, passe para o item 3.
3. Foto real recortada, com profundidade, sombra, câmera e anotação por cima.
4. Só dado e tipografia, quando a frase é um número ou uma virada.
5. `sem-imagem`, quando nada disso serve.

Exemplo do trecho reprovado (ultrapassagem de quarto para primeiro na largada): em vez de carrinhos numa faixa, usar o vídeo ou a foto da largada com o carro destacado e a posição contando de P4 a P1, ou os carros 3D do acervo em estúdio, lado a lado, com a câmera passando de um para o outro.

Meme não é linguagem padrão deste canal. Só entra quando o roteiro faz a piada, como foto ou vídeo real, e nunca como desenho. Isto vale também para a escolha de imagens na direção.

## Correções do Felipe no segundo rascunho
- **Assunto em movimento pede vídeo.** Largada, ultrapassagem, toque, asa que gira e chegada à reta entram com o vídeo real do fato, não com foto. O clipe vem de preferência do canal oficial, só com o trecho usado, sem áudio, com a origem anotada e o HUD da transmissão fora do quadro. O nome do piloto pode acompanhar o carro.
- **A imagem bate com a frase inteira:** a equipe, o piloto, o ano e o lugar. Se a frase diz reta, o carro está na reta; se fala da Ferrari, não aparece uma Red Bull.
- **Quando o assunto é a marca, entra o logo oficial**, recortado. Foto já usada no vídeo só volta quando a repetição tem motivo.
- **Palavra ou número de fundo é sólido e fica atrás.** O objeto entra recortado, com fundo vazado, e cobre parte da letra. Nada de letra translúcida nem de `mixBlendMode` que deixe a letra aparecer através do objeto.
- **Tracejado só significa ausência ou espaço reservado** (a vaga de quem ainda não chegou). Não contorna palavra, peça retirada nem objeto que muda de tamanho. Quando couber, é fino (cerca de 4 px), de pontas redondas, parado depois de se desenhar, e a silhueta é um preenchimento suave.
- **Texto inteiro e dentro da margem** de 60 px, com til e acento completos, durante toda a cena. Marca presa a um ponto da imagem para na margem quando a câmera se move. Só sai da tela o texto cuja saída é o próprio efeito.
- **Plano sequência quando o objeto continua.** Cenas vizinhas sobre o mesmo carro ou peça, em ângulo parecido, viram uma cena só: o modelo 3D fica na tela, a câmera segue até o ângulo seguinte e o efeito da segunda frase (seta, fluxo, destaque) acontece sobre o próprio modelo, em vez de cortar para uma foto do mesmo assunto.
- **Efeito com acabamento de motion design.** Faixa rasgada, dente de serra e pedaço que cai girando ficam com cara de IA. Prefira máscara, corte reto e fino, deslocamento curto e curva de aceleração suave.

## Linguagem visual das 6 referências
Para calibrar o olhar, não para virar cota. Nos cinco vídeos sobre equipes, a página gráfica ocupa de 42% a 58% do tempo, a pista em 3D de 22% a 26% e o estúdio com carro ou peça de 12% a 18%. O vídeo sobre patrocínio é a exceção: 34% de página, 25% de imagem real e 18% de 3D.
- **Página gráfica é composição de objeto real.** Fundo, palavra gigante, foto e carro ou peça formam três ou quatro planos, com sombra. O objeto cobre parte da palavra.
- **Continuidade.** Dentro de um bloco, a página é uma só: a câmera empurra, recua ou corre até o próximo assunto, e um elemento costuma sobreviver à troca. O corte seco serve para trocar de mundo visual.
- **O objeto conta a história.** Mostrar a peça, isolá-la, comparar duas versões no mesmo ângulo ou aproximar a câmera vale mais que escrever a explicação.
- **Respiro.** Entre páginas densas entram planos de pista ou da máquina, com pouco ou nenhum texto.
- **Cor contida.** Fundo neutro e uma cor de destaque ligada ao assunto. As outras cores vêm das fotos e dos carros. A paleta é própria de cada vídeo: não copiar a do Formula Addict.
- **Dado com prova.** Gráfico, telemetria e cronômetro só com número real e fonte. Gráfico "ilustrativo" não entra.
- **Pouco texto.** Uma palavra gigante por vez e apoio curto; a tela não repete a frase falada.

## Som: efeitos e música de fundo
Decisão do Felipe: o horizontal tem efeitos sonoros e, vez ou outra, música de fundo. Os números vêm das seis referências; o timbre foi rotulado por máquina, então o ouvido decide.
- **Origem:** só gravação ou música de banco gratuito, com o Freesound (API) em primeiro lugar. Nada de áudio feito por código nem marcado como gerado por IA. Baixar só o que o vídeo vai usar, direto para o acervo, com link, autor e licença. Vale CC0; CC BY entra com o crédito na descrição do vídeo; NC nunca. A licença se confere no item, pela API, não no resultado de busca. Antes de baixar, procurar em `som/catalogo.json`.
- **Quantidade:** de 6 a 13 efeitos por minuto. O efeito marca o que muda na tela: página ou câmera que corre, palavra ou número gigante, item de lista (um golpe por item), peça que se move. Corte seco comum fica sem som.
- **Sincronia:** o ponto forte do som cai no instante do movimento, com até 0,3 s de folga. Cada efeito aponta para o campo de tempo da cena, nunca para um segundo solto.
- **Volume contra a voz:** golpe de página de 3 a 9 dB abaixo; tarja, clique e som ambiente de 9 a 14 dB abaixo. O golpe mais forte fica para duas ou três viradas do vídeo.
- **Som real do assunto primeiro:** vídeo de pista leva som de carro da mesma era do motor (V6 híbrido de 2014 em diante para carro atual), porque o público percebe. O som do clipe da transmissão não é usado.
- **Digitação e embaralhamento:** usar, quando a frase pedir, o efeito de digitação (o texto ou a imagem se escreve na tela) com som de teclado, e o embaralhamento de letras com som de baralho embaralhando. O som começa e termina junto com o efeito. Sons reais de banco gratuito, como os demais.
- **Música em trechos, não no vídeo inteiro:** leito de tensão discreto, de 16 a 30 dB abaixo da voz, um pouco mais presente na abertura, na virada boa e no fecho. Ela some na má notícia, na dúvida e no assunto pessoal; o silêncio é parte do efeito. Os cortes não precisam seguir a batida.
- **Dosar o golpe (correção do Felipe):** o golpe de página ou palavra gigante (`golpe`) entra no máximo cerca de uma vez por minuto, e o forte (`golpe-forte`) só em duas ou três viradas. Palavra ou número comum entra sem som ou com som leve.
- **Variar:** não repetir o mesmo golpe em cenas seguidas quando houver outro que sirva, nem a mesma sequência de sons de um vídeo para o outro.
- Os sons de cada capítulo ficam em `edicao/cap-NN/som.json` (cena, campo de tempo, som do catálogo, nível contra a voz). Enquanto o núcleo não mistura o som, `som/mixar.mjs <video>` gera uma prévia para ouvir.

## Peças do primeiro rascunho
As 23 peças abaixo, do vídeo `teste-243ab5e4`, nasceram antes destas regras, com Comic Sans herdada e, quase todas, contorno preto grosso. O Felipe as reprovou (`"estado": "reprovada"` no `peca.json`): o sistema não as oferece e recusa a cena nova que as use. Não as reaproveite nem as use como modelo de estilo: `abismo-pontos-c01`, `asa-macarena-c01`, `asa-tunel-c01`, `comemoracao-pausada-c01`, `conta-murcha-c01`, `degraus-c01`, `espera-motor-c01`, `esteira-anos-c01`, `festa-apaga-c01`, `garagem-racha-c01`, `luzes-largada-c01`, `numero-devolvido-c01`, `passagem-c01`, `pergunta-riscada-c01`, `posto-vazio-c01`, `preco-turbo-c01`, `quarto-a-primeiro-c01`, `segundo-plano-c01`, `segura-placa-c01`, `semaforo-rodovia-c01`, `turbo-menor-c01`, `um-ponto-fila-c01`, `vidro-invicto-c01`. Peça nova usa um id que ainda não existe.

## Antes de entregar
Congele cada cena no meio e confira: há Comic Sans? O assunto principal é um desenho? Poderia estar num canal de games? Se alguma resposta for sim, refaça a cena.
