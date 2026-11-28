# Seda: ateliê de beleza (demo de salão para o HNOS)

Site de demonstração de salão de beleza. A Seda é fictícia: nomes, preços, endereço e depoimentos são de exemplo. As fotos vêm do Unsplash.

## Rodar localmente

A cena 3D é um módulo ES, então o site precisa de um servidor (abrir o `index.html` direto como `file://` não funciona):

```
python -m http.server 5517
```

Depois abra http://localhost:5517/.

## Arquivos

| arquivo | o que faz |
|---|---|
| `config/salao.js` | tudo o que muda por cliente: nome, WhatsApp, horários, serviços, preços, equipe, depoimentos. Com `demo: true`, o botão mostra a mensagem em vez de abrir o WhatsApp |
| `js/agenda.js` | a lógica da agenda, sem tela: horários livres, duração, total e a mensagem do WhatsApp (também roda no Node) |
| `js/app.js` | monta as seções a partir do config, anima (GSAP + ScrollTrigger + Lenis), move a cena 3D e cuida da interface da agenda |
| `js/cena.js` | Three.js: pérola líquida iridescente, fita de seda, pérolas em órbita e pó dourado |
| `css/estilo.css` | Jost (títulos) + Manrope (texto); marfim, tinta e champanhe |
| `fotos/capa.jpg` | capa para a vitrine do HNOS |

## Colocar no hnos.pages.dev

1. Copie esta pasta inteira para `public/demos/salao/`.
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
