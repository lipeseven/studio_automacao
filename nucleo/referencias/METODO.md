# Análise profunda de um vídeo como referência de estilo

Método único para todos os canais.
`<refs>` é a pasta `referencias/` do canal (ou do formato, quando o canal tem mais de um).

## 0. Princípios
- Inspiração, não cópia. Extrair mecânicas, ritmo e estruturas. Nunca texto, arte, música ou identidade.
- Ler tudo. Todas as folhas de cena, sem amostra. Ver o vídeo inteiro, mesmo quando o foco é uma parte.
- Medir antes de opinar. Toda afirmação sobre ritmo ou som sai de número ou de quadro, com tempo (m:ss).
- Somar. A referência cobre lacunas. Não substitui o que já foi aprovado.
- Repertório, não regra. Nada vira checklist obrigatório.
- Roteiro conta tanto quanto imagem e som.

## 1. Entrada
Antes de começar, registrar:
- Link autorizado e foco pedido. O foco pesa a análise, mas não a limita.
- Título, canal, duração, fps, resolução, idioma e data de publicação.
- Views contra inscritos, com a data da leitura. Mostra se o vídeo viralizou acima do tamanho do canal.

Uma pasta por vídeo (`<refs>/<id>/`), com o `video.mp4` dentro. Para baixar: `yt-dlp --js-runtimes node`.

## 2. Medição automática (local, sem cota)
`python nucleo/referencias/medir.py <refs>/<id>` pela `.venv`. Cada etapa tem cache. Um vídeo por vez na GPU. Sons próprios do assunto vão em `sons.json` do canal.

| Etapa | Como | Saída |
|---|---|---|
| Transcrição | faster-whisper `large-v3-turbo`, tempo por palavra; idioma em `MEDIR_LANG` (padrão `en`) | `transcricao.json`, `transcricao.txt` |
| Separação de áudio | Demucs `htdemucs`: voz, bateria, baixo, outros | `som/*.flac` |
| Cortes | diferença quadro a quadro em 160x90, pixel e histograma; separa corte seco de transição suave (0,2 s ou mais) | `cortes.json` |
| SFX | picos 8 dB acima do fundo, sem a voz, classificados pelo CLAP; tipo, confiança e volume contra a voz | `eventos.json` |
| Leito musical | janelas de 10 s: tipo e volume contra a voz | `eventos.json` |
| Batida | onsets da bateria e BPM a cada 30 s | `batida.json` |
| Alinhamento | cada corte contra palavra, início de frase, batida e SFX | `cenas.json`, `tabela.txt` |
| Quadros | início de cada cena; meio se passa de 1,5 s; fim se passa de 5 s; 12 quadros por transição | `quadros/`, `seq/` |
| OCR | texto de tela (confiança acima de 0,6) | `ocr.json` |
| Folhas | grades 4x3 numeradas e com tempo | `folhas/` |

## 3. Leitura dos números
Abrir `tabela.txt` e calcular:
- Número de cenas, duração média e mediana.
- Palavras por minuto e tamanho das frases.
- Percentual do tempo por tipo de cena.
- Volume integrado (LUFS) e distância do leito para a voz. O LUFS não sai do `medir.py`: medir à parte com o filtro `ebur128` do FFmpeg.

Armadilhas:
- Comparar com o acaso. Corte perto da batida só vale se a proporção passar bem da que o acaso daria.
- "Corte na palavra" engana. O script não calcula o acaso para palavras. Em fala rápida, quase qualquer instante fica perto de uma palavra, então proporção alta não prova sincronia.
- Rótulo do CLAP é palpite. "vazamento_voz" não é SFX. Conferir no áudio separado antes de afirmar.
- Corte detectado não é cena. Câmera rápida, flash e glitch enganam o detector. Conferir nas sequências.

## 4. Leitura visual
### 4.1 Folhas de cena: todas
Anotar por faixas em `notas_folhas_cena.md` (ex.: "#13-26: gráfico se desenhando"). Por cena, observar:
- Tipo: imagem real, gráfico, mapa, 3D, cartão, documento, texto gigante, tela dividida.
- Composição: o que domina, onde fica, quanto ocupa, o que é respiro.
- Cor e fundo: paleta, textura, e o que cada cor significa.
- Tipografia: peso, largura, tamanho na tela, posição, se fica atrás ou à frente do sujeito.
- Material: origem provável, tratamento (moldura, sombra, desfoque, P&B), crédito.
- Elementos de prova: documento, áudio, manchete, dado.

### 4.2 Sequências: pelo menos 25
Quadro parado não mostra movimento. Para cada mecânica boa, descrever:
- O que entra, de onde e em quantos segundos.
- Como assenta (overshoot, inclinação, sombra).
- O que o resto faz ao mesmo tempo.
- Como sai e como liga na próxima cena (match, câmera contínua, borrão, íris).

O nível certo é: "documento entra de baixo à esquerda girando, assenta em cerca de 0,3 s, cerca de 2 graus de inclinação". "Animação bonita" não serve.

Folha de corte sob pedido: `medir.py <refs>/<id> seq <nome>`.

## 5. Roteiro
Destrinchar a transcrição frase a frase:
- Pergunta central em uma frase.
- Gancho: o que acontece nos primeiros 10 e 30 segundos.
- Tabela de rehooks e payoffs com tempo, e o intervalo médio entre puxões.
- Plantios e pagamentos: o que é mostrado cedo e cobrado depois.
- Estrutura de atos, viradas, tratamento das objeções.
- Clímax e fecho: como volta ao começo, como empurra para o próximo vídeo.
- Fórmula reutilizável em passos abstratos (ex.: alegação, contra-alegação, dados, desculpas derrubadas, resumo curto). Sem copiar frases.

## 6. Som
- Onde a música entra, some e muda. O silêncio é recurso.
- SFX: quais, quantos por minuto, o que acompanham.
- Voz: ritmo, pausas, tom.
- Fontes dentro do vídeo (entrevista, gravação): como aparecem na tela e no áudio.

## 7. Sincronia entre fala e tela
É a parte que mais ensina. Para os melhores momentos, responder:
- O que aparece em qual palavra, antes, junto ou depois?
- A tela ilustra, prova ou contradiz a fala?
- Quanto tempo o quadro segura depois da frase?
- O que vai se acumulando enquanto a fala avança?

## 8. Síntese (`analise.md`)
1. Cabeçalho: id, canal, números de audiência, foco e fontes lidas com contagem.
2. Números medidos.
3. Roteiro: tabela e fórmula.
4. Ponto forte (o foco), com as mecânicas enumeradas.
5. Classificação de cada achado:
   - Lacuna: não fazemos, entra.
   - Já temos: confirma ou refina.
   - Conflito: contraria decisão anterior. Numerar e levar ao Felipe, sem decidir sozinho.
6. Para cada achado: adotar, adaptar ou descartar, com motivo.
7. Viabilidade: temos os dados, o material e a ferramenta? Marcar "a confirmar em teste".
8. O que não copiar (ex.: texto ilegível no celular).

## 9. Integração e encerramento
- Gravar `<ref>/propostas.json` com só o que se adota ou adapta: lista de `{ "secao", "titulo", "texto" }`.
  - `secao`: tema curto (por exemplo "Transições", "Texto na tela", "Roteiro", "Som").
  - `titulo`: nome curto da técnica, único e sem número de vídeo.
  - `texto`: de 1 a 3 frases que bastam para reproduzir a técnica, com número, tempo ou cena do vídeo como prova.
  - `momentos` (só quando a técnica é um MOMENTO DE VÍDEO, algo que acontece na tela ou no som): de 1 a 3 trechos exemplares `{ "inicio", "fim" }` em segundos, de 3 a 8 s cada, conferidos nos dados medidos. Técnica de roteiro não leva momento, a menos que algo aconteça na tela junto da fala. O sistema corta os clipes antes de apagar o vídeo e os apaga quando o item é adotado ou descartado.
  - Um item por técnica, sem nome de canal ou assunto no texto. Conflito com decisão anterior entra como item e diz isso no texto.
- Não editar `folha_estilo.md`: o sistema mostra as propostas ao Felipe e só o adotado entra nela, com etiqueta `[REF x]`. A folha é repertório; `regras.md` continua só com regra aprovada.
- Atualizar `<refs>/INDICE.md`.
- Apagar o `video.mp4` depois de confirmar. A mineração fica.

## 10. Critério de pronto
- [ ] Todas as folhas lidas e pelo menos 25 sequências vistas.
- [ ] Toda afirmação tem número, cena ou tempo.
- [ ] Roteiro tem fórmula própria.
- [ ] Foco pedido está detalhado o bastante para alguém reproduzir a mecânica sem ver o vídeo.
- [ ] Lacunas e conflitos separados.
- [ ] Limites declarados: o que foi medido, o que foi julgado no olho e o que não foi verificado (timbre e emoção do som, por exemplo).

Uma leitura de poucas folhas por vídeo não atende a este padrão.
