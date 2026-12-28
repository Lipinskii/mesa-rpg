# Mesa de RPG

App de mesa para D&D 5e (regras de 2014): fichas, campanhas, combate, animais e monstros.
Ele informa e ajuda a lembrar, mas quem joga é o jogador.

## Rodar no computador

```
npm install
npx convex dev   # um terminal: o servidor e o banco de desenvolvimento
npm run dev      # outro terminal: o site
```

## Conferir

```
npm test
npm run lint
npm run build
```

## Colocar no ar

`git push` na branch principal publica o site e o servidor pela Cloudflare.

Quando algo em `convex/dados` mudar, rode também, depois que a publicação terminar:

```
npx convex run catalogo:semear --prod
```

## Onde fica cada coisa

- `src/telas`: as telas, separadas por assunto (ficha, criação, combate, criaturas).
- `convex/*.ts`: o servidor. `schema.ts` descreve o banco.
- `convex/regras`: as contas das regras, usadas pela tela e pelo servidor.
- `convex/dados`: o catálogo pronto (classes, magias, itens, criaturas).
- `public`: a logo e o que o celular usa para instalar o app.

O material das regras gratuitas (SRD 5.1) está creditado na página Créditos do app.
