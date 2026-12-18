// O bastante para as análises (títulos, listas, tabelas, negrito, código). Monta elementos, nunca HTML cru.
const trechos = (texto) =>
  texto.split(/(\*\*[^*]+\*\*|`[^`]+`)/).map((t, i) =>
    t.startsWith('**') ? <b key={i}>{t.slice(2, -2)}</b> : t.startsWith('`') ? <code key={i}>{t.slice(1, -1)}</code> : t,
  )

const celulas = (linha) => linha.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())

export function Markdown({ texto }) {
  const linhas = texto.split(/\r?\n/)
  const blocos = []
  for (let i = 0; i < linhas.length; ) {
    const linha = linhas[i]
    if (!linha.trim()) {
      i++
      continue
    }
    const titulo = linha.match(/^(#{1,4})\s+(.*)/)
    if (titulo) {
      const Nivel = `h${titulo[1].length + 1}`
      blocos.push(<Nivel key={i}>{trechos(titulo[2])}</Nivel>)
      i++
    } else if (linha.trim().startsWith('|')) {
      const inicio = i
      const tabela = []
      while (linhas[i]?.trim().startsWith('|')) tabela.push(linhas[i++])
      const [cabeca, ...corpo] = tabela.filter((l) => !/^[\s|:-]+$/.test(l)).map(celulas)
      blocos.push(
        <div className="tabela" key={inicio}>
          <table>
            <thead>
              <tr>{cabeca?.map((c, k) => <th key={k}>{trechos(c)}</th>)}</tr>
            </thead>
            <tbody>
              {corpo.map((l, n) => (
                <tr key={n}>{l.map((c, k) => <td key={k}>{trechos(c)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
    } else if (/^\s*([-*]|\d+\.)\s/.test(linha)) {
      const inicio = i
      const itens = []
      while (/^\s*([-*]|\d+\.)\s/.test(linhas[i] ?? '')) itens.push(linhas[i++])
      blocos.push(
        <ul key={inicio}>
          {itens.map((item, n) => (
            <li key={n} style={{ marginLeft: item.search(/\S/) * 8 }}>
              {trechos(item.replace(/^\s*([-*]|\d+\.)\s+(\[[ x]\]\s*)?/, ''))}
            </li>
          ))}
        </ul>,
      )
    } else {
      blocos.push(<p key={i}>{trechos(linha)}</p>)
      i++
    }
  }
  return <div className="documento">{blocos}</div>
}
