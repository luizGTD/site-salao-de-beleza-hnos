/*
 * SEDA — o site: monta as seções a partir do config/salao.js, anima com GSAP + ScrollTrigger,
 * rola com Lenis, move a cena 3D (window.SEDA_3D) e cuida da agenda.
 * Sem GSAP ou com "reduzir movimento", tudo aparece parado, uma seção embaixo da outra.
 */
(function () {
  'use strict';

  var S = window.SALAO;
  var A = window.SEDA_AGENDA;
  var raiz = document.documentElement;
  var reduzir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gsap = window.gsap;
  var ST = window.ScrollTrigger;
  var animar = !!(gsap && ST) && !reduzir;
  var ehMovel = function () { return matchMedia('(max-width: 860px)').matches; };
  var cursorFino = matchMedia('(pointer: fine)').matches;

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  function el(tag, attrs, filhos) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'texto') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (filhos || []).forEach(function (f) { if (f) n.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return n;
  }
  function foto(url, w) { return url + '?w=' + w + '&q=80&auto=format&fit=crop'; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  if (!animar) raiz.classList.add('sem-animacao');

  // ================================================================ estado da cena 3D
  var CENAS = {
    inicio: { x: 1.5, y: -0.05, escala: 0.92, ruido: 1, cor: '#f1e4da', fita: 1, giro: 0 },
    atelie: { x: -2.5, y: 1.4, escala: 0.32, ruido: 1.25, cor: '#efd5c9', fita: 0.9, giro: 1.4 },
    especialidades: { x: 2.45, y: 1.25, escala: 0.34, ruido: 1, cor: '#ecd8c6', fita: 0.5, giro: 2.4 },
    servicos: { x: 2.6, y: -1.3, escala: 0.34, ruido: 0.9, cor: '#e9d3c3', fita: 0.35, giro: 3 },
    ritual: { x: -1.75, y: 0.05, escala: 0.78, ruido: 1, cor: '#f1e4da', fita: 1, giro: 3.6 },
    equipe: { x: -2.55, y: 1.25, escala: 0.38, ruido: 1.1, cor: '#efdcd0', fita: 0.6, giro: 4.4 },
    vozes: { x: 0, y: -0.15, escala: 0.82, ruido: 0.75, cor: '#f4eae2', fita: 0.55, giro: 5 },
    agenda: { x: -2.75, y: 1.4, escala: 0.28, ruido: 1, cor: '#ecd5c2', fita: 0.2, giro: 5.6 },
    visita: { x: 2.65, y: 1.25, escala: 0.34, ruido: 1, cor: '#efe0d4', fita: 0.4, giro: 6.2 },
    rodape: { x: 1.72, y: 0.66, escala: 0.29, ruido: 1.3, cor: '#d9b48c', fita: 1, giro: 7 }
  };
  var CENAS_MOVEL = {
    inicio: { x: 0, y: 0.72, escala: 0.62 },
    atelie: { x: 0.85, y: 1.72, escala: 0.2 },
    especialidades: { x: 0.7, y: 1.5, escala: 0.26 },
    servicos: { x: 0.75, y: 1.55, escala: 0.22 },
    ritual: { x: 0, y: 0.75, escala: 0.7 },
    equipe: { x: -0.75, y: 1.5, escala: 0.26 },
    vozes: { x: 0, y: 0.95, escala: 0.4 },
    agenda: { x: 0.8, y: 1.6, escala: 0.2 },
    visita: { x: 0.8, y: 1.5, escala: 0.24 },
    rodape: { x: 0.85, y: 1.45, escala: 0.22 }
  };
  // sem animação o ritual vira uma lista à esquerda: a pérola vai para a direita
  if (!animar) CENAS.ritual = Object.assign({}, CENAS.ritual, { x: 1.9, escala: 0.6 });
  var CORES_RITUAL = ['#f1e4da', '#e8c79d', '#e9b2a5', '#f7f0e9'];
  var cenaAtual = 'inicio';
  window.SEDA_3D = Object.assign({}, CENAS.inicio);
  function aplicarCena(nome, extra) {
    cenaAtual = nome;
    var base = Object.assign({}, CENAS[nome] || CENAS.inicio, ehMovel() ? CENAS_MOVEL[nome] : null, extra || null);
    window.SEDA_3D = base;
  }
  aplicarCena('inicio');

  // ================================================================ montagem a partir do config
  function catDe(id) { for (var i = 0; i < S.categorias.length; i++) if (S.categorias[i].id === id) return S.categorias[i]; return null; }
  function menorPreco(cat) { return Math.min.apply(null, S.servicos.filter(function (s) { return s.cat === cat; }).map(function (s) { return s.preco; })); }

  // especialidades
  var trilho = $('#trilho');
  S.categorias.forEach(function (c) {
    trilho.appendChild(el('article', { class: 'cartao', 'data-cursor': 'ver', 'data-cat': c.id }, [
      el('div', { class: 'cartao__caixa' }, [
        el('img', { src: foto(c.foto, 900), alt: c.alt, loading: 'lazy' }),
        el('span', { class: 'cartao__brilho' }),
        el('div', { class: 'cartao__texto' }, [
          el('span', { class: 'cartao__num', texto: c.romano }),
          el('h3', { html: esc(c.nome) }),
          el('p', { texto: c.frase }),
          el('span', { class: 'cartao__preco', texto: 'a partir de ' + A.reais(menorPreco(c.id)) })
        ])
      ]),
      el('a', { class: 'cartao__link', href: '#servicos', 'aria-label': 'Ver serviços de ' + c.nome, 'data-cat': c.id, 'data-cursor': 'ver' })
    ]));
  });

  // abas e lista de serviços
  var abas = $('#abas');
  var lista = $('#lista');
  var catAtiva = S.categorias[0].id;
  S.categorias.forEach(function (c, i) {
    abas.appendChild(el('button', {
      class: 'aba', role: 'tab', type: 'button', id: 'aba-' + c.id, 'aria-controls': 'lista',
      'aria-selected': i === 0 ? 'true' : 'false', tabindex: i === 0 ? '0' : '-1', 'data-cat': c.id,
      html: (i % 2 ? '<em>' + esc(c.nome) + '</em>' : esc(c.nome)) + '<sup></sup>'
    }));
  });

  function desenharLista(animado) {
    lista.innerHTML = '';
    lista.setAttribute('aria-labelledby', 'aba-' + catAtiva);
    S.servicos.filter(function (s) { return s.cat === catAtiva; }).forEach(function (s) {
      var escolhido = pedido.servicos.indexOf(s.id) >= 0;
      lista.appendChild(el('li', { class: 'item', 'data-id': s.id }, [
        el('h3', { texto: s.nome }),
        el('p', { class: 'item__desc', texto: s.desc }),
        el('span', { class: 'item__dur', texto: A.textoDuracao(s.min) }),
        el('p', { class: 'item__preco', html: (s.aPartir ? '<small>a partir de</small>' : '') + esc(A.reais(s.preco)) }),
        el('button', {
          class: 'mais', type: 'button', 'data-id': s.id, 'aria-pressed': escolhido ? 'true' : 'false',
          'aria-label': (escolhido ? 'Tirar ' : 'Adicionar ') + s.nome + ' da agenda', 'data-cursor': escolhido ? 'tirar' : 'adicionar'
        })
      ]));
    });
    if (animado && animar) {
      gsap.fromTo($$('.item', lista), { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.06, ease: 'expo.out' });
    }
  }

  function escolherAba(cat, foco) {
    catAtiva = cat;
    $$('.aba', abas).forEach(function (b) {
      var sim = b.dataset.cat === cat;
      b.setAttribute('aria-selected', sim ? 'true' : 'false');
      b.tabIndex = sim ? 0 : -1;
      if (sim && foco) b.focus();
    });
    desenharLista(true);
  }
  abas.addEventListener('click', function (e) {
    var b = e.target.closest('.aba');
    if (b) escolherAba(b.dataset.cat);
  });
  abas.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var ids = S.categorias.map(function (c) { return c.id; });
    var i = ids.indexOf(catAtiva) + (e.key === 'ArrowRight' ? 1 : -1);
    escolherAba(ids[(i + ids.length) % ids.length], true);
    e.preventDefault();
  });
  lista.addEventListener('click', function (e) {
    var b = e.target.closest('.mais');
    if (b) alternarServico(b.dataset.id);
  });

  // equipe
  var TONS = ['#ecd6c6', '#e6cdb3', '#ecc9c0', '#dfd5c4', '#e8d3cf'];
  var grade = $('#equipe-grade');
  S.equipe.forEach(function (p, i) {
    var ini = p.nome.split(' ').map(function (n) { return n[0]; }).join('');
    grade.appendChild(el('article', { class: 'pessoa', 'data-revelar': true, style: '--mono:' + TONS[i % TONS.length] }, [
      el('div', { class: 'pessoa__mono', 'aria-hidden': 'true', texto: ini }),
      el('div', { class: 'pessoa__txt' }, [
        el('h3', { texto: p.nome }),
        el('p', { class: 'pessoa__papel', texto: p.papel }),
        el('p', { class: 'pessoa__frase', texto: p.frase }),
        el('button', { class: 'pessoa__marcar', type: 'button', 'data-prof': p.id, texto: 'Agendar com ' + p.nome.split(' ')[0] })
      ])
    ]));
  });
  grade.addEventListener('click', function (e) {
    var b = e.target.closest('[data-prof]');
    if (!b) return;
    var p = A.acharPessoa(S, b.dataset.prof);
    var cats = A.categorias(S, pedido.servicos);
    if (!A.pessoaAtende(p, cats)) {
      avisar(p.nome.split(' ')[0] + ' não faz todos os serviços escolhidos. Troque os serviços ou deixe com a equipe.');
      return;
    }
    pedido.prof = p.id;
    salvar(); desenharAgenda();
    irPara('#agenda');
    avisar('Agenda com ' + p.nome.split(' ')[0] + '. Agora é só escolher dia e hora.');
  });

  // vozes
  var palco = $('#vozes-palco');
  var pontos = $('#vozes-pontos');
  var vozAtual = 0;
  S.vozes.forEach(function (v, i) {
    var palavras = v.texto.split(' ').map(function (p) { return '<span class="p">' + esc(p) + '</span>'; }).join(' ');
    palco.appendChild(el('figure', { class: 'voz', 'aria-hidden': i ? 'true' : 'false', style: i ? 'visibility:hidden' : '' }, [
      el('blockquote', { html: palavras }),
      el('figcaption', { texto: v.quem + ' · ' + v.onde })
    ]));
    pontos.appendChild(el('button', { type: 'button', role: 'tab', 'aria-selected': i ? 'false' : 'true', 'aria-label': 'Depoimento ' + (i + 1), 'data-i': i }));
  });
  function mostrarVoz(i) {
    if (i === vozAtual) return;
    var vozes = $$('.voz', palco);
    var sai = vozes[vozAtual], entra = vozes[i];
    vozAtual = i;
    $$('button', pontos).forEach(function (b, j) { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
    sai.setAttribute('aria-hidden', 'true'); entra.setAttribute('aria-hidden', 'false');
    if (animar) {
      gsap.to($$('.p, figcaption', sai), { opacity: 0, y: -20, duration: 0.5, stagger: 0.012, ease: 'power2.in', onComplete: function () { sai.style.visibility = 'hidden'; } });
      entra.style.visibility = '';
      gsap.fromTo($$('.p, figcaption', entra), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1, stagger: 0.025, ease: 'expo.out', delay: 0.45 });
    } else {
      sai.style.visibility = 'hidden'; entra.style.visibility = '';
    }
    document.dispatchEvent(new CustomEvent('seda:voz'));
  }
  pontos.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (b) { mostrarVoz(+b.dataset.i); reiniciarVozes(); }
  });
  var relogioVozes;
  function reiniciarVozes() {
    clearInterval(relogioVozes);
    relogioVozes = setInterval(function () { mostrarVoz((vozAtual + 1) % S.vozes.length); }, 6500);
  }
  reiniciarVozes();

  // horários de funcionamento
  function desenharHorarios() {
    var agora = A.agoraNoSalao(S.fusoHorario);
    var dl = $('#horarios');
    dl.innerHTML = '';
    [1, 2, 3, 4, 5, 6, 0].forEach(function (d) {
      var h = S.horarios[d];
      var nome = A.DIAS[d].charAt(0).toUpperCase() + A.DIAS[d].slice(1);
      dl.appendChild(el('div', { class: d === agora.dia ? 'hoje' : '' }, [
        el('dt', { texto: nome }),
        el('dd', { texto: h.fechado ? 'fechado' : h.abre + ' — ' + h.fecha })
      ]));
    });
    var hoje = S.horarios[agora.dia];
    var estado = $('#estado');
    var txt;
    if (!hoje.fechado && agora.min >= A.minutos(hoje.abre) && agora.min < A.minutos(hoje.fecha)) {
      estado.classList.add('aberto');
      txt = 'Aberto agora · fecha às ' + hoje.fecha;
    } else {
      estado.classList.remove('aberto');
      // próximo dia aberto
      for (var i = 0; i < 8; i++) {
        var d = (agora.dia + i) % 7, h = S.horarios[d];
        if (h.fechado) continue;
        if (i === 0 && agora.min >= A.minutos(h.abre)) continue;
        txt = 'Fechado agora · abre ' + (i === 0 ? 'hoje' : i === 1 ? 'amanhã' : A.DIAS[d]) + ' às ' + h.abre;
        break;
      }
    }
    $('span', estado).textContent = txt;
  }
  desenharHorarios();
  setInterval(desenharHorarios, 60000);

  $('#link-insta').href = 'https://www.instagram.com/' + S.instagram + '/';

  // ================================================================ agenda
  var CHAVE = 'seda:agenda';
  var pedido = { servicos: [], prof: 'equipe', data: null, hora: null, nome: '', obs: '' };
  try {
    var salvo = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if (salvo && typeof salvo === 'object') {
      pedido.servicos = (salvo.servicos || []).filter(function (id) { return A.acharServico(S, id); });
      pedido.prof = salvo.prof && (salvo.prof === 'equipe' || A.acharPessoa(S, salvo.prof)) ? salvo.prof : 'equipe';
      pedido.nome = typeof salvo.nome === 'string' ? salvo.nome : '';
      pedido.obs = typeof salvo.obs === 'string' ? salvo.obs : '';
      // dia e hora salvos só valem se ainda estiverem na agenda
      if (salvo.data && A.diasDaAgenda(S).some(function (d) { return d.chave === salvo.data && d.aberto; })) {
        pedido.data = salvo.data;
        pedido.hora = salvo.hora || null;
      }
    }
  } catch (e) { /* sem localStorage: segue com o pedido vazio */ }
  function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(pedido)); } catch (e) { /* ok */ } }

  var nomeInput = $('#nome');
  var obsInput = $('#obs');
  nomeInput.value = pedido.nome;
  obsInput.value = pedido.obs;
  nomeInput.addEventListener('input', function () { pedido.nome = nomeInput.value; salvar(); desenharResumo(); });
  obsInput.addEventListener('input', function () { pedido.obs = obsInput.value; salvar(); });

  function alternarServico(id) {
    var s = A.acharServico(S, id);
    if (!s) return;
    var i = pedido.servicos.indexOf(id);
    if (i >= 0) { pedido.servicos.splice(i, 1); avisar(s.nome + ' saiu da agenda'); }
    else { pedido.servicos.push(id); avisar(s.nome + ' na agenda · ' + A.reais(s.preco)); }
    var selo = $('#selo');
    selo.classList.remove('pulo'); void selo.offsetWidth; selo.classList.add('pulo');
    salvar();
    desenharAgenda();
    // a lista da seção de serviços
    $$('.mais', lista).forEach(function (b) {
      var sim = pedido.servicos.indexOf(b.dataset.id) >= 0;
      b.setAttribute('aria-pressed', sim ? 'true' : 'false');
      b.setAttribute('aria-label', (sim ? 'Tirar ' : 'Adicionar ') + A.acharServico(S, b.dataset.id).nome + ' da agenda');
      b.dataset.cursor = sim ? 'tirar' : 'adicionar';
    });
    document.dispatchEvent(new CustomEvent('seda:pulso'));
  }

  // atalho dentro da agenda
  var rapido = $('#rapido');
  S.categorias.forEach(function (c) {
    rapido.appendChild(el('p', { class: 'rapido__grupo', texto: c.nome }));
    S.servicos.filter(function (s) { return s.cat === c.id; }).forEach(function (s) {
      rapido.appendChild(el('button', { class: 'rapido__item', type: 'button', 'data-id': s.id, 'aria-pressed': 'false' }, [
        el('span', { texto: s.nome }), el('span', { texto: A.reais(s.preco) })
      ]));
    });
  });
  rapido.addEventListener('click', function (e) {
    var b = e.target.closest('.rapido__item');
    if (b) alternarServico(b.dataset.id);
  });
  $('#escolhidos').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tirar]');
    if (b) alternarServico(b.dataset.tirar);
  });
  $('#profs').addEventListener('click', function (e) {
    var b = e.target.closest('.opcao');
    if (!b || b.disabled) return;
    pedido.prof = b.dataset.prof;
    pedido.hora = null;
    salvar(); desenharAgenda();
  });
  $('#dias').addEventListener('click', function (e) {
    var b = e.target.closest('.dia');
    if (!b || b.disabled) return;
    pedido.data = b.dataset.data;
    pedido.hora = null;
    salvar(); desenharAgenda();
    if (animar) gsap.fromTo($$('.hora', $('#horas')), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.015, ease: 'power3.out' });
  });
  $('#horas').addEventListener('click', function (e) {
    var b = e.target.closest('.hora');
    if (!b || b.disabled) return;
    pedido.hora = b.dataset.hora;
    salvar(); desenharAgenda();
    if (!pedido.nome) nomeInput.focus({ preventScroll: true });
  });

  function desenharAgenda() {
    var cats = A.categorias(S, pedido.servicos);
    var lista_ = A.servicosDe(S, pedido.servicos);

    // 1. serviços
    var esc_ = $('#escolhidos');
    esc_.innerHTML = '';
    if (!lista_.length) esc_.appendChild(el('p', { class: 'vazio', texto: 'Nenhum serviço ainda — escolha na lista acima ou aqui embaixo.' }));
    lista_.forEach(function (s) {
      esc_.appendChild(el('span', { class: 'ficha' }, [
        el('span', { texto: s.nome }), el('small', { texto: A.textoDuracao(s.min) }),
        el('button', { type: 'button', 'data-tirar': s.id, 'aria-label': 'Tirar ' + s.nome, texto: '×' })
      ]));
    });
    $$('.rapido__item', rapido).forEach(function (b) { b.setAttribute('aria-pressed', pedido.servicos.indexOf(b.dataset.id) >= 0 ? 'true' : 'false'); });

    // 2. profissional
    var profs = $('#profs');
    if (pedido.prof !== 'equipe') {
      var atual = A.acharPessoa(S, pedido.prof);
      if (!atual || !A.pessoaAtende(atual, cats)) { pedido.prof = 'equipe'; pedido.hora = null; }
    }
    profs.innerHTML = '';
    profs.appendChild(el('button', { class: 'opcao', type: 'button', 'data-prof': 'equipe', 'aria-pressed': pedido.prof === 'equipe' ? 'true' : 'false' }, [
      el('b', { texto: 'Quem estiver livre' }), el('small', { texto: 'a gente organiza a melhor dupla' })
    ]));
    S.equipe.forEach(function (p) {
      var pode = A.pessoaAtende(p, cats);
      profs.appendChild(el('button', { class: 'opcao', type: 'button', 'data-prof': p.id, disabled: !pode, 'aria-pressed': pedido.prof === p.id ? 'true' : 'false', title: pode ? '' : 'Não faz todos os serviços escolhidos' }, [
        el('b', { texto: p.nome.split(' ')[0] }), el('small', { texto: p.papel })
      ]));
    });

    // 3. dias
    var dias = $('#dias');
    dias.innerHTML = '';
    A.diasDaAgenda(S).forEach(function (d) {
      dias.appendChild(el('button', {
        class: 'dia', type: 'button', 'data-data': d.chave, disabled: !d.aberto,
        'aria-pressed': pedido.data === d.chave ? 'true' : 'false',
        'aria-label': A.textoData(d.chave, null, S.fusoHorario) + (d.aberto ? '' : ', fechado')
      }, [
        el('small', { texto: d.hoje ? 'hoje' : d.amanha ? 'amanhã' : A.DIAS_CURTOS[d.semana] }),
        el('b', { texto: String(d.dia) }),
        el('small', { texto: A.MESES[d.mes - 1].slice(0, 3) })
      ]));
    });

    // 4. horários
    var horas = $('#horas');
    horas.innerHTML = '';
    if (!pedido.data) {
      horas.appendChild(el('p', { class: 'vazio', texto: 'Escolha um dia para ver os horários livres.' }));
    } else {
      var hs = A.horarios(S, pedido.data, pedido.servicos, pedido.prof);
      var livres = hs.filter(function (h) { return h.livre; });
      if (pedido.hora && !livres.some(function (h) { return h.hora === pedido.hora; })) pedido.hora = null;
      if (!livres.length) {
        horas.appendChild(el('p', { class: 'vazio', texto: 'Sem horário livre nesse dia para esse tempo de serviço. Tente outro dia ou outra profissional.' }));
      } else {
        var turno = '';
        hs.forEach(function (h) {
          var t = A.minutos(h.hora) < 720 ? 'manhã' : A.minutos(h.hora) < 1080 ? 'tarde' : 'noite';
          if (t !== turno) { turno = t; horas.appendChild(el('p', { class: 'horas__turno', texto: t })); }
          horas.appendChild(el('button', {
            class: 'hora', type: 'button', 'data-hora': h.hora, disabled: !h.livre,
            'aria-pressed': pedido.hora === h.hora ? 'true' : 'false',
            'aria-label': h.hora + (h.livre ? '' : ', ' + h.motivo), texto: h.hora
          }));
        });
      }
    }

    // etapas feitas
    $('#etapa-servicos').classList.toggle('feita', lista_.length > 0);
    $('#etapa-prof').classList.toggle('feita', lista_.length > 0);
    $('#etapa-dia').classList.toggle('feita', !!pedido.data);
    $('#etapa-hora').classList.toggle('feita', !!pedido.hora);

    // contadores
    var n = pedido.servicos.length;
    var selo = $('#selo');
    selo.hidden = !n; selo.textContent = n;
    $$('.aba', abas).forEach(function (b) {
      var q = pedido.servicos.filter(function (id) { return A.acharServico(S, id).cat === b.dataset.cat; }).length;
      $('sup', b).textContent = q ? q : '';
    });
    desenharResumo();
  }

  function desenharResumo() {
    var lista_ = A.servicosDe(S, pedido.servicos);
    var ul = $('#resumo-lista');
    ul.innerHTML = '';
    if (!lista_.length) ul.appendChild(el('li', { class: 'vazio', texto: 'seus serviços aparecem aqui' }));
    lista_.forEach(function (s) {
      ul.appendChild(el('li', {}, [el('span', { texto: s.nome }), el('span', { texto: (s.aPartir ? 'a partir de ' : '') + A.reais(s.preco) })]));
    });
    var p = pedido.prof !== 'equipe' ? A.acharPessoa(S, pedido.prof) : null;
    $('#r-prof').textContent = p ? p.nome : 'quem estiver livre';
    $('#r-quando').textContent = pedido.data ? A.textoData(pedido.data, null, S.fusoHorario) + (pedido.hora ? ' · ' + pedido.hora : '') : '—';
    $('#r-dur').textContent = A.textoDuracao(A.duracao(S, pedido.servicos));
    var t = A.total(S, pedido.servicos);
    $('#r-total').textContent = (t.aPartir ? 'a partir de ' : '') + A.reais(t.valor);
    var falta = A.falta(pedido);
    $('#confirmar').disabled = !!falta;
    $('#falta').textContent = falta || 'Tudo certo. A mensagem já vai escrita.';

    var barra = $('#barra');
    var n = lista_.length;
    barra.hidden = !n;
    $('#barra-txt').textContent = n + (n === 1 ? ' serviço · ' : ' serviços · ') + A.reais(t.valor);
  }

  // confirmar
  var modal = $('#modal');
  $('#confirmar').addEventListener('click', function () {
    if (A.falta(pedido)) return;
    var msg = A.mensagem(S, pedido);
    if (!S.demo) { window.open(A.linkWhatsApp(S, msg), '_blank', 'noopener'); return; }
    $('#zap-msg').textContent = msg;
    if (typeof modal.showModal === 'function') {
      modal.showModal();
      if (lenis) lenis.stop();
    } else {
      avisar('Demonstração: a mensagem iria pronta para o WhatsApp do salão.');
    }
  });
  modal.addEventListener('click', function (e) {
    if (e.target === modal || e.target.closest('[data-fechar]')) modal.close();
  });
  modal.addEventListener('close', function () { if (lenis) lenis.start(); });
  $('#copiar').addEventListener('click', function () {
    var t = $('#zap-msg').textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { avisar('Mensagem copiada'); }, function () { avisar('Não deu para copiar'); });
  });

  // aviso rápido
  var avisoEl = $('#aviso'), avisoTempo;
  function avisar(t) {
    avisoEl.textContent = t;
    avisoEl.classList.add('ver');
    clearTimeout(avisoTempo);
    avisoTempo = setTimeout(function () { avisoEl.classList.remove('ver'); }, 2600);
  }

  desenharLista(false);
  desenharAgenda();
  escolherAba(catAtiva);

  // ================================================================ rolagem (Lenis)
  var lenis = null;
  if (window.Lenis && !reduzir) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95 });
    if (animar) {
      lenis.on('scroll', ST.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      (function laco(t) { lenis.raf(t); requestAnimationFrame(laco); })(0);
    }
    lenis.stop();
  }
  function irPara(alvo) {
    var n = typeof alvo === 'string' ? $(alvo) : alvo;
    if (!n) return;
    if (lenis) lenis.scrollTo(n, { offset: 0, duration: 1.6, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    else n.scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id.length < 2) return;
    var alvo = $(id);
    if (!alvo) return;
    e.preventDefault();
    if (a.dataset.cat) escolherAba(a.dataset.cat);
    fecharGaveta();
    irPara(alvo);
  });

  // ================================================================ topo e menu
  var topo = $('#topo');
  var ultimoY = 0;
  function aoRolar() {
    var y = window.scrollY;
    window.SEDA_ROLAGEM = y;
    topo.classList.toggle('com-fundo', y > 40);
    topo.classList.toggle('recolhido', y > 400 && y > ultimoY + 2 && !$('#gaveta:not([hidden])'));
    if (y < ultimoY - 2) topo.classList.remove('recolhido');
    ultimoY = y;
    var agenda = $('#agenda').getBoundingClientRect();
    $('#barra').classList.toggle('ver', y > window.innerHeight * 0.8 && !(agenda.top < window.innerHeight && agenda.bottom > 0));
  }
  window.addEventListener('scroll', aoRolar, { passive: true });

  var botaoMenu = $('#abrir-menu'), gaveta = $('#gaveta');
  function fecharGaveta() {
    if (gaveta.hidden) return;
    gaveta.hidden = true;
    botaoMenu.setAttribute('aria-expanded', 'false');
    if (lenis) lenis.start();
  }
  botaoMenu.addEventListener('click', function () {
    if (!gaveta.hidden) { fecharGaveta(); return; }
    gaveta.hidden = false;
    botaoMenu.setAttribute('aria-expanded', 'true');
    if (lenis) lenis.stop();
    if (animar) gsap.fromTo($$('a', gaveta), { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, stagger: 0.06, ease: 'expo.out' });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecharGaveta(); });

  // link ativo do menu
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        $$('[data-link]').forEach(function (a) { a.classList.toggle('ativo', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['atelie', 'servicos', 'ritual', 'equipe', 'visita'].forEach(function (id) { io.observe($('#' + id)); });
  }

  // ================================================================ cursor e botões magnéticos
  if (cursorFino && !reduzir) {
    raiz.classList.add('tem-cursor');
    var cursor = $('.cursor'), anel = $('.cursor__anel'), pontoC = $('.cursor__ponto'), rotulo = $('.cursor__rotulo');
    var cx = innerWidth / 2, cy = innerHeight / 2, ax = cx, ay = cy;
    window.addEventListener('pointermove', function (e) { cx = e.clientX; cy = e.clientY; }, { passive: true });
    (function seguir() {
      ax += (cx - ax) * 0.16; ay += (cy - ay) * 0.16;
      pontoC.style.transform = 'translate(' + cx + 'px,' + cy + 'px)';
      anel.style.transform = 'translate(' + ax + 'px,' + ay + 'px)';
      requestAnimationFrame(seguir);
    })();
    document.addEventListener('pointerover', function (e) {
      var r = e.target.closest('[data-cursor]');
      var l = e.target.closest('a, button, summary, [role="tab"]');
      cursor.classList.toggle('rotulado', !!r);
      cursor.classList.toggle('sobre', !!l && !r);
      if (r) rotulo.textContent = r.dataset.cursor;
    });
    document.addEventListener('pointerleave', function () { cursor.style.opacity = '0'; });
    document.addEventListener('pointerenter', function () { cursor.style.opacity = '1'; });

    $$('.magnetico').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * 0.3, y = (e.clientY - r.top - r.height / 2) * 0.4;
        if (animar) gsap.to(b, { x: x, y: y, duration: 0.6, ease: 'power3.out' });
      });
      b.addEventListener('pointerleave', function () { if (animar) gsap.to(b, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, .4)' }); });
    });

    // inclinação 3D dos cartões e da equipe
    function inclinar(seletor, alvoSel, forca) {
      document.addEventListener('pointermove', function (e) {
        var c = e.target.closest(seletor);
        $$(seletor).forEach(function (x) { if (x !== c && x._inclinado) { x._inclinado = false; (alvoSel ? $(alvoSel, x) : x).style.transform = ''; } });
        if (!c) return;
        var r = c.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        var alvo = alvoSel ? $(alvoSel, c) : c;
        c._inclinado = true;
        alvo.style.transform = 'rotateX(' + ((0.5 - py) * forca) + 'deg) rotateY(' + ((px - 0.5) * forca) + 'deg) translateZ(0)';
        c.style.setProperty('--bx', (px * 100) + '%');
        c.style.setProperty('--by', (py * 100) + '%');
      }, { passive: true });
    }
    inclinar('.cartao', '.cartao__caixa', 14);
    inclinar('.pessoa', null, 10);
  }

  // ================================================================ animações
  function abrirSite() {
    raiz.classList.remove('carregando');
    if (lenis) lenis.start();
    document.dispatchEvent(new CustomEvent('seda:comecar'));
    aoRolar();
  }

  if (!animar) {
    var ab = $('#abertura');
    ab.parentNode.removeChild(ab);
    $$('.heroi__titulo .linha > span').forEach(function (s) { s.style.transform = 'none'; });
    abrirSite();
    // sem GSAP: a cena 3D acompanha as seções por IntersectionObserver
    if ('IntersectionObserver' in window) {
      var ioc = new IntersectionObserver(function (ents) {
        ents.forEach(function (en) { if (en.isIntersecting) aplicarCena(en.target.dataset.cena); });
      }, { rootMargin: '-45% 0px -45% 0px' });
      $$('[data-cena]').forEach(function (s) { ioc.observe(s); });
    }
    // os números aparecem já no valor final
    $$('[data-contar]').forEach(function (n) { n.textContent = (+n.dataset.contar).toLocaleString('pt-BR', { minimumFractionDigits: +(n.dataset.casas || 0) }); });
    $('.mapa').classList.add('visivel');
    return;
  }

  gsap.registerPlugin(ST);

  // (o pin vem antes dos outros gatilhos: ele empurra tudo o que está abaixo)
  // ---------------------------------------------------------------- especialidades na horizontal
  var mm = gsap.matchMedia();
  mm.add('(min-width: 861px)', function () {
    var distancia = function () { return trilho.scrollWidth - window.innerWidth; };
    var tw = gsap.to(trilho, {
      x: function () { return -distancia(); }, ease: 'none',
      scrollTrigger: { trigger: '.especialidades', start: 'top top', end: function () { return '+=' + distancia(); }, pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 }
    });
    $$('.cartao', trilho).forEach(function (c, i) {
      gsap.fromTo($('img', c), { xPercent: -6 }, { xPercent: 6, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: tw, start: 'left right', end: 'right left', scrub: true } });
      gsap.from(c, { y: i % 2 ? -80 : 80, rotate: i % 2 ? -3 : 3, opacity: 0.4, ease: 'none', scrollTrigger: { trigger: c, containerAnimation: tw, start: 'left right', end: 'center center', scrub: true } });
    });
    gsap.from('.especialidades__intro > *', { opacity: 0, y: 40, stagger: 0.1, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.especialidades', start: 'top 70%' } });
  });

  // ---------------------------------------------------------------- abertura
  (function abertura() {
    var conta = { v: 0 };
    var pronto3D = !!window.SEDA_3D_PRONTO;
    document.addEventListener('seda:3d-pronto', function () { pronto3D = true; });
    var tl = gsap.timeline();
    tl.to('.abertura__marca span', { y: '0%', duration: 1.3, stagger: 0.09, ease: 'expo.out' }, 0.1)
      .to('.abertura__frase', { opacity: 1, duration: 1 }, 0.6)
      .to(conta, {
        v: 100, duration: 2.1, ease: 'power2.inOut',
        onUpdate: function () {
          $('#abertura-conta').textContent = Math.round(conta.v);
          $('#abertura-linha').style.transform = 'scaleX(' + (conta.v / 100) + ')';
        }
      }, 0.2);
    tl.eventCallback('onComplete', function esperar() {
      // espera a cena 3D (no máximo mais 2,5 s) e as fontes
      var limite = Date.now() + 2500;
      (function checar() {
        var fontes = !document.fonts || document.fonts.status === 'loaded';
        if ((pronto3D || raiz.classList.contains('sem-3d') || Date.now() > limite) && (fontes || Date.now() > limite)) sair();
        else setTimeout(checar, 80);
      })();
    });
    function sair() {
      var s = gsap.timeline({ onComplete: function () { var ab = $('#abertura'); if (ab) ab.remove(); } });
      s.to('.abertura__marca span', { y: '-105%', duration: 0.9, stagger: 0.05, ease: 'expo.in' }, 0)
        .to('.abertura__frase, .abertura__pe', { opacity: 0, duration: 0.5 }, 0)
        .to('#abertura', { clipPath: 'inset(0 0 100% 0)', duration: 1.2, ease: 'expo.inOut' }, 0.55)
        .add(abrirSite, 0.9)
        .to('.heroi__titulo .linha > span', { y: '0%', duration: 1.6, stagger: 0.12, ease: 'expo.out' }, 1.05)
        .fromTo('[data-entra]', { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 1.2, stagger: 0.08, ease: 'expo.out' }, 1.4);
    }
  })();

  // ---------------------------------------------------------------- cena por seção
  $$('[data-cena]').forEach(function (s) {
    ST.create({
      trigger: s, start: 'top 55%', end: 'bottom 45%',
      onToggle: function (self) { if (self.isActive && s.dataset.cena !== 'ritual') aplicarCena(s.dataset.cena); }
    });
  });
  // o herói "afunda" ao rolar
  gsap.to('.heroi__titulo', { yPercent: 18, opacity: 0.15, ease: 'none', scrollTrigger: { trigger: '.heroi', start: 'top top', end: 'bottom top', scrub: true } });

  // ---------------------------------------------------------------- revelações
  ST.batch('[data-revelar]', {
    start: 'top 90%',
    onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 1.3, stagger: 0.09, ease: 'expo.out', overwrite: true }); }
  });
  $$('[data-foto]').forEach(function (f) {
    gsap.fromTo(f, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', scrollTrigger: { trigger: f, start: 'top 85%' } });
    var img = $('img', f);
    gsap.fromTo(img, { yPercent: 0, scale: 1.15 }, { yPercent: +img.dataset.parallax || -10, scale: 1, ease: 'none', scrollTrigger: { trigger: f, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  $$('[data-contar]').forEach(function (n) {
    var alvo = +n.dataset.contar, casas = +(n.dataset.casas || 0), o = { v: 0 };
    ST.create({
      trigger: n, start: 'top 90%', once: true,
      onEnter: function () {
        gsap.to(o, { v: alvo, duration: 2, ease: 'power3.out', onUpdate: function () { n.textContent = o.v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }); } });
      }
    });
  });
  ST.create({ trigger: '.mapa', start: 'top 80%', once: true, onEnter: function () { $('.mapa').classList.add('visivel'); } });

  // título do ateliê: as linhas sobem de dentro da máscara
  gsap.to('#atelie-titulo .linha > span', {
    y: '0%', duration: 1.5, stagger: 0.12, ease: 'expo.out',
    scrollTrigger: { trigger: '#atelie-titulo', start: 'top 85%' }
  });

  // ---------------------------------------------------------------- faixa infinita
  (function faixa() {
    var t = $('#faixa');
    t.innerHTML += t.innerHTML;
    var x = 0, largura = t.scrollWidth / 2;
    window.addEventListener('resize', function () { largura = t.scrollWidth / 2; });
    gsap.ticker.add(function (tempo, dt) {
      var vel = lenis ? lenis.velocity : 0;
      x -= (0.045 * dt) + vel * 0.35;
      if (x <= -largura) x += largura;
      if (x > 0) x -= largura;
      t.style.transform = 'translate3d(' + x + 'px,0,0) skewX(' + Math.max(-8, Math.min(8, -vel * 0.4)) + 'deg)';
    });
  })();

  // ---------------------------------------------------------------- ritual
  (function ritual() {
    var passos = $$('.passo');
    var romanos = $('.ritual__romanos');
    var spans = $$('span', romanos);
    passos.forEach(function (p) {
      var h = $('h3', p);
      h.innerHTML = h.textContent.split('').map(function (c) { return '<span class="c">' + esc(c) + '</span>'; }).join('');
    });
    gsap.set(passos, { autoAlpha: 0 });
    var atual = -1;
    function mostrar(i) {
      if (i === atual) return;
      var antes = atual;
      atual = i;
      if (antes >= 0) {
        var sai = passos[antes];
        gsap.to($$('.c', sai), { yPercent: -100, opacity: 0, duration: 0.5, stagger: 0.02, ease: 'power3.in', overwrite: true });
        gsap.to($('p', sai), { opacity: 0, y: -16, duration: 0.4, overwrite: true });
        gsap.to(sai, { autoAlpha: 0, delay: 0.5, duration: 0.01 });
      }
      var entra = passos[i];
      gsap.set(entra, { autoAlpha: 1 });
      gsap.fromTo($$('.c', entra), { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 1.1, stagger: 0.035, ease: 'expo.out', delay: antes >= 0 ? 0.35 : 0, overwrite: true });
      gsap.fromTo($('p', entra), { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1, ease: 'expo.out', delay: antes >= 0 ? 0.55 : 0.2, overwrite: true });
      gsap.to(spans, { yPercent: -100 * i, duration: 1.2, ease: 'expo.inOut' });
      if (cenaAtual === 'ritual') aplicarCena('ritual', { cor: CORES_RITUAL[i], giro: 3.6 + i * 1.3, ruido: 0.9 + i * 0.25 });
    }
    ST.create({
      trigger: '.ritual', start: 'top top', end: 'bottom bottom',
      onUpdate: function (self) {
        var i = Math.min(passos.length - 1, Math.floor(self.progress * passos.length));
        $('#ritual-barra').style.transform = 'scaleX(' + self.progress + ')';
        mostrar(i);
      }
    });
    ST.create({
      trigger: '.ritual', start: 'top 55%', end: 'bottom 45%',
      onToggle: function (self) {
        raiz.classList.toggle('escuro', self.isActive);
        if (self.isActive) aplicarCena('ritual', { cor: CORES_RITUAL[Math.max(0, atual)], giro: 3.6 + Math.max(0, atual) * 1.3 });
      }
    });
    mostrar(0);
  })();

  // ---------------------------------------------------------------- rodapé
  ST.create({
    trigger: '.rodape', start: 'top 60%', end: 'bottom top',
    onToggle: function (self) { raiz.classList.toggle('escuro', self.isActive); }
  });
  gsap.from('.rodape__marca span', {
    yPercent: 100, duration: 1.6, stagger: 0.08, ease: 'expo.out',
    scrollTrigger: { trigger: '.rodape__marca', start: 'top 92%' }
  });

  // pulso da pérola dá um "respiro" no título
  document.addEventListener('seda:pulso', function () {
    if (cenaAtual === 'inicio') gsap.fromTo('.heroi__titulo em', { letterSpacing: '0.04em' }, { letterSpacing: '-0.035em', duration: 1.4, ease: 'elastic.out(1, .5)' });
  });

  ST.sort();
  window.addEventListener('load', function () { ST.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
})();
