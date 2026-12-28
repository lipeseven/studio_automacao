# Suzuka (vídeo vertical completo): progresso

Código: `Canais/F1/vertical/testes_arte/suzuka/`. Dados e saídas: esta pasta. Cópia do teste aprovado (cores v2): `src_teste_v2/`.

## Feito
- `preparar.py`: circuito inteiro (`public/circuito.bin` + `circuito.json`), altura do piso em (metro, lado), torcida, árvores.
- `src/`: `mundo_suzuka.ts` (cenário), `carros.ts` (atual, anos 60, fim dos anos 80), `luz.ts`, `palco.ts` (estado por quadro), `rig.ts` (câmeras), `cenas.ts` (tomadas, corte na palavra), `prancheta.ts`, `elenco.ts` (pessoas, galpão, bandeira), `volumes.ts` (spray, poeira), `Filme.tsx` (textos e legenda).
- `som.py`: música e efeitos gerados no PC, mixagem.

## Como renderizar (na raiz do projeto)
    .venv\Scripts\python.exe Canais\F1\vertical\testes_arte\suzuka\render.py quadros 1.5 7 12.3 --nome x   (folha em conferencia/)
    .venv\Scripts\python.exe Canais\F1\vertical\testes_arte\suzuka\render.py trecho 12.9 17.2 --nome y     (prévia sem áudio)
    .venv\Scripts\python.exe Canais\F1\vertical\testes_arte\suzuka\render.py filme --am 10                 (blocos de 5 s em blocos/, só os que faltam)
    .venv\Scripts\python.exe Canais\F1\vertical\testes_arte\suzuka\som.py gerar                             (uma vez)
Juntar os blocos: lista `blocos/lista.txt` + `ffmpeg -f concat`, depois `som.py mixar <mudo.mp4> <suzuka_final.mp4>`.
Mudou uma tomada: apague só os blocos dela em `blocos/` e rode `filme` de novo.

## Versão 1 (2026-12-22): entregue
- `suzuka_final.mp4` (1080x1920, 60 fps, 138,6 s, com áudio) e `suzuka_final_leve.mp4` (720x1280, abaixo de 30 MB).
- Falta: a avaliação do Felipe. O áudio foi conferido por medição e transcrição, não de ouvido.
- Nada foi commitado.

## Versão 2 (2026-12-22): 5 ajustes do Felipe, entregue
- Sombra do carro: o mapa fino seguia o `foco` da tomada, não o carro. Agora existe `e.focoCarro`; `render.py quadros 3 --auditar` percorre o filme e lista carro no quadro sem sombra (tem de dar 0 tomadas).
- 1990: toque, brita e subida viraram um plano-sequência (tomada 11c). 130R: câmera atrás do carro. Letreiro "CURVAS EM S". Sem som de carro (`som.py`).
- A versão anterior está em `suzuka_final_v1.mp4`, `suzuka_final_leve_v1.mp4` e `blocos_v1/`.
