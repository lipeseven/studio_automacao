# Instrução para o Diretor Geral: o vertical não tem capa

Pedido do Felipe (31/12/2026). A capa do vídeo vertical é sempre feita por fora da Oficina. Mexe no núcleo e no painel,
por isso não é feito na sessão do vertical.

## Problema
A esteira vertical exige capa montada e aprovada: o card não sai do Roteiro sem ela, e a publicação falha sem `capa.png`.

## O que fazer
Na esteira vertical (formato, de qualquer canal), tirar a capa por inteiro. O horizontal não muda.

1. **Passo Roteiro:** o card segue com roteiro aprovado e áudio, sem capa.
   - `nucleo/roteiro/index.mjs`: a condição que avança o passo e a situação "aguardando a capa".
   - `nucleo/voz/index.mjs`: a condição que corta o áudio e avança no vertical.
   - `nucleo/videos/passos.mjs`: o texto de ajuda do passo vertical ("texto, capa e áudio pronto").
2. **Tela do vídeo** (`app/web/src/Video.jsx`): sem o painel Capa, sem o item "Aprove a capa" em "Precisa de você" e sem
   "capa" no texto de "Envie o áudio".
3. **Publicação:**
   - `nucleo/publicacao/index.mjs`: o resumo não exige nem confere `capa.png`; a apagada da pasta segue só com o resumo conferido.
   - `nucleo/publicacao/youtube.mjs`: a pasta `final/` sai só com o vídeo, sem capa nem capa B.
   - `app/web/src/Youtube.jsx`: sem o botão "Criar capa B".
4. **Quadro:** o card publicado sem capa mostra o título e o resumo, sem imagem quebrada.
5. **CLAUDE.md:** atualizar a seção "Vertical: esteira de 4 passos" (capa fora das condições do Rascunho).

## Cuidados
- Card vertical que já existe (Hungria, no Roteiro) tem `capa/capa.json` e capa pendente: não pode ficar preso por isso.
- A abertura com câmera da capa não se aplica à montagem própria; conferir que nada dela depende da capa.
- Teste em `testes/`: card vertical avança e publica sem capa; card horizontal continua exigindo.

## Pronto quando
Um card vertical vai do Roteiro à Publicação sem mostrar nem pedir capa, e o horizontal se comporta como hoje.
