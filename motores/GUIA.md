# Guia de escolha do motor

O diretor escolhe por cena. Ele recebe este critério pelo `nucleo/edicao/MANUAL.md` ("Que motor usar"), não por este arquivo: mudou um, mude o outro. O `CLAUDE.md` do canal pode contrariar este guia.

| Ordem | Situação | Caminho |
|---|---|---|
| 1 | A cena pode ser desenhada inteira em canvas (gráficos, números, mapas, 3D, partículas) | Render direto (`motores/direto/`), cerca de 5x mais rápido |
| 2 | Layout em HTML com vídeo e fotos, peças com campos editáveis, sincronia por quadro | Remotion |
| 3 | Coreografia de animação em GSAP, cena em HTML que se beneficia do `check` | HyperFrames |

Preferências 2 e 3 são provisórias: transições e motion ainda não foram comparados.

## Todo bloco
- 60 fps e saída normalizada por `motores/comum/video.mjs` antes de emendar. Informar o número de quadros.
- Um bloco usa um motor só; troca de motor só em corte.
- Fontes vão junto no projeto (o HyperFrames não usa as do sistema de forma confiável).
- Remotion: `--color-space=bt709 --hardware-acceleration=if-possible`; 3D com `--gl=angle`.
- HyperFrames: `--gpu --browser-gpu --fps 60`; `HYPERFRAMES_NO_TELEMETRY=1` e `HYPERFRAMES_SKIP_SKILLS=1`.

## Atalho do Remotion (automático, em `motores/remotion/render.mjs`)
- Não escolher à mão: o modo `auto` mede os dois caminhos na primeira vez de cada bloco, confere a imagem e lembra.
- Para o bloco poder usar o atalho, vídeo entra por `<Video>` de `@remotion/media`, não por `OffthreadVideo` (ainda não testado).
- CSS 3D pesado e muitas cenas vivas ao mesmo tempo tendem a ficar no render normal ou ganhar pouco.
- O canal precisa de `src/composicoes.ts` (contrato no topo do `render.mjs`).
