// Efeitos de corrida do carro EF1, no traço do vertical. Todos nascem apagados e se ligam um a um; tudo é função do instante t (nunca do
// quadro anterior), então os blocos do render emendam. Exemplo completo: src/videos/teste_efeitos (palco.ts cria, cenas.ts liga).
//
// REFLEXO DA PISTA NO CARRO (reflexo.ts): ao copiar, use o de src/videos/teste_efeitos. Na hora da foto ele esconde spray e faíscas e zera
// asfalto.forca; sem isso a água entra na foto e o carro pisca branco.
//
// AO MONTAR O PALCO (uma vez; `rev` é o Revelador de luz.ts, `d` são os Dados da pista, `tel` = await carregarTelemetria())
//   const spray = new SprayEF1(), faiscas = new FaiscasEF1(); cena.add(spray.grupo, faiscas.malha);
//   const asfalto = asfaltoMolhado(rev.acumula), lente = new LenteEF1(1080, 1920); rev.comp.addPass(lente.pass);   // a lente é o último passo
//   const brasa = new BrasaEF1(carro.g), lanterna = new LanternaEF1(carro.g);                                       // uma por carro que precise
//   const trilho = (t) => { const s = tel.corre(s0, t); return { s, d: 0, v: tel.em(s).v }; };                       // onde o carro está em t (e um pouco antes)
//   const graus = calorDoFreio((t) => trilho(t).v, inicio - 2, fim + 1);
//
// EM `limpar`, ANTES DE CADA TOMADA (é o que garante o "desligado")
//   spray.desligar(); faiscas.desligar(); asfalto.desligar(); brasa.por(0); lanterna.por(t, 0);
//
// NA CENA, A CADA SUBQUADRO, depois de posicionar carro e câmera (vCam = direção da pista * velocidade do carro seguido)
//   spray.por(t, [{ trilho, forca: 1, id: 0 }], { chao: d, cam: cam.position, vCam, chuva: 1 });    // `id` fixo por carro; forca ~0,4 na câmera colada atrás dele
//   faiscas.por(t, trilho, { chao: d, vCam, rajadas: [9.4] });                                    // RARO: ver abaixo
//   brasa.por(graus(t), trilho(t).v);                                                              // só em freada
//   p.e.molhado = 1; asfalto.forca.value = 1; asfalto.luzes([lanterna.por(t, 1)], t);              // chuva
// UMA VEZ POR QUADRO:  lente.por(t, 0 a 1);          // só na câmera de perseguição, na chuva
// NO JSX, SOBRE O CANVAS:  <PlacarEF1 t={t} posicoes={[[0, 2], [12.3, 1]]} kmh={tel.em(trilho(t).s).kmh} />   // legenda no alto; o carro acima de y = 1340
//
// FAÍSCA É RARA E PRECIOSA: rajada de ~0,5 s, uma ou duas no vídeo INTEIRO, e só onde o F1 raspa de verdade (compressão, zebra em
// velocidade, topo de velocidade no fim da reta antes da freada; em Monza, o fim da reta). Nunca contínua, nunca de enfeite, nunca em toda
// passagem. A câmera tem de estar baixa e atrás ou de lado, senão guarde a rajada. Na chuva o normal é nenhuma; no máximo uma, com `chuva: true`.
//
// QUANDO USAR O RESTO: spray, asfalto e lente só com chuva (pneu intermediário ou de chuva); brasa só na freada forte. Custo com 8 amostras:
// o spray é o único que pesa. Nada de usar os riscos como "fluxo de ar": só água e faísca.
export { SprayEF1, type CarroNaAgua, type OpcoesSpray } from "./spray";
export { FaiscasEF1, forcaDaRajada, type Rajada } from "./faiscas";
export { BrasaEF1, calorDoFreio } from "./freio";
export { LanternaEF1, asfaltoMolhado, type LuzNoChao } from "./molhado";
export { LenteEF1 } from "./lente";
export { PlacarEF1, type PropsPlacar } from "./placar";
export type { Chao, Trilho } from "./riscos";
