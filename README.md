# Seda: ateliê de beleza (demo de salão para o HNOS)

Site de demonstração de salão de beleza. A Seda é fictícia: nomes, preços, endereço e depoimentos são de exemplo. As fotos vêm do Unsplash.

## Rodar localmente

Só o site, sem reservas de verdade (a reserva fica no navegador):

```
python -m http.server 5517
```

Com a agenda ao vivo (servidor + banco simulados na sua máquina):

```
npx wrangler d1 migrations apply seda-agenda --local
npx wrangler dev --local
```

Depois abra o endereço que aparecer (http://localhost:5517/ ou http://localhost:8787/). Abrir o `index.html` direto como `file://` não funciona, porque a cena 3D é um módulo ES.

## Arquivos

| arquivo | o que faz |
|---|---|
| `config/salao.js` | tudo o que muda por cliente: nome, WhatsApp, horários, serviços, preços, equipe, depoimentos. Com `demo: true`, o botão mostra a mensagem em vez de abrir o WhatsApp |
| `js/agenda.js` | a lógica da agenda, sem tela: horários livres, quem atende, validação, total e a mensagem do WhatsApp. Usada pelo site e pelo servidor (também roda no Node) |
| `js/app.js` | monta as seções a partir do config, anima (GSAP + ScrollTrigger + Lenis), move a cena 3D e cuida da interface da agenda |
| `js/cena.js` | Three.js: pérola líquida iridescente, fita de seda, pérolas em órbita e pó dourado |
| `css/estilo.css` | Jost (títulos) + Manrope (texto); marfim, tinta e champanhe |
| `worker/index.js` | servidor (Cloudflare Worker): serve o site e a API da agenda |
| `migrations/` | a tabela `reservas` do banco (Cloudflare D1) |
| `fotos/capa.jpg` | capa para a vitrine do HNOS |

## Agenda ao vivo

Quando uma cliente confirma, o site reserva o horário no servidor antes de abrir o WhatsApp. A partir daí, quem abrir a agenda vê esse horário ocupado. A agenda se atualiza sozinha a cada 30 segundos e quando a pessoa volta para a aba.

- `GET /api/ocupados?data=AAAA-MM-DD` devolve os horários reservados do dia, sem nomes.
- `POST /api/reservas` reserva. Se o horário já tiver sido pego, responde 409 e o site pede outro horário. Duas pessoas no mesmo horário ao mesmo tempo: só uma consegue.
- Em "Quem estiver livre", o servidor escolhe uma profissional livre que faça os serviços.
- Limite contra abuso: 5 reservas por hora por conexão.
- Sem servidor (por exemplo, a cópia estática dentro do hnos), a reserva fica só no navegador da pessoa.
- As reservas entram como `pendente`. Para liberar um horário, mude o `status` para `cancelada` no painel do D1 (ainda não há painel do salão).

## Publicar na Cloudflare

Na primeira vez, crie o banco e cole o `database_id` que aparecer em `wrangler.jsonc`:

```
npx wrangler d1 create seda-agenda
npx wrangler d1 migrations apply seda-agenda --remote
```

Depois, a cada atualização:

```
npx wrangler deploy
```

## Colocar no hnos.pages.dev

1. Copie esta pasta para `public/demos/salao/` (as pastas `worker/` e `migrations/` não são necessárias ali).
2. Em `config/nichos.js`, troque a entrada `salao` por:

```js
{
  chave: 'salao',
  nome: 'Salão de beleza',
  frase: 'Serviços, preços e o horário marcado sem troca de mensagens.',
  demo: 'public/demos/salao/index.html',
  marca: 'Seda',
  capa: 'public/demos/salao/fotos/capa.jpg',
  pronto: true,
},
```

Ali o site é só estático, então a reserva fica no navegador. Para a agenda ao vivo, o link da vitrine pode apontar para o endereço da Cloudflare.
