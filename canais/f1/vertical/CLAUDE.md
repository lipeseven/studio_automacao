# F1 · vertical (1080×1920, 60 fps)

Estilo de arte e regras de direção só deste formato. O que vale para os dois fica em `../CLAUDE.md`; nada daqui passa para o horizontal.

## Ponto de partida: o vídeo de Suzuka
Vídeo pedido pelo chat (sem a Oficina) parte do de Suzuka, aprovado pelo Felipe: **no mínimo naquela qualidade, e a partir dele só se melhora.**
Antes de começar, assistir a `Diretrizes de Arte/suzuka/suzuka_final_leve.mp4` (quadros com ffmpeg) e ler `Diretrizes de Arte/suzuka/docs/`
(`PROGRESSO.md` conta o que foi feito e o que o Felipe pediu para corrigir) e `Diretrizes de Arte/docs/folha_de_estilos.md`.

Regras que saíram dos ajustes dele: corte sempre na palavra; o carro sempre com sombra (`render.py <video> quadros 3 --auditar` tem de dar 0);
sequência de ação contínua em plano-sequência; sem som de motor de carro;
pessoa com pescoço em proporção humana, nunca pescoçuda: usar `src/comum/corpo.ts` (queixo a uns 8 cm da linha dos ombros) e conferir de perto, com e sem capacete.

## Carros na pista
Nosso carro é sempre o do canal. Os rivais são o mesmo modelo, com cores diferentes em tudo (carro, capacete e viseira), um desenho por dupla (equipe é par), e pneus variados: duro, médio e macio; com chuva, os de chuva. Nem todo take precisa do grid cheio (22), mas largada, ultrapassagens e disputas levam mais carros, para não parecer pista vazia. O grid está em `src/comum/grid_ef1.ts` (exemplo em `src/videos/teste_grid/`).

## Volante
O carro usa o volante do RB22 adaptado ao nosso traço (`src/comum/volante_ef1.ts`; refazer com `dados/modelos3d/volante/fazer.ps1`). Botões e seletores só se mexem quando o briefing pedir.

## Efeitos de corrida
`src/comum/efeitos_ef1/`: spray e asfalto molhado só com chuva; gotas na lente só na perseguição com chuva; freio em brasa também no seco; faísca é rara e preciosa (rajada de meio segundo, uma ou duas no vídeo, só em fim de reta ou compressão); placar de posição e km/h nas disputas. O uso está no `index.ts`.

## Onde está cada coisa
| Pasta | O que é |
|---|---|
| `src/videos/<video>/` | código do vídeo (`Filme.tsx`, mundo, carros, câmeras, `cenas.ts`), `som.py`, `narracao.txt`, `tempos_voz.json`, `video.json` (duração) |
| `src/comum/` | kit (legenda, fonte), fonte 3D, logos, pessoas (`corpo.ts`) e capacete (`capacete.ts`): compartilhado entre os vídeos verticais |
| `src/video/` | cena por plano (`Vertical.tsx`) e infográficos do método anterior; serve de repertório |
| `ferramentas/` | `render.py`, `voz.mjs`, `preparar.py` (pista no estilo desenho), `gerador.py` (música e efeitos) |
| `sfx/` | banco de efeitos (`banco/`, só na máquina) e a busca no Freesound: `python sfx/freesound.py buscar` / `baixar` (chave `FREESOUND_API_KEY` no `.env`; só CC0 e CC BY, créditos em `catalogo.json`) |
| `dados/videos/<video>/` | voz, malhas, sons, blocos e o vídeo final; fora do git |
| `dados/modelos3d/` | cópias adaptadas ao vertical: `bonecos/` (`equipe/fazer.ps1`), `capacete/`, `carro/` (`pintura/fazer.ps1`); fora do git |
| `../comum/` e `../acervo/modelos3d/` | modelos 3D e Assetto Corsa, comuns aos dois formatos (ver `../CLAUDE.md`) |

## Pela Oficina
O vídeo é feito só pela Oficina (`montagem.mjs`): o código parte de `Diretrizes de Arte/base/` (o de Singapura; aceita a folha de quadros e a auditoria), com Suzuka como régua de qualidade; tudo fica na pasta do card (`dados/videos/<card>/codigo/` e `montagem/`), a voz é o áudio do Felipe e só os blocos de 5 s que mudaram são refeitos. O Diretor não roda comandos e não gera áudio (banco e música do canal). Nas pastas `src/videos/` e `dados/videos/` abaixo ficam os vídeos feitos pelo chat.

## Vídeo novo (pelo chat)
O roteiro chega como **briefing** (`EXPLICANDO F1 — BRIEFING DE PRODUÇÃO`, seções numeradas, sempre o mesmo esqueleto):
`node ferramentas/briefing.mjs "<arquivo.txt>" <video>` grava `narracao.txt` (só a seção 1, o que é falado) e `briefing.md`.
Ler o briefing inteiro antes de dirigir: destaques por trecho (7), estilo (9) e evitar (5) mandam nas cenas; pausas (8) na voz;
fatos e fontes (4, 6) na conferência. Os pontos para o Felipe decidir (3) são perguntados a ele antes de montar.

1. Copiar `Diretrizes de Arte/suzuka/codigo/` para `src/videos/<video>/` e reescrever o que é do assunto (roteiro, cenas, tomadas, textos, trilha).
   O que servir para os próximos vai para `src/comum/`.
2. Com a `narracao.txt` do briefing, rodar `node ferramentas/voz.mjs <video>`; ajustar `duracao` em `video.json`.
3. Conferir com `python ferramentas/render.py <video> quadros 1.5 7 12 --nome x` e `... trecho 12 17`.
4. `python ferramentas/render.py <video> filme`, depois `python src/videos/<video>/som.py gerar` e `python ferramentas/render.py <video> final`.
   Mudou uma tomada: apagar só os blocos dela em `dados/videos/<video>/blocos/`.

Python é sempre o da raiz (`.venv\Scripts\python.exe`). Render é tarefa pesada: conferir RAM e VRAM antes, uma por vez.

## Refazer a pista de Suzuka
`python ferramentas/preparar.py ../acervo/modelos3d/pistas/suzuka/cache_kn5 ../acervo/modelos3d/pistas/suzuka/rt_suzuka/rt_suzuka dados/videos/<video>/public`

## Limites de hoje
- **Pista nova:** `preparar.py` foi escrito para Suzuka (nomes de malha e cores do mod). Outra pista exige o mod dela em `../acervo/modelos3d/pistas/` e adaptar o script.
- **Música nova:** `gerador.py` usa o Stable Audio Open já baixado na máquina (placa de vídeo).
