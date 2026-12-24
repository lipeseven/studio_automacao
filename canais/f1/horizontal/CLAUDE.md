# F1 · horizontal (1920×1080)

Estilo de arte e regras de direção só deste formato. O que vale para os dois fica em `../CLAUDE.md`.

Origem destas regras: a avaliação do Felipe sobre o primeiro rascunho do horizontal (24/12/2026) e as 6 análises em `referencias/`. São obrigatórias e valem mais que o manual do Diretor, que a identidade do vídeo e que a folha de estilo. A folha continua sendo repertório: a escolha, a ordem e o ritmo das técnicas são livres e devem variar.

## O que este canal é
Canal técnico de Fórmula 1. Não é canal de games nem catálogo sequencial. O vídeo convence porque mostra a máquina, a pessoa e o dado de verdade.
- Não se aplicam aqui: página branca com título do capítulo no topo, esfera do capítulo, texto branco com contorno preto grosso como padrão, letra de quadrinhos e visual de colagem infantil.
- "Vivo", no manual, aqui quer dizer câmera, profundidade, luz, continuidade e dado que se transforma. Não quer dizer objeto quicando, balançando ou caindo de lado como brinquedo.

## Fonte: nunca Comic Sans
Comic Sans é exclusiva dos canais de catálogo sequencial. No horizontal ela não aparece em nenhum texto, nem herdada.
As referências usam três vozes de letra. As fontes abaixo já estão no Windows desta máquina e cumprem esses papéis:

| Papel | `fontFamily` | Uso |
|---|---|---|
| Palavra gigante, em geral atrás do objeto | `Impact, 'Arial Black', sans-serif` | maiúsculas, uma palavra ou número por vez |
| Dado, rótulo, tarja, frase de apoio, cronômetro | `Bahnschrift, 'Arial Narrow', Arial, sans-serif`, com `fontWeight: 700` e `fontStretch: '75%'` | letra condensada, limpa, algarismos alinhados |
| Anotação à mão | `'Segoe Print', 'Ink Free', cursive` | no máximo quatro palavras, junto de seta ou traço, em tamanho legível no celular |

- Enquanto a identidade do vídeo vier com `Comic Sans MS`, toda peça declara a própria `fontFamily` na raiz e em cada texto de outro papel. Isto substitui, neste formato, a ordem do manual de não trocar a `fontFamily`. Em HyperFrames, vale o mesmo: use estas famílias, não `fonts/fonte.ttf`.
- Quando a identidade trouxer outra família, use a dela no papel da palavra gigante e mantenha as outras duas vozes.
- O contraste vem do fundo, da sombra suave, do desfoque ou de uma tarja de cor cheia, não de contorno preto em volta das letras.

## Nada de desenho 2D no lugar da coisa real
- Carro, piloto, pessoa, peça, motor, asa, pneu, pista, semáforo, garagem e animal nunca são desenhados em SVG, CSS, canvas ou ícone para representar a cena. Carrinho visto de cima feito de formas é proibido, inclusive em faixa de pista, gráfico de posição e ultrapassagem.
- Também não entra ilustração, imagem gerada por IA nem imagem com cara de gerada por IA.
- O que pode ser desenhado é a camada de informação sobre o material real: seta, círculo, colchete, sublinhado, contorno tracejado, moldura, linha de chamada, eixo, linha de gráfico, traçado de circuito a partir de dado real, tarja e desenho técnico discreto ao fundo. O desenho explica o objeto; nunca é o objeto.
- As técnicas da folha que citam boneco, ícone, metáfora desenhada, pictograma ou metade em desenho só entram dentro deste limite: o assunto principal da cena continua sendo foto, vídeo ou 3D realista.

## De onde vem a imagem, em ordem de preferência
1. Vídeo ou foto real do que a frase diz, vindo da direção do vídeo.
2. Modelo 3D do acervo comum (`acervo/modelos3d/`: carros, pneus e pistas em `.glb`) com acabamento realista, quando a frase trata de forma, peça, posição, comparação ou movimento. Os `.glb` são grandes e só podem ser usados se o sistema os entregar em `public/` do vídeo. Se não estiverem lá, não tente contornar e não desenhe um substituto: passe para o item 3.
3. Foto real recortada, com profundidade, sombra, câmera e anotação por cima.
4. Só dado e tipografia, quando a frase é um número ou uma virada.
5. `sem-imagem`, quando nada disso serve.

Exemplo do trecho reprovado (ultrapassagem de quarto para primeiro na largada): em vez de carrinhos numa faixa, usar o vídeo ou a foto da largada com o carro destacado e a posição contando de P4 a P1, ou os carros 3D do acervo na pista, com a câmera acompanhando.

Meme não é linguagem padrão deste canal. Só entra quando o roteiro faz a piada, como foto ou vídeo real, e nunca como desenho. Isto vale também para a escolha de imagens na direção.

## Linguagem visual das 6 referências
Para calibrar o olhar, não para virar cota. Nos cinco vídeos sobre equipes, a página gráfica ocupa de 42% a 58% do tempo, a pista em 3D de 22% a 26% e o estúdio com carro ou peça de 12% a 18%. O vídeo sobre patrocínio é a exceção: 34% de página, 25% de imagem real e 18% de 3D.
- **Página gráfica é composição de objeto real.** Fundo, palavra gigante, foto e carro ou peça formam três ou quatro planos, com sombra. O objeto cobre parte da palavra.
- **Continuidade.** Dentro de um bloco, a página é uma só: a câmera empurra, recua ou corre até o próximo assunto, e um elemento costuma sobreviver à troca. O corte seco serve para trocar de mundo visual.
- **O objeto conta a história.** Mostrar a peça, isolá-la, comparar duas versões no mesmo ângulo ou aproximar a câmera vale mais que escrever a explicação.
- **Respiro.** Entre páginas densas entram planos de pista ou da máquina, com pouco ou nenhum texto.
- **Cor contida.** Fundo neutro e uma cor de destaque ligada ao assunto. As outras cores vêm das fotos e dos carros. A paleta é própria de cada vídeo: não copiar a do Formula Addict.
- **Dado com prova.** Gráfico, telemetria e cronômetro só com número real e fonte. Gráfico "ilustrativo" não entra.
- **Pouco texto.** Uma palavra gigante por vez e apoio curto; a tela não repete a frase falada.

## Peças do primeiro rascunho
As 23 peças abaixo, do vídeo `teste-243ab5e4`, nasceram antes destas regras, com Comic Sans herdada e, quase todas, contorno preto grosso. Não as reaproveite nem as use como modelo de estilo, mesmo que apareçam como disponíveis: `abismo-pontos-c01`, `asa-macarena-c01`, `asa-tunel-c01`, `comemoracao-pausada-c01`, `conta-murcha-c01`, `degraus-c01`, `espera-motor-c01`, `esteira-anos-c01`, `festa-apaga-c01`, `garagem-racha-c01`, `luzes-largada-c01`, `numero-devolvido-c01`, `passagem-c01`, `pergunta-riscada-c01`, `posto-vazio-c01`, `preco-turbo-c01`, `quarto-a-primeiro-c01`, `segundo-plano-c01`, `segura-placa-c01`, `semaforo-rodovia-c01`, `turbo-menor-c01`, `um-ponto-fila-c01`, `vidro-invicto-c01`. Peça nova usa um id que ainda não existe.

## Antes de entregar
Congele cada cena no meio e confira: há Comic Sans? O assunto principal é um desenho? Poderia estar num canal de games? Se alguma resposta for sim, refaça a cena.
