# Studio 2.0

Estúdio local de automação de vídeos do Felipe, com canais isolados sobre um núcleo comum.
Conversar em português. O Studio 1.0 fica em outra pasta e não é lido nem alterado sem pedido do Felipe.

## Arquitetura
- Raiz: tudo que é comum (ambiente, motores, painel, API, MCPs). `package.json`, `node_modules` e `.venv` são únicos.
- `app/`: painel e servidor. Uma porta e um servidor, com seletor de canal (`/runeterra`, `/f1`).
- `motores/`: Remotion e HyperFrames, mais `direto/` (canvas → placa) e `comum/` (padrão e emenda de blocos). Só ligam quando solicitados.
- Antes de criar ou escolher motor para uma cena, ler `motores/GUIA.md`.
- `canais/<nome>/`: um canal por pasta, com `CLAUDE.md`, `canal.toml`, `src/` e `dados/`. Canal novo = copiar `canais/_modelo/`.
- O `canal.toml` lista os `formatos` do canal. Com mais de um (F1), cada formato tem pasta, `CLAUDE.md` e `regras.md` próprios (estilo de arte e regras aprendidas não passam de um para o outro); o acervo é um só.
- O canal usa o núcleo; o núcleo nunca conhece canal. Canal não importa de outro canal.
- O núcleo oferece motores, ferramentas, fila e peças de tela; o canal declara no `canal.toml` o que usa e monta as etapas dele. Especificidade fica no canal (há canais verticais e horizontais); quando um segundo canal precisar da mesma peça, ela sobe para o núcleo.
- O painel (React + Vite) é montado uma vez e entregue pelo servidor único; o Vite de desenvolvimento só roda em correção ou recurso novo.
- Cada canal usa o motor que quiser; um vídeo pode misturar os dois.

## Regras decididas
- Objetivo: o Studio produz vídeos sozinho e o Felipe só analisa. No uso normal ele não abre o Claude Code, só para recursos novos e correções.
- Toda ação resolve a própria falha (tenta outro caminho ou menos carga). Nada trava esperando o Felipe, e um atalho nunca pode ser pior que o caminho normal.
- Sempre 60 fps, na melhor qualidade possível, em todos os canais.
- Cena que pode ser desenhada inteira em canvas usa o render direto.
- Cada capítulo (ou trecho) é um bloco renderizado e guardado em separado; só o que mudou é refeito, e a junção é sem recodificar.
- A maioria dos canais terá vídeos longos: transcrição, alinhamento, direção e render são por capítulo e retomam de onde falharam.
- O áudio é mixado sobre o vídeo inteiro, depois da junção, para não haver corte na emenda. Um mixador só, no núcleo, fora do Remotion; os blocos de vídeo são mudos e o cache deles não depende do áudio, então mexer só em som não renderiza nada.
- Cada SFX acompanha o que aparece na tela, no mesmo instante; momentos fortes casam com a batida da música.
- Whisper (fala) roda pela `.venv`; batida e grave vêm da análise da forma de onda, não do Whisper.
- Narração gravada: o roteiro manda. Alinhar a transcrição ao roteiro e cortar o que sobra (aquecimento, "1, 2, 3, gravando", recomeços); em repetição, fica a última tomada completa; o original é preservado. Só pedir regravação de frase que não foi gravada. Deixar passar o que não está no roteiro é pior que cortar um pouco a mais: na dúvida, cortar, e transcrever o áudio já cortado para conferir.
- Editar no estúdio o que já está no PC não usa Claude. Só decisão criativa ou busca gasta cota.
- Os diretores entregam dados (linha do tempo editável), não código solto. Peça nova nasce com campos editáveis.
- Fluxo no chat: Felipe → Sonnet 5.5 (esforço médio) → subagente Opus 5.5 (esforço médio) → motor. Ação por botão: o servidor chama o Opus direto. Quem fala com os motores é o Opus, nunca o Sonnet.
- Claude roda por `claude -p` (login do plano), nunca com `--bare` (exige API paga).
- Sonnet: chat do estúdio e buscas na internet. Opus: direção, arte, edição, áudio e SFX.
- Fila única: uma tarefa pesada por vez (render, Blender, transcrição, IA visual, apps Craft); downloads e buscas em paralelo. Render entra por vídeo, do início ao fim, na ordem de chegada, sem urgência.
- Antes de tarefa pesada, conferir RAM e VRAM livres.
- Versões dos motores travadas. Atualizar só quando o ganho compensar.
- Mudança em código compartilhado exige render de referência de cada canal.

## Esteira do vídeo (a detalhar com os prints do painel)
1. Roteiro e capa aprovados.
2. Voz guia (Fish Audio `s2.1-pro-free`, a mesma voz do legado; reserva Piper, sempre uma voz só por vídeo).
3. Vídeo montado sobre a voz guia e storyboard, onde o Felipe ajusta quase tudo.
4. O Felipe grava a voz dele; ela é cortada pelo roteiro e ressincronizada no vídeo inteiro.
5. O Felipe assiste e aprova.

- A linha do tempo se prende às palavras do roteiro, não a segundos: trocar a voz recalcula os tempos sem perder os ajustes do storyboard.

- Gerenciador (igual em todos os canais e nos dois formatos): Ideia, Roteiro, Gravação, Montagem, Revisão, Publicado. O card muda de coluna sozinho, pelo andamento das etapas dentro dele.
- Menu lateral do canal: Quadro de vídeos, Acervo, Regras aprendidas (com contador de pendentes), Fila (com % e mostrando todos os canais), Configurações (voz, logo, link e ferramentas, sem editar arquivo). Chat do estúdio é botão flutuante em qualquer tela (Sonnet 5.5, esforço médio).
- Regra proposta esperando aprovação é avisada com a contagem de pendentes no ícone do menu e no cartão do canal na tela inicial. Sem notificação do Windows.
- Publicados não têm tela própria: ficam na coluna Publicado do quadro, com capa e resumo.

## Capa em grade
- Ferramenta do núcleo, sem nada de assunto: monta a capa de itens em círculos (arte do acervo, recorte e nome) e guarda esses dados.
- O vídeo lê os mesmos dados: cada item vira um capítulo, redesenhado em alta, sem detectar nada na imagem. Estilo, margens e acervo são do canal.

## Publicação e aprendizado
- O botão "VÍDEO PUBLICADO" dispara, nesta ordem: aprender com as alterações, guardar o resumo em texto (roteiro, linha do tempo, dados da capa, créditos e origem dos trechos) e só então apagar a pasta do vídeo. Do vídeo fica só a capa, que vai para a esteira do painel (a ver no front). Acervo do canal nunca entra na limpeza.
- Aprendizado é essencial: comparar o que o diretor entregou com o que o Felipe aprovou e criar, ajustar ou revogar regras do canal, para cada vídeo ficar mais com a cara dele. As regras aprendidas ficam em arquivo próprio do canal, sem reescrever o `CLAUDE.md`, e nunca passam de um canal para outro nem sobem para o núcleo.
- Assim que o aprendizado roda, mostrar cada regra proposta com o motivo, para o Felipe aprovar ou reprovar. Só a aprovada vale; a reprovada não volta a ser proposta; a espera não trava nada.
- Na tela Regras aprendidas o Felipe também cria, edita e remove regras à mão; o que ele remover ou trocar o aprendizado não propõe de novo.
- No storyboard, a alteração do Felipe vence qualquer regra.

## Acervo
- Fica em `canais/<nome>/acervo/`, fora do git. Todo asset baixado da internet (vídeo ou imagem) vai para `acervo/baixados/`.
- O roteiro diz o que precisa aparecer e o Studio acha e recorta sozinho (uma luta específica de LoL, em gameplay ou cinemática; uma volta específica de F1), sem o Felipe descrever nem passar minutagem. Há acervo local.
- A busca é do núcleo; acervo, etiquetas e sinais próprios do assunto (contador de voltas, placar, aviso de abate) ficam no canal.
- Um caminho só de busca, com a mesma conferência para qualquer origem. Todo trecho sai com situação (validado, não validado, não encontrado) e nota mínima: nunca entregar o "menos pior" como se fosse certo.

- Imagem repetida em qualidades diferentes: fica só a melhor; as outras vão para a lixeira. Vale na migração do acervo e a cada entrada, em todos os canais. Mesma imagem com cor diferente conta como outra imagem (o hash perceptual comum ignora cor: comparar a cor também).
- Busca no painel: só o que passa da nota mínima; "mostrar mais" acrescenta no fim, marcado como novo, sem reordenar o que já está na tela.

## Máquina
Ryzen 7 5700X3D, 16 GB de RAM (o limite), RTX 4060 8 GB (NVENC H.264, HEVC, AV1), Windows 11.
O projeto fica em `C:`.
