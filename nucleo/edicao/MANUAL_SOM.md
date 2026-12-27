# Som: efeitos e música de fundo

Este formato tem som por cima da voz. Junto do `linha.json`, você entrega o `som.json` do capítulo, na mesma pasta. O sistema mistura tudo no fim, sobre o vídeo inteiro: não ponha áudio em peça nenhuma e não crie arquivo de som.

```json
{ "versao": 1,
  "efeitos": [
    { "cena": "c2", "em": "tempoPalavra", "som": "golpe", "nivel": -5 },
    { "cena": "c9", "em": "tempoVira", "desvio": 0.2, "som": "carro", "nivel": -10, "de": 2.2, "dura": 4.5, "entra": 0.6, "sai": 1.1 }
  ],
  "musica": [
    { "som": "tensao", "de": { "cena": "c1" }, "ate": { "cena": "c4", "em": "inicio", "desvio": 0.8 }, "nivel": -18, "pula": 4, "entra": 0.6, "sai": 1.6 }
  ] }
```

## Efeito
- `som`: id da lista do pedido. Só existem os da lista.
- `cena` e `em`: o instante. `em` é um campo de tempo da cena (com `tempo` no nome), `inicio` ou `fim`; em lista de instantes, `temposEntrada.0` é o primeiro. `desvio` soma segundos (pode ser negativo). Nunca escreva um segundo solto: preso ao campo, o som acompanha a troca de voz e a edição da cena.
- O ponto forte do som cai exatamente nesse instante; não desconte nada. `ataque` só quando você quer outro ponto da gravação ali.
- `nivel`: dB contra a voz. 0 é a altura da voz; use valores negativos.
- `de` e `dura`: o pedaço de uma gravação longa (obrigatório `dura` se sobram mais de 6 s). `entra` e `sai`: segundos de entrada e saída suaves.

## Música
- Em trechos, não no vídeo inteiro. `de` e `ate` são instantes como os do efeito; `pula` são os segundos do começo da gravação que não tocam; o trecho precisa caber no que sobra dela. Uma música por vez.
- `nivel` de -10 para baixo. Ela já recua sozinha enquanto há fala. O silêncio também é escolha.

## Som que falta na lista
Só quando o pedido oferece. No `som.json`, ao lado de `efeitos`:
`"faltam": [{ "cena": "c5", "em": "tempoBate", "nivel": -8, "busca": "metal door slam", "uso": "porta da garagem fechando" }]`
O sistema procura depois da montagem (acervo, depois Freesound), só CC0 e CC BY, e põe o som na cena para o Felipe confirmar. `busca` são 2 a 4 palavras em inglês do que se ouve; `uso`, em português, é para que serve. Até 3 por capítulo, só efeitos curtos, e contam no teto. O que não é achado fica de fora: não dependa dele.

## Critério
- O efeito marca o que muda na tela, no mesmo instante: algo que entra, gira, bate, se abre. Corte seco comum fica sem som.
- Varie: não repita o mesmo som em cenas seguidas quando outro serve. O mais forte fica para as poucas viradas.
- Sem som que sirva, deixe sem (ou peça em `faltam`): nunca um substituto parecido. O pedido diz o máximo de efeitos do capítulo; é teto, não meta.
- As regras de som do canal valem mais que este manual.
- Antes de entregar, confira: cada `cena` existe no `linha.json` e cada `em` é um campo de tempo que ela tem mesmo em `props`.
