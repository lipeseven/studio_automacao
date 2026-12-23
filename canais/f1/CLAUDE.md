# Explicando F1

O que vale para os dois formatos. Cada formato tem estilo de arte próprio, descrito em `horizontal/CLAUDE.md` e `vertical/CLAUDE.md`; um não usa o estilo do outro.

## Modelos 3D e Assetto Corsa: comuns aos dois formatos
Tudo que é modelo 3D ou veio do Assetto Corsa é um só para o vertical e o horizontal (a mesma pista, o mesmo carro). O que muda entre eles é o estilo (vertical: desenho animado; horizontal: realismo), aplicado no código de cada formato, nunca no modelo comum.

| Pasta | O que é |
|---|---|
| `comum/codigo3d/` | modelos feitos em código (carros, pilotos, circuitos, mapas, peças) |
| `comum/ferramentas/` | conversão do Assetto Corsa: `kn5_para_glb.py`, `pneus_do_carro.py` |
| `acervo/modelos3d/` | arquivos `.glb` de carros, pneus e pistas; `.fontes/` guarda os mods originais (só na máquina) |
