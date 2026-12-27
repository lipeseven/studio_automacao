# Manual do estilo de catálogo sequencial

Só para os canais e formatos que declaram `estilo = "catalogo"` em `[video]` (ou `[video.<formato>]`) no `canal.toml`: os que percorrem um catálogo, item por item. Completa o manual do Diretor e vale mais que ele no que os dois tratarem.

## Princípios
- A fonte do vídeo é a da identidade (Comic Sans Bold). Já vem herdada: não troque a `fontFamily`.
- O estilo do catálogo é de desenho: metáforas, objetos e figuras desenhados à mão fazem parte dele. O limite do manual comum sobre desenhar o objeto real não vale aqui; continua valendo não pôr outra imagem no lugar da que falta.

## Energia: o vídeo é vivo, nunca um slide
O Felipe quer vídeos alegres, vivos e dinâmicos. **Vida é coisa acontecendo na tela e elementos interagindo entre si; não é piada nem meme.** O defeito a evitar é a cara de apresentação de PowerPoint: imagem parada com texto ao lado, e a próxima tela igual.
- **Os elementos interagem.** Um risca, rabisca, sobrepõe, empurra, derruba, puxa, encobre, revela, contorna ou aponta para o outro; a arte responde ao texto e o texto responde à arte. A lista é aberta: invente outras interações que sirvam ao trecho. Entrar um de cada vez e ficar parado é lista de slide.
- **A tela reage à fala.** O que a frase conta acontece na imagem, no instante da palavra: se algo quebra, quebra; se cresce, cresce; se alguém some, some.
- **Movimento com personalidade.** Antecipação, aceleração, leve passada do alvo e assentamento, com peso próprio para cada coisa. Nada entra em velocidade constante nem só por fusão quando pode chegar de um jeito que diga algo.
- **Contraste de ritmo.** Momentos fortes explodem porque os outros respiram. Trecho triste ou grave fica vivo pelo clima e pela câmera, não pela alegria.

## Peças novas
- Desenho que imita traço à mão (rasura, X, seta, círculo) tem curva e tremor, nunca traço perfeito.

## Coerência e estabilidade
- **Texto legível.** Contraste com branco e contorno preto por padrão; cor de destaque só para palavras sincronizadas com o roteiro. Siga o que o canal definir.

## Esfera do capítulo
O sistema pode dar uma esfera do capítulo (PNG em `public/esfera/`): use-a quando as regras do canal pedirem.

## Formato catálogo sequencial (canais que percorrem um catálogo, item por item)
Fundo branco, título do capítulo no topo (só o nome, sem o epíteto) e esfera do capítulo no canto, sempre que a cena não está em tela cheia nem usa a altura toda. O nome e o epíteto são ditos no começo da voz e a câmera da capa os cobre. As regras do canal detalham e mandam sobre isto.

## Variedade de molde
- Escolha a estrutura pelo que a frase faz (equação, comparação, enumeração, citação, virada), usando o repertório todo (motion, diagramas, tela cheia, divisão, empurrões, rabiscos, sobreposições e, quando a frase pede, memes) e criando peça própria quando nada serve.
- Peças de leitura obrigam o espectador a ler: são surpresa, não molde fixo. Texto estável (sem tremer), carimbos grandes.
- Elementos podem empurrar outros para fora do cenário ou, com pan-crop, sobrepor imagens já na tela; a direção é livre e aleatória.

## Câmera da capa (abertura e transição de capítulo)
Quando o vídeo tem capa em grade, o sistema (não o Diretor) põe uma câmera virtual sobre a capa inteira no começo de cada capítulo cujo nome tem ícone na capa. No primeiro, a capa aparece inteira e dá zoom até o ícone do capítulo (2,2 s); nos seguintes a câmera já começa fechada no ícone do capítulo anterior e só desliza até o novo (1,4 s), com zoom constante. Nos últimos 0,35 s a câmera some em fusão e revela a página. O zoom faz ícone + nome ocuparem a altura da tela (8 px de margem) e é igual em todos os capítulos. Nesses capítulos o campo `entrada` é ignorado, e a primeira cena deve estar boa quando a câmera sai, sem informação importante sob ela. Sem capa ou sem ícone para o capítulo, vale a `entrada` comum.
A voz guia diz o nome do capítulo (o título da seção do roteiro) antes do texto, e esse nome é a âncora da câmera: ela chega ao ícone enquanto o nome é dito (a duração da câmera acompanha o tempo dele, no mínimo 1,0 s no deslize e 1,2 s na abertura) e a página aparece logo depois. O primeiro trecho de cada capítulo é, portanto, o próprio nome.
