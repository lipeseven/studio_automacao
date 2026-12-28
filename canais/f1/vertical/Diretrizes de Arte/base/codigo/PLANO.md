# Singapura (F1 vertical): plano para assumir a construção

Escrito em 2026-12-23. Tarefa: montar o vídeo vertical completo (1080×1920, 60 fps) a partir do briefing.
Rodar os comandos na raiz do projeto.

## Ler antes, nesta ordem
1. `canais/f1/CLAUDE.md` e `canais/f1/vertical/CLAUDE.md` (fluxo de vídeo feito pelo chat) e `vertical/regras.md`.
2. `briefing.md` desta pasta, inteiro (seções 7, 8, 9 e 5 mandam nas cenas).
3. `canais/f1/vertical/Diretrizes de Arte/suzuka/docs/` (`PROGRESSO.md`, `folha_de_estilos.md`) e quadros de `suzuka_final_leve.mp4`. Suzuka é o piso de qualidade.

Não ler, alterar nem usar nada de `canais/f1/horizontal/`.

## Estado (2026-12-23)
Versão 2 pronta, esperando a avaliação do Felipe. A versão 1 (outro modelo) foi reprovada por ficar muito abaixo do Suzuka;
o vídeo e o código dela estão em `dados/videos/singapura/` (`singapura_final_v1.mp4`, `src_v1/`, `blocos_v1/`).
Saída: `dados/videos/singapura/singapura_final.mp4` e `singapura_final_leve.mp4`.
Voz do Felipe importada (160,4 s), sem alteração. Decisões dele: adaptar o mod; treino em 3D genérico; colete com tubos,
bomba e reservatório; final na última volta.

O que foi reescrito na versão 2:
- `cenas.ts`: todas as tomadas, com transições (íris, faixa, chicote, clarão, fusão) e gráficos 3D presos à cena.
- `corpo.ts`: pessoas em malha contínua com esqueleto (corredor, piloto, mecânico), sem rosto; `capacete.ts` e `colete.ts`.
- `sets.ts` (substitui `sala.ts`): vestiário, pedal, academia, sauna, gelo, camadas da roupa, bancada, documento, previsão, box.
- `extras.ts`: letras, termômetro, gota, os 19 pinos das curvas, calor no cockpit, radiografia do carro, cota e faixa do muro.
- `mundo.ts`, `palco.ts`, `luz.ts`: cidade, pôr do sol, foco de lente, bloom e as transições. `som.py`: efeitos nas tomadas novas.
- Pista: `ferramentas/preparar_singapura.py` tira do mod as curvas que não existem mais e redesenha a reta no lugar delas (19 curvas).
- Conferência rápida: `render.py singapura quadros ...` usa `ferramentas/folha.mjs` quando `video.json` tem `"lista": true`.

Para refazer a pista: `python ferramentas/preparar_singapura.py ../acervo/modelos3d/pistas/singapore dados/videos/singapura/public`
Os "Passos" abaixo são o plano original.

## Regra do Felipe sobre a voz
Quem manda a voz é o Felipe. Usar a gravação dele; não gerar, acelerar nem substituir por outra.

Arquivo: `C:\Users\Felipe\Downloads\ElevenLabs_2026-12-23T22_38_53_Paulo - Expressive and Confident_pvc_s50_sim75_v4.mp3`
(se houver um mais novo em Downloads, perguntar qual vale). O original é preservado.

## Passos
1. **Voz.** Converter para `canais/f1/vertical/dados/videos/singapura/public/voz.wav` (ffmpeg; substitui a guia) e rodar
   `node canais/f1/vertical/ferramentas/voz.mjs singapura --so-tempos`.
   Conferir a transcrição contra `narracao.txt`: o que estiver fora do roteiro é cortado; frase que faltar, pedir ao Felipe.
2. **Pista.** `ferramentas/preparar.py` foi escrito para Suzuka (nomes de malha e cores do mod) e a pasta de Suzuka tem
   `cache_kn5` + mod completo. Singapura tem só um `.kn5`: converter com `canais/f1/comum/ferramentas/kn5_para_glb.py`
   e adaptar a preparação. Conferir o traçado: tem de ser o de **19 curvas** (2023 em diante). Se for o de 23, ou se
   faltarem arquivos do mod, avisar o Felipe antes de seguir.
3. **Código.** Copiar `src/videos/suzuka/` para `src/videos/singapura/` sem apagar `briefing.md`, `narracao.txt`,
   `tempos_voz.json` e este plano (a cópia traz os de Suzuka por cima: não copiar esses). Reescrever o que é do assunto:
   cenas, tomadas, textos, trilha (`som.py`), `video.json` (`duracao` pela voz do Felipe), tracado.
4. **Conferir** com `python canais/f1/vertical/ferramentas/render.py singapura quadros ...` e `trecho ...`
   (Python da `.venv`). `quadros 3 --auditar` tem de dar 0 (carro sempre com sombra).
5. **Render:** `render.py singapura filme`, `python src/videos/singapura/som.py gerar` (dentro de `vertical/`),
   `render.py singapura final`. Conferir RAM e VRAM antes; uma tarefa pesada por vez.

## Regras que valem nas cenas
Corte na palavra; ação contínua em plano-sequência; sem som de motor; sem fogo, fumaça ou asfalto derretendo;
o colete não é ar-condicionado; texto na tela só o narrado (lista na seção 9 do briefing); 60 fps.

## Duração
Duração: o alvo do briefing é 120–140 s e a voz dele tem 160 s. A voz manda; avisar, não cortar.

## Gasto de tokens
O Felipe quer poupar: trabalhar direto, sem leituras amplas nem subagentes desnecessários. A qualidade e o que
ensina o estilo não são enxugados.
