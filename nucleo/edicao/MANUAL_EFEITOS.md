# Efeitos de texto: digitação e embaralhamento

Use quando a frase pedir: digitação para o que está sendo escrito, registrado, anunciado ou lido (nota, mensagem, data, manchete, documento); embaralhamento quando uma coisa vira outra, um nome se revela ou a ordem muda. Não é enfeite para toda cena.

Vêm prontos em `motores/remotion/base/efeitos` (tempos em segundos da cena):
- `<Digitado texto de ate />`: texto que se escreve;
- `<Escrito de ate linhas>…</Escrito>`: imagem ou bloco que aparece como se fosse escrito;
- `<Embaralhado de="ANTES" para="DEPOIS" inicio fim />` (ou `embaralhado(de, para, k, quadro)`): letras trocando até formar a palavra.

Na peça:
- começo e fim são campos editáveis com "tempo" no nome (ex.: `tempoDigitacao` e `tempoDigitacaoFim`), presos à palavra do roteiro;
- o `peca.json` declara o efeito, e o som entra sozinho, do começo ao fim dele:
  `"somDoEfeito": [{ "tipo": "digitacao", "de": "tempoDigitacao", "ate": "tempoDigitacaoFim", "padraoDe": 0.5, "padraoAte": 2, "campo": "texto" }]`
  (`tipo`: "digitacao" ou "embaralhamento"; `campo`, opcional: só há som se esse campo estiver preenchido).

Não ponha no `som.json` som de teclado nem de baralho para esses efeitos: o sistema já põe.
