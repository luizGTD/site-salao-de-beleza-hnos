/*
 * CONFIGURAÇÃO DO SALÃO (salão de exemplo, fictício)
 * ---------------------------------------------------------------
 * Tudo o que muda de um cliente para outro mora aqui: nome, WhatsApp,
 * horários, serviços, preços e equipe. O site monta as seções a partir daqui.
 *
 * Formatos: horas 'HH:MM', preços em reais (220 ou 99.9), duração em minutos,
 * dias da semana 0 = domingo ... 6 = sábado.
 */
window.SALAO = {
  nome: 'Seda',
  descricao: 'ateliê de beleza',
  // demo: true = o botão de confirmar mostra a mensagem em vez de abrir o WhatsApp
  demo: true,
  whatsapp: '5511900000000',
  instagram: 'seda.atelie',
  endereco: 'Alameda das Magnólias, 140',
  bairro: 'Jardins — São Paulo/SP',
  fusoHorario: 'America/Sao_Paulo',
  desde: 2009,

  // dias[0] = domingo ... dias[6] = sábado
  horarios: [
    { fechado: true },
    { fechado: true },
    { abre: '09:00', fecha: '20:00' },
    { abre: '09:00', fecha: '20:00' },
    { abre: '09:00', fecha: '20:00' },
    { abre: '09:00', fecha: '21:00' },
    { abre: '08:00', fecha: '18:00' }
  ],
  intervaloMin: 30,        // de quanto em quanto tempo começa um horário
  antecedenciaMin: 60,     // marcar para hoje só a partir de 1 h depois de agora
  diasNaAgenda: 21,

  categorias: [
    {
      id: 'cabelo', nome: 'Cabelo', romano: 'I',
      frase: 'Corte, cor e forma — pensados para o seu rosto e a sua rotina.',
      foto: 'https://images.unsplash.com/photo-1560869713-7d0a29430803',
      alt: 'Cabeleireira modelando cachos com babyliss em cabelo castanho'
    },
    {
      id: 'unhas', nome: 'Unhas', romano: 'II',
      frase: 'Mãos e pés com acabamento de joalheria, sem pressa.',
      foto: 'https://images.unsplash.com/photo-1610992015762-45dca7fa3a85',
      alt: 'Mão com unhas curtas em esmalte rosado sobre tecido claro'
    },
    {
      id: 'pele', nome: 'Pele', romano: 'III',
      frase: 'Faciais que devolvem viço, com protocolos feitos para você.',
      foto: 'https://images.unsplash.com/photo-1761718209835-c8586b7dcac0',
      alt: 'Esteticista aplicando máscara facial com pincel'
    },
    {
      id: 'olhar', nome: 'Olhar', romano: 'IV',
      frase: 'Sobrancelhas e cílios desenhados na medida do seu traço.',
      foto: 'https://images.unsplash.com/photo-1581003250898-36050e78fcd3',
      alt: 'Design de sobrancelha com escovinha, em close'
    },
    {
      id: 'noivas', nome: 'Noivas', romano: 'V',
      frase: 'Do teste ao altar: cabelo, maquiagem e calma para o grande dia.',
      foto: 'https://images.unsplash.com/photo-1610653093036-884c3f867fe3',
      alt: 'Noiva com coque baixo e flores brancas no cabelo'
    }
  ],

  // aPartir: true = o preço final depende do comprimento ou da técnica
  servicos: [
    { id: 'corte', cat: 'cabelo', nome: 'Corte feminino', desc: 'Consulta, lavagem com massagem e finalização.', min: 60, preco: 220 },
    { id: 'escova', cat: 'cabelo', nome: 'Escova modelada', desc: 'Lisa, com movimento ou ondas soltas.', min: 45, preco: 120, aPartir: true },
    { id: 'raiz', cat: 'cabelo', nome: 'Coloração de raiz', desc: 'Cobertura de brancos com tonalização.', min: 90, preco: 280 },
    { id: 'mechas', cat: 'cabelo', nome: 'Mechas iluminadas', desc: 'Morena iluminada, babylights ou contorno.', min: 180, preco: 690, aPartir: true },
    { id: 'hidratacao', cat: 'cabelo', nome: 'Ritual de hidratação', desc: 'Diagnóstico do fio, máscara e vapor de ozônio.', min: 45, preco: 160 },
    { id: 'penteado', cat: 'cabelo', nome: 'Penteado', desc: 'Coques, tranças e semipresos para eventos.', min: 60, preco: 250 },

    { id: 'manicure', cat: 'unhas', nome: 'Manicure', desc: 'Cutilagem, formato e esmaltação tradicional.', min: 45, preco: 70 },
    { id: 'pedicure', cat: 'unhas', nome: 'Pedicure', desc: 'Escalda-pés, cutilagem e esmaltação.', min: 50, preco: 80 },
    { id: 'gel', cat: 'unhas', nome: 'Esmaltação em gel', desc: 'Brilho que dura até três semanas.', min: 60, preco: 140 },
    { id: 'spa-pes', cat: 'unhas', nome: 'Spa dos pés', desc: 'Esfoliação, máscara de argila e massagem.', min: 60, preco: 150 },
    { id: 'alongamento', cat: 'unhas', nome: 'Alongamento em gel', desc: 'Formato amendoado, quadrado ou bailarina.', min: 120, preco: 320 },

    { id: 'limpeza', cat: 'pele', nome: 'Limpeza de pele profunda', desc: 'Extração, peeling enzimático e máscara calmante.', min: 75, preco: 260 },
    { id: 'facial-seda', cat: 'pele', nome: 'Facial de seda', desc: 'Hidratação intensa, LED e massagem esculpida.', min: 60, preco: 320 },
    { id: 'peeling', cat: 'pele', nome: 'Peeling suave', desc: 'Renovação leve para manchas e textura.', min: 45, preco: 290 },
    { id: 'drenagem', cat: 'pele', nome: 'Drenagem facial', desc: 'Massagem que desincha e desenha o contorno.', min: 40, preco: 180 },

    { id: 'sobrancelha', cat: 'olhar', nome: 'Design de sobrancelha', desc: 'Mapeamento do rosto e pinça.', min: 30, preco: 90 },
    { id: 'henna', cat: 'olhar', nome: 'Design com henna', desc: 'Preenche falhas e define o traço.', min: 45, preco: 120 },
    { id: 'lash-lifting', cat: 'olhar', nome: 'Lash lifting', desc: 'Curvatura natural dos seus cílios por semanas.', min: 60, preco: 220 },
    { id: 'cilios', cat: 'olhar', nome: 'Extensão de cílios', desc: 'Fio a fio, efeito natural ou rímel.', min: 120, preco: 380 },

    { id: 'make', cat: 'noivas', nome: 'Maquiagem social', desc: 'Pele iluminada que dura a festa inteira.', min: 60, preco: 320 },
    { id: 'madrinha', cat: 'noivas', nome: 'Penteado de madrinha', desc: 'Penteado e acessório, alinhados à noiva.', min: 60, preco: 280 },
    { id: 'prova', cat: 'noivas', nome: 'Prova de noiva', desc: 'Teste de penteado e maquiagem, com fotos.', min: 120, preco: 650 },
    { id: 'dia-noiva', cat: 'noivas', nome: 'Dia da noiva', desc: 'Cabelo, maquiagem, unhas e espumante no ateliê.', min: 300, preco: 2400, aPartir: true }
  ],

  equipe: [
    { id: 'helena', nome: 'Helena Prado', papel: 'Direção criativa · corte', cats: ['cabelo', 'noivas'], frase: 'Corta pensando em como o cabelo vai estar daqui a um mês.' },
    { id: 'marina', nome: 'Marina Alves', papel: 'Colorista', cats: ['cabelo'], frase: 'Loiros que não amarelam e morenas que brilham.' },
    { id: 'beatriz', nome: 'Beatriz Lima', papel: 'Nail designer', cats: ['unhas'], frase: 'Cutilagem delicada e um acabamento que dura.' },
    { id: 'lia', nome: 'Lia Moraes', papel: 'Esteticista', cats: ['pele'], frase: 'Pele em primeiro lugar, maquiagem depois.' },
    { id: 'clara', nome: 'Clara Nunes', papel: 'Olhar · maquiagem', cats: ['olhar', 'noivas'], frase: 'Desenha sobrancelhas como quem desenha moldura.' }
  ],

  // depoimentos de exemplo (a Seda é fictícia)
  vozes: [
    { texto: 'Saí com o cabelo que eu pedia há anos e ninguém entendia. A Helena entendeu em cinco minutos.', quem: 'Ana C.', onde: 'Pinheiros' },
    { texto: 'Parece um spa, mas com hora marcada de verdade. Cheguei, fui atendida, nada de espera.', quem: 'Juliana M.', onde: 'Vila Madalena' },
    { texto: 'Fiz o dia da noiva aqui. Foi o momento mais calmo do meu casamento inteiro.', quem: 'Renata P.', onde: 'Moema' },
    { texto: 'O gel da Beatriz durou três semanas sem lascar. Virei cliente fixa.', quem: 'Camila R.', onde: 'Jardins' }
  ]
};
