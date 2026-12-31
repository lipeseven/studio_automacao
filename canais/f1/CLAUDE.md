# Explicando F1

O que vale para os dois formatos. Cada formato tem estilo de arte próprio, descrito em `horizontal/CLAUDE.md` e `vertical/CLAUDE.md`; um não usa o estilo do outro.

## Modelos 3D e Assetto Corsa: comuns aos dois formatos
Tudo que é modelo 3D ou veio do Assetto Corsa é um só para o vertical e o horizontal (a mesma pista, o mesmo carro). O que muda entre eles é o estilo (vertical: desenho animado; horizontal: realismo), aplicado no código de cada formato, nunca no modelo comum.
**O acervo guarda o original, e ele nunca é alterado, renomeado nem apagado:** vertical e horizontal usam os mesmos arquivos. O formato que precisar de outra pintura ou outra forma faz a cópia e adapta na pasta dele (`<formato>/dados/modelos3d/`), sem tocar no original.

| Pasta | O que é |
|---|---|
| `comum/codigo3d/` | modelos feitos em código (carros, pilotos, circuitos, mapas, peças) |
| `comum/ferramentas/` | conversão do Assetto Corsa: `kn5_para_glb.py`, `pneus_do_carro.py` |
| `acervo/modelos3d/` | originais (só na máquina): `bonecos/`, `capacetes/`, `carros/`, `pneus/`, `pistas/` (os mods em `pistas/<pista>/`). A Oficina não indexa as imagens daqui no Acervo |
