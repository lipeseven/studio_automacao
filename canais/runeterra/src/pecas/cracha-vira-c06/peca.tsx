import React from 'react'
import type { MetaDaPeca, PropsDaPeca } from '../../../../../motores/remotion/base/tipos'
import { C, cam, Desenho, img, num, pag, Pagina, Quadro, quica, suave, Texto, txt, useArte, useCena } from '../poder-dividido-c06/base'

export const meta: MetaDaPeca = {
  nome: 'Crachá que vira',
  descricao: 'Um crachá enorme cai pendurado no cordão e balança, com a foto, o nome e o cargo da pessoa; na virada ele gira e o verso escuro mostra o novo lado. Para quem trabalhava para um grupo e passou para o outro.',
  motor: 'remotion',
  campos: {
    ...pag, imagem: img('Foto'), ...cam('', 'Foto'), nome: txt('Nome'), tempoNome: num('Nome entra em (s)', 0.5),
    cargo: txt('Cargo na frente'), tempoCargo: num('Cargo entra em (s)', 1.6), tempoVira: num('O crachá vira em (s)', 3), cargo2: txt('Cargo no verso'),
    corFrente: { tipo: 'cor', rotulo: 'Cor da faixa da frente', padrao: '#C9203A' }, corVerso: { tipo: 'cor', rotulo: 'Cor da faixa do verso', padrao: '#2F8FD0' },
  },
}

const W = 1080, H = 620

export function Peca({ campos, quadros, fps, identidade }: PropsDaPeca<C>) {
  const { frame, T, P } = useCena(campos, quadros, fps)
  const a = useArte(campos, frame, quadros)
  const tv = campos.tempoVira ?? 3
  const cai = P(0, 0.5, quica), vira = P(tv, 0.6, suave), nome = P(campos.tempoNome ?? 0.5, 0.35, quica), cargo = P(campos.tempoCargo ?? 1.6, 0.35, quica)
  const giro = Math.cos(vira * Math.PI), verso = giro < 0
  const d = Math.max(0, T - tv - 0.3)
  const balanco = Math.exp(-T * 0.9) * Math.sin(T * 5.2) * 7 + Math.sin(T * 1.7) * 0.9 + (d > 0 ? Math.exp(-d * 3) * Math.sin(d * 11) * 5 : 0)
  const dy = (1 - cai) * -1050
  const apoio = identidade.paleta.apoio ?? '#17132B'
  return (
    <Pagina campos={campos} identidade={identidade} T={T}>
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${dy}px)` }}>
        <Desenho>
          {[-1, 1].map((m) => <g key={m} strokeLinecap="round"><path d={`M ${960 + m * 640} -40 Q ${960 + m * 330} ${130 + balanco * m * 2} 960 262`} stroke="#111" strokeWidth={40} fill="none" /><path d={`M ${960 + m * 640} -40 Q ${960 + m * 330} ${130 + balanco * m * 2} 960 262`} stroke={vira > 0.5 ? campos.corVerso ?? '#2F8FD0' : campos.corFrente ?? '#C9203A'} strokeWidth={27} fill="none" /></g>)}
        </Desenho>
        <div style={{ position: 'absolute', left: 960 - W / 2, top: 320, width: W, height: H, transformOrigin: '50% -58px', transform: `rotate(${balanco}deg)` }}>
          <div style={{ position: 'absolute', inset: 0, transform: `perspective(1800px) scaleX(${Math.max(0.03, Math.abs(giro))}) skewY(${Math.sin(vira * Math.PI) * 5}deg)` }}>
            <div style={{ position: 'absolute', inset: 0, borderRadius: 34, background: verso ? apoio : '#F4F5F8', border: '8px solid #111', overflow: 'hidden', boxSizing: 'border-box' }}>
              <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 54, background: verso ? campos.corVerso ?? '#2F8FD0' : campos.corFrente ?? '#C9203A' }} />
            </div>
            <Quadro src={campos.imagem} a={a} x={verso ? W - 500 : 50} y={50} w={450} h={470} />
            <Texto x={verso ? 290 : 780} y={215} tam={118} o={nome} dy={(1 - nome) * 60} claro={verso}>{campos.nome}</Texto>
            <Texto x={verso ? 290 : 780} y={380} tam={94} o={verso ? 1 : cargo} dy={verso ? 0 : (1 - cargo) * 60} claro={verso}>{verso ? campos.cargo2 : campos.cargo}</Texto>
          </div>
        </div>
        <Desenho><g transform={`rotate(${balanco} 960 262)`}><path d="M 926 262 Q 926 230 960 230 Q 994 230 994 262 L 984 344 L 936 344 Z" fill="#AEB6C4" stroke="#111" strokeWidth={8} strokeLinejoin="round" /></g></Desenho>
      </div>
    </Pagina>
  )
}
