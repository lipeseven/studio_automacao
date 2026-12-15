# app

- `servidor/`: servidor único (porta 4000, ou `PORT`). API em `/api` e o painel montado.
- `web/`: painel React + Vite.

Logo do canal: `canais/<nome>/logo.png` (ou svg, webp, jpg). Uma por formato: `canais/<nome>/<formato>/logo.png`. Sem logo, o cartão mostra as iniciais.

Uso normal: `npm run studio`. Mudou o painel: `npm run painel`. Desenvolvendo: `npm run painel:dev`, com o servidor ligado.
