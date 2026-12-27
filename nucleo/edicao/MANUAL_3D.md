# Modelos 3D

O canal tem modelos `.glb` (a lista vem no pedido do capítulo). Eles são renderizados com luz de estúdio, sombra real e fundo vazado: o que ficar atrás na peça aparece atrás do modelo.

- No campo de modelo, escreva o caminho da lista (`modelos3d/...glb`). O sistema copia o arquivo e troca o caminho por `modelos/...`; os dois valem.
- Trecho da direção com `modelo` mostra aquele modelo. A direção traz um por trecho; use um segundo quando a frase compara ou opõe dois que estão na lista.
- Só o que está na lista. Outro ano, outra equipe ou outra pista não serve no lugar.
- Medida, peso, tempo e nome técnico de peça só entram na tela se o roteiro ou os dados trouxerem.

## Peça `modelo-3d` (do sistema)
Resolve a maioria dos casos. `props`:

| Campo | O que é |
|---|---|
| `modelo`, `modelo2` | o modelo e, para comparar, o que fica ao lado (à esquerda na vista de frente) |
| `luz` | `"claro"` ou `"escuro"` |
| `fundo`, `palavra`, `corDaPalavra` | cor atrás, palavra gigante atrás do modelo e a cor dela; vazio usa o padrão |
| `azimuteDe`, `azimuteAte` | graus: 0 vê a frente, 90 o lado, 180 a traseira |
| `elevacaoDe`, `elevacaoAte` | graus: 0 é rente ao chão, 90 é de cima |
| `aproximacaoDe`, `aproximacaoAte` | 1 mostra o modelo inteiro; 3 é um detalhe |
| `alvoDe`, `alvoAte` | ponto olhado no comprimento: 0,5 é a frente, -0,5 a traseira |
| `alvoLadoDe`, `alvoLadoAte`, `alvoAltura` | ponto olhado de lado (-0,5 a 0,5) e na altura (0 a 1; padrão 0,42) |
| `lente` | mm; 35 exagera a perspectiva, 85 achata |
| `partes`, `resto`, `tempoIsolar` | nomes das partes que ficam (separados por vírgula), quanto do resto se vê (0 a 1) e quando ele se apaga |
| `tempoCamera`, `tempoFimDaCamera` | quando a câmera parte e quando chega (0 = no fim da cena) |
| `virar` | `true` se o modelo aparecer de costas |

- Ponha em `props` todos os campos que a cena usa: só o que está lá aparece no editor.
- Carro inteiro: aproximação 1 a 1,3. Detalhe: 2,5 a 4, com `alvoDe`/`alvoAte` na parte citada. Dois carros: 1 a 1,3, com azimute entre -30 e 30.
- Pista é vista do alto: elevação 35 a 60 e aproximação 1,5 a 4, com o alvo no traçado, que nem sempre está no meio do terreno. Não há como pôr carro andando na pista: faça uma cena da pista e outra do carro.
- `partes` procura o texto no nome do nó e do material. Os nomes variam de um modelo para outro: consulte o arquivo de fichas antes, e só isole o que tem nome claro.
- Varie ângulo, lente, luz e direção do movimento entre as cenas; girar sempre para o mesmo lado cansa.

## Peça própria com o `Cena3D`
Para outra composição (texto e chamadas por cima, foto atrás, três modelos, parte que se mexe):
```tsx
import { Cena3D, entre } from '../../../../../motores/remotion/base/Cena3D'
// campos: { modelo: { tipo: 'modelo', rotulo: 'Modelo 3D' } }
const camera = entre({ azimute: 70, elevacao: 8, aproximacao: 1 }, { azimute: 25, elevacao: 5, aproximacao: 2.6, alvo: [0, 0.3, 0.35] }, frame / (quadros - 1))
<AbsoluteFill>
  {/* atrás do modelo */}
  <Cena3D modelos={[{ arquivo: campos.modelo }]} camera={camera} luz="escuro" />
  {/* na frente do modelo */}
</AbsoluteFill>
```
- `modelos`: `arquivo`, `x`, `z`, `y` (o carro tem 5,6 unidades de comprimento), `giro` em graus, `virar`, `mostrar`/`esconder` (nomes de partes), `fantasma` (0 a 1, quanto se vê do que ficou fora de `mostrar`). `x`, `y`, `z`, `giro` e `fantasma` podem mudar a cada quadro.
- `camera`: `azimute`, `elevacao`, `aproximacao`, `lente`, `alvo` `[lado, altura, comprimento]` e `desvio` `[direita, baixo]`, que empurra o modelo no quadro para dar lugar ao texto.
- Um `Cena3D` por cena, com no máximo três modelos: cada um ocupa a memória da placa. Ele já ocupa a tela inteira.
- Não importe `three` nem carregue `.glb` por conta própria.
