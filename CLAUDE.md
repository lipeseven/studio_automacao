# Oficina (Oficina do Lipeset)
O sistema se chama **Oficina**; é assim que se fala dele. "Studio 2.0" é nome antigo e segue só em pastas e pacotes.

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
- **Fonte padrão de todos os canais: Comic Sans Bold** (`[video]` do `canal.toml`; o `canais/_modelo` já vem com ela). Canal que precisar de outra troca só `fonte` e `familia`. A cópia da fonte em `canais/<canal>/public/fonts/` é gerada e não entra no git.
- Peça nova (de qualquer canal) nomeia campo de tempo com `tempo` (lista de instantes: `tempos...`): o editor mostra a palavra gatilho do roteiro em vez de segundos.
- Objetivo: o Studio produz vídeos sozinho e o Felipe só analisa. No uso normal ele não abre o Claude Code, só para recursos novos e correções.
- Otimização é a palavra guia: cada passo vai para onde roda mais rápido (processador, placa ou memória) e o que puder roda em paralelo, sem nunca perder qualidade. Ganho de velocidade medido, faz.
- Resposta visual para toda ação: o Felipe nunca fica sem retorno do que faz na Oficina. Tudo que levar tempo (envio, leitura, análise, conferência, render, busca) mostra barra de progresso ou, quando não dá para saber o tamanho, uma barra animada com o tempo decorrido e o que está acontecendo; ao terminar, mostra o resultado (feito, repetido, erro com o motivo). Ação sem barra nem confirmação visual é defeito, e peça nova só está pronta com isso.
- Confirmação no lugar do clique: toda ação que muda algo (decidir um ponto, aprovar, enviar, trocar) confirma na hora, onde o Felipe está olhando: aviso flutuante com o que aconteceu (e atalho para ver o resultado), brilho no cartão que ele mexeu, linha de confirmação no próprio cartão e, quando mexe no texto, destaque da parte alterada. Mudança que acontece fora da área visível sem esse retorno é defeito.
- Estilo visual único: toda tela e componente novo segue o tema neon escuro da Oficina (fundo escuro, bordas finas, cantos arredondados, brilho no foco e no hover, ícones de traço, cor do canal em `--h`), a partir de `app/web/src/estilo.css`; nunca o visual padrão do navegador. Classes novas levam prefixo próprio para não colidir com as existentes, e a tela é conferida no navegador antes de entregar.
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
- Tela Fila (todos os canais): mostra o que roda agora (passo e %), o que espera e o que terminou, com o canal de cada tarefa. Quem enfileira passa `{ nome, canal, tipo }` a `enfileirar()` e recebe `{ etapa(texto, pct), nome(texto) }` para contar o andamento; o registro é do servidor aberto (outra janela da Oficina aparece só como "usando a fila").
- TUDO que leva tempo de processamento aparece na tela Fila, sem exceção (regra decidida; a Fila perde o sentido se ficar de fora): tarefa pesada entra por `enfileirar()`; o resto (Diretor/Claude, voz na nuvem, indexação e etiquetagem do acervo, conferência de roteiro, download) entra em paralelo por `acompanhar()`/`comTarefa()` do `@studio/fila`, com nome, canal, etapa e % quando der. Todo recurso novo que demore já nasce registrado na Fila.
- Fila única: uma tarefa pesada por vez (render, Blender, transcrição, IA visual, apps Craft); downloads e buscas em paralelo. Render entra por vídeo, do início ao fim, na ordem de chegada, sem urgência.
- Antes de tarefa pesada, conferir RAM e VRAM livres.
- Versões dos motores travadas. Atualizar só quando o ganho compensar.
- Mudança em código compartilhado exige render de referência de cada canal.

## Esteira do vídeo (aparece dentro do card)
São 7 passos; a quantidade pode mudar, e barras e contador saem da lista.

| Coluna | Passos |
|---|---|
| Ideia | nenhum |
| Roteiro | 1. Roteiro (enviar `.txt` ou gerar; roteiro e capa aprovados) |
| Montagem | 2. Voz guia, 3. Rascunho (o vídeo nasce aqui) |
| Gravação | 4. Gravação |
| Revisão | 5. Ressincronização, 6. Render, 7. Publicação |
| Publicado | os 7 concluídos |

Fluxo decidido: voz gerada → voz sincronizada → o vídeo nasce → o Felipe edita → renderiza quantas versões precisar → aprova a versão (provavelmente a última) → a voz dele chega. A Direção deixou de ser passo: roda sozinha, sem aprovação, ao entrar no Rascunho (alinhamento + o que aparece), e o Felipe ajusta com o vídeo montado na frente.

- Voz guia (`nucleo/voz`, feita): Fish Audio `s3-pro-free` (o `s2.1-pro-free` saiu da tabela oficial), uma voz só por vídeo, declarada no `[voz]` do `canal.toml` (motor, modelo, voz); a chave `FISH_API_KEY` fica no `.env` da raiz (fora do git; modelo em `.env.example`). Motores em `nucleo/voz/motores/<nome>.mjs` (contrato: `precisaDeChave`, `sintetizar`). **Nunca ferramenta paga**, nem como reserva automática: se o grátis falhar, o erro aparece com o motivo (a reserva prevista é o Piper, local, ainda não ligada). O passo começa sozinho quando o vídeo chega nele (gancho `aoEntrarNoPasso` do núcleo de vídeos) e ao ligar a Oficina retoma o que parou; um áudio por capítulo do roteiro (`secoesDoRoteiro`) em `dados/videos/<video>/voz/cap-NN.flac`, incremental pelo texto+motor+modelo+voz (só o que mudou é refeito), 2 capítulos em paralelo, pedidos de até 1800 caracteres com pausa de 0,45 s, tentativas com espera em limite de uso. Painel "Voz guia" (player por capítulo, refazer um ou tudo, barra de progresso, aviso ao terminar); termina e avança sozinho para a Direção. Falta de chave ou erro entra no quadro "Precisa de você".
- Direção (`nucleo/direcao`, parte "o que aparece" feita): 1) alinhamento: o áudio de cada capítulo vai ao Whisper (`large-v3-turbo` na placa, só modelos já baixados, `transcrever.py` pela `.venv`, pela fila única) e o resultado é alinhado palavra a palavra ao roteiro (o roteiro manda; só os tempos vêm do áudio); 2) o Diretor (Opus 5.5, esforço médio, `claude -p`) lê cada frase e devolve trechos (2 a 7 s) com personagem, busca e intenção; 3) o sistema procura no acervo e dá situação a cada trecho: validado, "confirme" (não validado) ou "[sem imagem/vídeo]". Personagem nomeado só aceita imagem com a etiqueta dele: sem ela, nunca entra um substituto. Escolhas manuais do Felipe nunca são refeitas (nem por "Procurar no acervo de novo", que não chama o Diretor). Painel "Direção" com miniaturas, motivo de cada situação, alternativas e aprovação; não é passo da esteira e não espera o Felipe: roda como primeira parte do Rascunho (`garantirDirecao`), que segue direto para a montagem do vídeo. Falta: efeitos e transições, linha do tempo editável com os ajustes dele, storyboard.
- Rascunho (`nucleo/edicao`, primeira fatia feita): ao entrar no passo, o Diretor de edição (Opus 5.5, esforço médio, `claude -p` com Read/Glob/Grep/Write/Edit limitados às pastas de peças e do vídeo) 1) define a **identidade do vídeo** (paleta, movimento, ritmo, técnicas priorizadas; a fonte é fixa, a padrão do canal), 2) um subagente por capítulo monta a **linha do tempo** (dados em `edicao/cap-NN/linha.json`: cenas com peça, início, fim, camada, `props` editáveis e faixa de palavras) seguindo a direção aprovada, 3) cada capítulo é renderizado como bloco (Remotion, **1080p direto a 60 fps**, sem upscaling; o final também é 1080p, refeito a partir dos dados) pela fila única, e a emenda sem recodificar leva a voz guia por cima. Só o capítulo que mudou é refeito (hash da linha, identidade e código das peças). O manual do Diretor é `nucleo/edicao/MANUAL.md`. Falha de conferência (peça inexistente, mídia ausente, tempos, compilação) ou de render volta ao subagente com o erro (até 3 tentativas). Painel "Rascunho" (vídeo, identidade, peças novas, cenas por capítulo, montar/montar de novo/aprovar). **Fonte padrão do canal: Comic Sans Bold** (`[video]` no `canal.toml`).
- Peças e biblioteca: peças ficam em `canais/<canal>/src/pecas/<id>/{peca.tsx,peca.json}` (o `registro.ts` é gerado). O Diretor usa as referências como repertório e **de vez em quando cria peça própria**: ela nasce "candidata" do vídeo e, quando esse vídeo é publicado, as que foram usadas viram "disponíveis" (a biblioteca do canal cresce aos poucos; as não usadas são descartadas — `promoverPecasDoVideo`, a ligar no botão "Vídeo publicado"). `canais/<canal>/biblioteca/historico.json` guarda a sequência de peças dos vídeos recentes, dada ao Diretor para variar ordem e ritmo.
- Depois do rascunho: o Felipe edita o que quiser (campos das peças; mudança de estrutura via "Ajuste fino" com Claude), aprova, sobe a própria voz, ressincroniza, render final 1080p, assiste, corrige a voz se preciso e aprova para publicar.
- O Felipe grava a voz dele; ela é cortada pelo roteiro e ressincronizada no vídeo inteiro.
- O card na coluna: capa (quando existe), título, uma barra por passo (verde concluído, laranja aguardando o Felipe, cinza não iniciado), o que ele precisa fazer, "N/8 etapas", hora da última alteração, contador de avisos (a explicar) e menu com Travar e Excluir.
- Travar: o passo em andamento termina e o próximo não começa.
- O Felipe começa o vídeo arrastando o card de Ideia para Roteiro, e pode arrastar para onde quiser para refazer um passo. Voltar não apaga nada: só se refaz o que mudar.
- "vN" é a versão do rascunho: v1 é a do sistema, as seguintes vêm das mudanças do Felipe.

- A linha do tempo se prende às palavras do roteiro, não a segundos: trocar a voz recalcula os tempos sem perder os ajustes do storyboard. Na prática (`nucleo/edicao/ancoras.mjs`): os segundos continuam sendo o que a peça lê e o que o Felipe edita, e cada tempo (início e fim da cena e todo campo `...Tempo`) tem uma âncora `{palavra, posição na palavra}` gravada em `linha.json` (`ancoras`), recalculada a cada edição. A voz nova passa por `aplicarNovaVoz`, que recalcula todos os segundos a partir de onde cada palavra caiu. Campo de tempo de peça nova precisa ter `tempo` no nome para ser ancorado. A ressincronização também precisa refazer os tempos dos trechos da Direção (`direcao.json`).

- Gerenciador (igual em todos os canais e nos dois formatos): Ideia, Roteiro, Montagem, Gravação, Revisão, Publicado. O card muda de coluna sozinho, pelo andamento das etapas dentro dele.
- Trabalho rodando: qualquer coisa que leve tempo num vídeo (conferência, geração, voz, render...) chama `marcarRodando(canal, video, passo, texto)` do núcleo de vídeos e `limparRodando(...)` ao acabar. Enquanto roda, a barra do passo e o aviso no card ficam azul-piscina ("Rodando agora · passo" + o que está acontecendo), e o passo na tela do vídeo também. Todo passo novo que rode algo deve fazer essa marcação.
- Menu lateral do canal: Quadro de vídeos, Acervo, Regras aprendidas (com contador de pendentes), Fila (com % e mostrando todos os canais), Vídeos para referência (colar link, acompanhar e ler a análise), Configurações (voz, logo, link e ferramentas, sem editar arquivo). Chat do estúdio é botão flutuante em qualquer tela (Sonnet 5.5, esforço médio).
- Regra proposta esperando aprovação é avisada com a contagem de pendentes no ícone do menu e no cartão do canal na tela inicial. Sem notificação do Windows.
- Tela do vídeo, quadro "Precisa de você (N)" acima do roteiro: lista só o que espera ação do Felipe no passo atual (enviar ou gerar o roteiro, decidir os pontos da conferência, aprovar roteiro, aprovar capa, validar rascunho etc.), com botão que leva ao painel; sem pendência mostra "Nada precisa de você agora" e o que está rodando. Todo passo novo que espere o Felipe entra nesse quadro.
- Tela do vídeo: coluna "Atividade" à direita (embaixo em tela estreita), o diário do vídeo em `atividade.jsonl` (criado, movido, roteiro recebido, conferência, decisões, aprovações, erros), do mais novo para o mais antigo. Toda ação nova do vídeo se registra com `registrarAtividade()` do núcleo de vídeos.
- Publicados não têm tela própria: ficam na coluna Publicado do quadro, com capa e resumo.

## Capa em grade
- Ferramenta do núcleo, sem nada de assunto: monta a capa de itens em círculos (arte do acervo, recorte e nome) e guarda esses dados.
- O vídeo lê os mesmos dados: cada item vira um capítulo, redesenhado em alta, sem detectar nada na imagem. Estilo, margens e acervo são do canal.
- Feita (`nucleo/capa`, sharp, sem navegador): um círculo por capítulo do roteiro (título = parágrafo de uma linha, curto, sem pontuação de frase), no máximo 5 por linha, última linha centralizada, círculo o maior que cabe, nome embaixo (quebra em 2 linhas se precisar). Estilo no `[capa]` do `canal.toml` (fonte .ttf, fundo, cores, borda, max_colunas); 1920×1080.
- A arte é escolhida sozinha no acervo (etiqueta com o nome, close/retrato, sem texto, boa resolução; recorte sem fundo, meme e página branca perdem pontos) e o recorte automático usa o ponto de maior destaque. Sem imagem no acervo, o círculo sai "[sem imagem]". O Felipe pode, por item: trocar a imagem (busca no acervo), clicar no ponto que fica no centro, dar zoom, voltar à escolha automática, e acrescentar ou tirar itens à mão.
- Guardado em `dados/videos/<video>/capa/` (capa.json, capa.png). A capa acompanha os capítulos do roteiro mantendo o que ele escolheu; se os capítulos mudam depois da aprovação, a capa volta a pendente. Aprovar a capa (com o roteiro aprovado) leva o card para a Montagem. Painel "Capa" abaixo do roteiro, com aviso flutuante, brilho e barra de progresso.

## Roteiro (passo 1)
- O roteiro chega de três formas, escolhidas na tela do vídeo. Só o assunto do canal (`[roteiro]` no `canal.toml`: `assunto` e `fontes`) fica no canal; o fluxo é do núcleo (`nucleo/roteiro`).
  1. **Já tenho o roteiro** (feito): o Felipe envia o .txt; o Sonnet 5.5 confere os fatos com busca na internet (lore oficial primeiro, material complementar como apoio) e aponta só o que contradiz o material ou não faz sentido, nunca estilo. Cada ponto mostra o trecho, a observação, a sugestão e as fontes, com "Corrigir" e "Manter minha versão"; decididos todos, o roteiro é atualizado e a tela mostra o que saiu e o que entrou. Aprovar leva o card para a Montagem.
  2. **A partir de um tema** (feito; também é o botão "Gerar novamente"): o Felipe dá uma ideia abstrata (o título do vídeo já é a ideia; a orientação é opcional); o Sonnet pesquisa tudo (lore oficial e paralela: Wild Rift, Legends of Runeterra, quadrinhos, Reddit etc.) e monta o roteiro nos moldes dos vídeos estudados: piadas, trocadilhos, boas referências, etimologias quando couber, paralelos com a realidade e técnicas de retenção (hooks, rehooks, payoff). O texto gerado entra como versão nova e passa pela conferência de fatos como qualquer outro.
  3. **Modelar um vídeo** (a fazer): a partir de um vídeo pronto em outro idioma, nunca tradução 1:1; pegar o que funcionou e melhorar, pegar o que não funcionou e melhorar mais; trocar a ordem dos capítulos quando a história não for linear.
- Versões: todo texto que entra (colado, arquivo, editado, restaurado, gerado) vira uma versão (`versoes/vN.md`); nada se perde. O cabeçalho do cartão tem Versões, Editar, Gerar novamente (Sonnet), Substituir (colar ou escolher .txt) e Aprovar roteiro, cada um com ícone. Alterar um roteiro já aprovado desfaz a aprovação (e devolve o card ao passo Roteiro), com confirmação.
- Ponto resolvido (mantido, confirmado pelo link ou correção já aplicada ao texto) sai do cartão grande e vira uma linha na lista "Resolvidos" (selo, trecho e, ao abrir, observação, o que ficou, fontes e "Reabrir este ponto"); só os pendentes mostram campo de link e botões. Reabrir devolve o ponto aos pendentes e o texto ao original naquele trecho.
- Cada ponto da conferência tem um campo para o Felipe colar um link de fonte (o conto, a página oficial): o Sonnet lê o link e dá um parecer sobre aquele ponto, que fica visível no cartão (`pareceres`): "o trecho confere" (o ponto se resolve sozinho), "a sugestão se mantém" (nada muda; Corrigir continua aplicando a sugestão dele), "nova sugestão" (substitui a anterior; uma decisão "corrigir" já tomada volta a ser pendente) ou "sem efeito". Os links ficam guardados no ponto (`links`).
- A conferência de fatos é incremental: o roteiro inteiro é conferido uma vez; depois só os parágrafos novos ou alterados (o resultado de cada parágrafo fica em `conferidos.json`, pelo texto dele). As decisões do Felipe no que não mudou continuam valendo. "Conferir tudo" é o único botão que refaz o roteiro inteiro. Qualquer verificação futura (ajuste fino, edição, regravação) segue a mesma regra: nunca reconferir o que já foi conferido e não mudou.
- Guardado em `dados/videos/<video>/roteiro/` (roteiro.md, original.md, achados.json, conferidos.json, conferencia.json, estado.json). A capa também precisa de aprovação neste passo (ainda não feita).

## Publicação e aprendizado
- O botão "VÍDEO PUBLICADO" dispara, nesta ordem: aprender com as alterações, guardar o resumo em texto (roteiro, linha do tempo, dados da capa, créditos e origem dos trechos) e só então apagar a pasta do vídeo. Do vídeo fica só a capa, que vai para a esteira do painel (a ver no front). Acervo do canal nunca entra na limpeza.
- Aprendizado é essencial: comparar o que o diretor entregou com o que o Felipe aprovou e criar, ajustar ou revogar regras do canal, para cada vídeo ficar mais com a cara dele. As regras aprendidas ficam em arquivo próprio do canal, sem reescrever o `CLAUDE.md`, e nunca passam de um canal para outro nem sobem para o núcleo.
- Assim que o aprendizado roda, mostrar cada regra proposta com o motivo, para o Felipe aprovar ou reprovar. Só a aprovada vale; a reprovada não volta a ser proposta; a espera não trava nada.
- Na tela Regras aprendidas o Felipe também cria, edita e remove regras à mão; o que ele remover ou trocar o aprendizado não propõe de novo.
- No storyboard, a alteração do Felipe vence qualquer regra.

## Referências de estilo
- Cada canal tem a pasta `referencias/`; canal com mais de um formato tem uma por formato (`canais/f1/horizontal/referencias/`), porque o estilo não passa de um para o outro.
- Nela fica uma análise profunda de cada vídeo enviado para aprender o estilo. Antes de analisar, ler `nucleo/referencias/METODO.md`; a análise grava `propostas.json` e a tela mostra cada técnica para o Felipe decidir (Adotar, Descartar, Depois); só o adotado entra em `referencias/folha_estilo.md` (repertório), nunca direto para `regras.md`. O mesmo vídeo não entra duas vezes (aviso "você já usou esse vídeo como referência"). Técnica descartada que aparecer em outro vídeo volta para decidir com o aviso de que já foi descartada (e em qual vídeo), e o Felipe adota ou mantém descartada. Cada proposta aceita uma observação curta do Felipe (até 200 caracteres), que vai junto para a folha quando adotada.
- O adotado é repertório, não receita: o diretor segue a intenção e o espírito das técnicas adotadas, mas tem liberdade criativa para variar (inverter a direção de um pan, trocar o efeito, combinar ou inventar) e deve variar, para o canal não ficar repetitivo nem previsível. Regra aprovada em `regras.md` e a observação do Felipe numa proposta continuam valendo à risca; a folha de estilo, não. Repetir um efeito de um vídeo para outro é normal; o que não pode é repetir a ordem e o ritmo em que os efeitos aparecem, porque isso entrega a cara de produção em série. O diretor deve receber o histórico da sequência usada nos vídeos recentes para variar a ordem.
- O roteiro dirige a escolha: o diretor de edição lê o que a frase faz e escolhe o efeito que serve a ela (uma enumeração de itens pede mosaico ou sobreposição; dois lados em conflito ou uma perseguição pedem tela dividida; uma virada pede troca de estado), em vez de sortear da folha. A mesma frase pode ter mais de uma boa saída, e a escolha entre elas também varia.
- Tela "Vídeos para referência": o link entra na fila única, que baixa, mede e analisa (Opus, só grava na pasta de referências). Depois da análise, vídeo e áudio separado são apagados. Os tempos de cada passo ficam no `estado.json`. Quando a tela Fila existir, esse processo aparece nela.
- No git entram só os textos e dados da análise; vídeo, áudio, quadros e folhas não.

## Acervo
- Fica em `canais/<nome>/acervo/`, fora do git. Todo asset baixado da internet (vídeo ou imagem) vai para `acervo/baixados/`.
- O roteiro diz o que precisa aparecer e o Studio acha e recorta sozinho (uma luta específica de LoL, em gameplay ou cinemática; uma volta específica de F1), sem o Felipe descrever nem passar minutagem. Há acervo local.
- A busca é do núcleo; acervo, etiquetas e sinais próprios do assunto (contador de voltas, placar, aviso de abate) ficam no canal.
- Tela Acervo (todos os canais): busca por texto livre e etiquetas, com filtros opcionais (tipo, largura mínima, duração, ordem, "qualquer etiqueta"). Itens entram por envio na tela, por link (`acervo/baixados/`) ou por arquivo colocado direto na pasta (a Oficina indexa sozinha, inclusive ao ligar). O índice é `acervo/.indice.json`; miniaturas em `acervo/.cache/`; o que sai vai para `acervo/lixeira/`, nunca é apagado de vez.
- Etiquetas: o vocabulário de cada canal fica no `canal.toml` (`[etiquetas]`, um grupo por chave; grupo com lista vazia é aberto e aceita nomes próprios, como personagens). O Opus (esforço baixo) etiqueta cada item novo olhando a miniatura; a etiqueta e a descrição que o Felipe editar nunca são refeitas pela etiquetagem automática.
- Quando o roteiro pedir algo que o acervo não tem, um subagente Sonnet procura na internet e traz a imagem ou o vídeo; se não achar nada satisfatório, o take sai com o texto "[sem imagem/vídeo]" na tela, nunca com um substituto aleatório. (Busca na internet ainda não implementada; a tela Acervo busca só o acervo local.)
- Um caminho só de busca, com a mesma conferência para qualquer origem. Todo trecho sai com situação (validado, não validado, não encontrado) e nota mínima: nunca entregar o "menos pior" como se fosse certo.

- Imagem repetida em qualidades diferentes: fica só a melhor; as outras são recusadas e somem (apagadas do disco, sem lixeira). Vale na migração do acervo e a cada entrada, em todos os canais. Mesma imagem com cor diferente conta como outra imagem (o hash perceptual comum ignora cor: comparar a cor também).
- Busca no painel: só o que passa da nota mínima; "mostrar mais" acrescenta no fim, marcado como novo, sem reordenar o que já está na tela.

## Máquina
Ryzen 7 5700X3D, 16 GB de RAM (o limite), RTX 4060 8 GB (NVENC H.264, HEVC, AV1), Windows 11.
O projeto fica em `C:`.

## Formato catálogo sequencial (vale para todo canal desse tipo)
- Canais que percorrem um catálogo item por item (campeões, carros, times...) compartilham as características do formato: capa em grade com muitos itens e a câmera da capa com zoom e pan; layout de página branca com o título do capítulo no topo (nome, sem epíteto) e a esfera do capítulo no canto, usado sempre que a cena não está em tela cheia nem usa a altura toda; fonte Comic Sans Bold; fundo branco; o nome e o epíteto do capítulo são ditos no início da voz e cobertos pela câmera da capa; efeitos desenhados à mão, sem traço perfeito.
- Isso é característica do formato, não de um canal. O que é do assunto (personagens, lore, regras de um jogo) fica no canal.

## Edição sem o Claude (regra decidida)
- Depois do primeiro rascunho montado, o Felipe mexe no vídeo quantas vezes quiser sem depender do Claude nem da cota do plano: trocar imagem ou vídeo, texto na tela, estilo de entrada, e pedir novo render. O Claude só entra quando a mudança é criativa ou estrutural (ex.: um trecho que passa de "sem imagem" para "com imagem", mudança de layout pedida em linguagem natural, "Ajuste fino").
- O render nunca chama o Claude para algo que ele não fez. Trocar imagem na Direção troca o arquivo direto nas cenas (`aplicarTrocas`, `meta.itens` guarda o item de cada trecho quando o Diretor montou); o hash do Diretor não depende de qual imagem foi escolhida. Botão "Renderizar alterações (sem Claude)" no Rascunho refaz só os capítulos que mudaram.
- Se o Claude falhar (cota, erro) num capítulo que já foi montado, o render segue com a montagem existente e o aviso fica na Atividade. Falha de render com "sem Claude" mostra o erro; não pede correção ao Claude.
- A fazer: campos editáveis das peças na tela (texto, entrada, estilo) gravando direto no `linha.json`, com render só do que mudou.
