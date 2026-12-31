# Instrução para o Diretor Geral: a publicação do vertical do F1 precisa ensinar o próximo vídeo

Pedido do Felipe. Mexe no núcleo (`nucleo/publicacao`), por isso não é feito na sessão do vertical.

## Problema
Na publicação de um card com montagem própria, a Oficina só propõe regras a partir de `ajustes.json` e das notas, e depois
apaga a pasta do card. Com isso se perdem:
1. o código do vídeo, que é o mais atual e deveria ser o ponto de partida do próximo;
2. a atualização do documento de direção de arte (`canais/f1/vertical/direcao_de_arte.md`), que ninguém reescreve.

## O que fazer
1. **Gancho de publicação no contrato da montagem própria** (`nucleo/edicao/propria.mjs`): o módulo do canal pode exportar
   `aoPublicar({ video, dir, passo })`. A publicação o chama como um passo a mais, **antes de `apagar`**. Se falhar, a pasta
   não é apagada e o passo continua de onde parou.
2. **Documento de direção de arte:** o módulo declara qual é o documento (ex.: `export const DIRECAO`). Depois que o Felipe
   decide as regras do vídeo, o Opus propõe o documento novo: a regra nova substitui a que contradiz, não se empilha.
   O Felipe vê o que entrou e o que saiu e aprova. Só o aprovado é gravado. A espera não trava a publicação.
3. O canal (sessão do vertical) escreve o `aoPublicar` dele, que promove o `codigo/` do card a vídeo-base
   (`vertical/Diretrizes de Arte/base/`). O núcleo não conhece essa pasta.

## Cuidados
- O gancho e o documento são opcionais: canal que não os declara publica como hoje, e o horizontal não muda.
- Passo demorado aparece na Fila e tem retorno visual no card.
- Teste em `testes/`: falha no `aoPublicar` não apaga a pasta.

## Pronto quando
Publicar um card do vertical deixa o vídeo-base igual ao código publicado e mostra a proposta de `direcao_de_arte.md`.
