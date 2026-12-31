# F1 · vertical (1080×1920, 60 fps)

Estilo de arte e regras de direção só deste formato. O que vale para os dois fica em `../CLAUDE.md`; nada daqui passa para o horizontal.

## A régua: `direcao_de_arte.md`
Documento único e vivo: traço, câmera, luz, ritmo, som, carro, pista, o que já deu errado e o passo a passo do Diretor. Ler inteiro antes de dirigir.
Todo vídeo parte do **vídeo-base** (`Diretrizes de Arte/base/codigo/`, o código do último vídeo iterado; hoje, Monza) e sai no mínimo no nível dele.
Pedido do Felipe que vale para os próximos vídeos entra no documento no lugar do que contradiz.

## Carros na pista
Nosso carro é sempre o do canal. Os rivais são o mesmo modelo, com cores diferentes em tudo (carro, capacete e viseira), um desenho por dupla (equipe é par), e pneus variados: duro, médio e macio; com chuva, os de chuva. Nem todo take precisa do grid cheio (22), mas largada, ultrapassagens e disputas levam mais carros, para não parecer pista vazia. O grid está em `src/comum/grid_ef1.ts` (exemplo em `src/videos/teste_grid/`).

## Traçado da pista
`src/comum/tracado_ef1.ts`: volta inteira do alto, contorno do trecho aceso, marcos das curvas e a câmera a prumo. As bordas do asfalto vêm de `contorno.json`; para pista nova: `python ferramentas/contorno.py dados/modelos3d/pistas/<pista>`.

## Batida
`src/comum/batida.ts`: escapada, peças que se soltam, lataria amassada, cacos, barreira de pneus, brita e poeira, para qualquer carro. O uso está no começo do arquivo.

## Volante
O carro usa o volante do RB22 adaptado ao nosso traço (`src/comum/volante_ef1.ts`; refazer com `dados/modelos3d/volante/fazer.ps1`). Botões e seletores só se mexem quando o briefing pedir.

## Efeitos de corrida
`src/comum/efeitos_ef1/`: spray e asfalto molhado só com chuva; gotas na lente só na perseguição com chuva; freio em brasa também no seco; faísca é rara e preciosa (rajada de meio segundo, uma ou duas no vídeo, só em fim de reta ou compressão); placar de posição e km/h nas disputas. O uso está no `index.ts`.

## Onde está cada coisa
| Pasta | O que é |
|---|---|
| `src/videos/<video>/` | código do vídeo (`Filme.tsx`, mundo, carros, câmeras, `cenas.ts`), `som.py`, `narracao.txt`, `tempos_voz.json`, `video.json` (duração) |
| `direcao_de_arte.md` | a régua de qualidade |
| `src/comum/` | kit (legenda, fonte), fonte 3D, traçado, carro, grid, batida, efeitos, pessoas (`corpo.ts`) e capacete (`capacete.ts`): compartilhado entre os vídeos verticais |
| `src/video/` | cena por plano (`Vertical.tsx`) e infográficos do método anterior; serve de repertório |
| `ferramentas/` | `render.py`, `voz.mjs`, `preparar*.py` (pista no estilo desenho), `contorno.py` (bordas do asfalto), `gerador.py` (música e efeitos) |
| `sfx/` | banco de efeitos (`banco/`, só na máquina) e a busca no Freesound: `python sfx/freesound.py buscar` / `baixar` (chave `FREESOUND_API_KEY` no `.env`; só CC0 e CC BY, créditos em `catalogo.json`) |
| `dados/videos/<video>/` | voz, malhas, sons, blocos e o vídeo final; fora do git |
| `dados/modelos3d/` | cópias adaptadas ao vertical: `bonecos/` (`equipe/fazer.ps1`), `capacete/`, `carro/` (`pintura/fazer.ps1`), `pistas/` (malhas prontas); fora do git |
| `../comum/` e `../acervo/modelos3d/` | modelos 3D e Assetto Corsa, comuns aos dois formatos (ver `../CLAUDE.md`) |

## Pela Oficina
O vídeo é feito só pela Oficina (`montagem.mjs`): o código parte do vídeo-base; tudo fica na pasta do card (`dados/videos/<card>/codigo/` e `montagem/`), a voz é o áudio do Felipe e só os blocos de 5 s que mudaram são refeitos. O Diretor não roda comandos e não gera áudio (banco e música do canal).
Monza e Hungaroring têm entrada em `PISTAS`, com cenário próprio (o de partida do Hungaroring é `src/videos/teste_hungaroring/`; a velocidade dela é calculada, não medida). As outras se registram sozinhas, pelo `pista.json` da pasta delas.

### Botão "Pista no acervo"
O Felipe põe o mod em `../acervo/modelos3d/pistas/<pista>/` e aperta o botão do aviso. A Oficina (`pista_no_acervo.mjs`, `preparar_pista.mjs`) confere e prepara: malhas já prontas são só conferidas e registradas; pista com script (`preparar_<pista>.py`) roda ele; mod novo tem o script escrito pelo Opus a partir do mais recente, com a ficha do mod (`ficha_do_mod.py`), até 3 tentativas. Depois vêm `contorno.py` e `conferir_pista.py` (volta fechada, comprimento oficial, malhas, contorno, planta).
Os originais não mudam: o trabalho é numa cópia do mod em `dados/modelos3d/pistas/.preparo/` (apagada no fim), os scripts rodam presos a ela (`rodar_protegido.py`) e a impressão dos originais (tamanho, data e hash) é conferida no fim; se algo mudou, o preparo falha.
O preparo entrega a pista e o entorno do mod. O cenário (relevo, mata ou cidade, bandeiras, letreiros), a lista `CURVAS` e os metros das tomadas são do Diretor, no vídeo.
Os testes em `src/videos/` são exemplos de código. Para renderizar um deles, pôr em `dados/videos/<teste>/public/` as malhas da pista e os modelos listados em `MODELOS` (`montagem.mjs`).

## Vídeo novo (pelo chat)
O roteiro chega como **briefing** (`EXPLICANDO F1 — BRIEFING DE PRODUÇÃO`, seções numeradas, sempre o mesmo esqueleto):
`node ferramentas/briefing.mjs "<arquivo.txt>" <video>` grava `narracao.txt` (só a seção 1, o que é falado) e `briefing.md`.
Ler o briefing inteiro antes de dirigir: destaques por trecho (7), estilo (9) e evitar (5) mandam nas cenas; pausas (8) na voz;
fatos e fontes (4, 6) na conferência. Os pontos para o Felipe decidir (3) são perguntados a ele antes de montar.

1. Copiar `Diretrizes de Arte/base/codigo/` para `src/videos/<video>/` (a mesma profundidade: os imports continuam valendo), as malhas e os modelos para `dados/videos/<video>/public/`, e reescrever o que é do assunto (roteiro, cenas, tomadas, textos, trilha).
   O que servir para os próximos vai para `src/comum/`.
2. Com a `narracao.txt` do briefing, rodar `node ferramentas/voz.mjs <video>`; ajustar `duracao` em `video.json`.
3. Conferir com `python ferramentas/render.py <video> quadros 1.5 7 12 --nome x` e `... trecho 12 17`.
4. `python ferramentas/render.py <video> filme`, depois `python ferramentas/render.py <video> final`.
   Mudou uma tomada: apagar só os blocos dela em `dados/videos/<video>/blocos/`.

Python é sempre o da raiz (`.venv\Scripts\python.exe`). Render é tarefa pesada: conferir RAM e VRAM antes, uma por vez.

## Refazer a pista de Suzuka
`python ferramentas/preparar.py ../acervo/modelos3d/pistas/suzuka/cache_kn5 ../acervo/modelos3d/pistas/suzuka/rt_suzuka/rt_suzuka dados/modelos3d/pistas/suzuka`

## Limites de hoje
- **Pista nova:** pelo botão "Pista no acervo". À mão, no chat: nunca passar o caminho do acervo como saída; copiar o mod e rodar `python ferramentas/rodar_protegido.py <pasta de trabalho> ferramentas/preparar_<pista>.py <cópia do mod> <saída>`, depois `contorno.py`.
- **Música nova:** `gerador.py` usa o Stable Audio Open já baixado na máquina (placa de vídeo).
