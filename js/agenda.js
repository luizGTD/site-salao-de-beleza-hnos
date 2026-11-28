/*
 * A agenda, sem tela: horários livres, preços, duração e a mensagem do WhatsApp.
 * Funciona no navegador (window.SEDA_AGENDA) e no Node (module.exports), para testar.
 */
(function (raiz) {
  'use strict';

  var DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  var DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

  function minutos(hhmm) { var p = String(hhmm).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function hhmm(min) { var h = Math.floor(min / 60), m = min % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
  function dois(n) { return (n < 10 ? '0' : '') + n; }

  // 'AAAA-MM-DD' <-> partes, sem fuso (a data é sempre a do salão)
  function chaveData(a, m, d) { return a + '-' + dois(m) + '-' + dois(d); }
  function partes(chave) { var p = chave.split('-'); return { a: +p[0], m: +p[1], d: +p[2] }; }
  function diaSemana(chave) { var p = partes(chave); return new Date(Date.UTC(p.a, p.m - 1, p.d)).getUTCDay(); }
  function somarDias(chave, n) {
    var p = partes(chave); var dt = new Date(Date.UTC(p.a, p.m - 1, p.d + n));
    return chaveData(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }

  // agora no fuso do salão: { data: 'AAAA-MM-DD', min: minutos desde 0h, dia: 0..6 }
  function agoraNoSalao(fuso, agora) {
    agora = agora || new Date();
    try {
      var f = new Intl.DateTimeFormat('en-CA', { timeZone: fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
      var o = {};
      f.formatToParts(agora).forEach(function (p) { o[p.type] = p.value; });
      var data = o.year + '-' + o.month + '-' + o.day;
      return { data: data, min: (+o.hour % 24) * 60 + (+o.minute), dia: diaSemana(data) };
    } catch (e) {
      var d = chaveData(agora.getFullYear(), agora.getMonth() + 1, agora.getDate());
      return { data: d, min: agora.getHours() * 60 + agora.getMinutes(), dia: agora.getDay() };
    }
  }

  function horarioDoDia(salao, chave) {
    var h = salao.horarios[diaSemana(chave)];
    if (!h || h.fechado) return null;
    return { abre: minutos(h.abre), fecha: minutos(h.fecha) };
  }

  function acharServico(salao, id) {
    for (var i = 0; i < salao.servicos.length; i++) if (salao.servicos[i].id === id) return salao.servicos[i];
    return null;
  }
  function acharPessoa(salao, id) {
    for (var i = 0; i < salao.equipe.length; i++) if (salao.equipe[i].id === id) return salao.equipe[i];
    return null;
  }
  function servicosDe(salao, ids) { return (ids || []).map(function (id) { return acharServico(salao, id); }).filter(Boolean); }

  function duracao(salao, ids) { return servicosDe(salao, ids).reduce(function (s, x) { return s + x.min; }, 0); }
  function total(salao, ids) {
    var lista = servicosDe(salao, ids);
    return {
      valor: lista.reduce(function (s, x) { return s + x.preco; }, 0),
      aPartir: lista.some(function (x) { return !!x.aPartir; })
    };
  }
  function categorias(salao, ids) {
    var c = [];
    servicosDe(salao, ids).forEach(function (s) { if (c.indexOf(s.cat) < 0) c.push(s.cat); });
    return c;
  }
  // a pessoa faz todas as categorias escolhidas?
  function pessoaAtende(pessoa, cats) { return cats.every(function (c) { return pessoa.cats.indexOf(c) >= 0; }); }

  // "ocupado" de mentira, mas estável: o mesmo dia e hora estão sempre ocupados
  function sorte(texto) {
    var h = 2166136261;
    for (var i = 0; i < texto.length; i++) { h ^= texto.charCodeAt(i); h = Math.imul(h, 16777619); }
    return ((h >>> 0) % 1000) / 1000;
  }

  /*
   * Os horários de um dia: [{ hora: 'HH:MM', livre: bool, motivo }]
   * Um horário só serve se o serviço inteiro couber antes de fechar.
   */
  function horarios(salao, chave, ids, prof, agora) {
    var h = horarioDoDia(salao, chave);
    if (!h) return [];
    var dur = Math.max(duracao(salao, ids), salao.intervaloMin);
    var passo = salao.intervaloMin;
    var hoje = agoraNoSalao(salao.fusoHorario, agora);
    var limite = chave === hoje.data ? hoje.min + salao.antecedenciaMin : -1;
    var lista = [];
    for (var m = h.abre; m + dur <= h.fecha; m += passo) {
      var livre = true, motivo = '';
      if (m < limite) { livre = false; motivo = 'já passou'; }
      // blocos ocupados: cada pedaço do serviço precisa estar livre
      // (a "equipe" tem mais gente, então tem menos horário ocupado)
      var chance = prof && prof !== 'equipe' ? 0.09 : 0.05;
      if (livre && sorte(chave + '|' + (prof || 'equipe') + '|início|' + m) < chance * 2.4) { livre = false; motivo = 'ocupado'; }
      for (var t = m; livre && t < m + dur; t += passo) {
        if (sorte(chave + '|' + (prof || 'equipe') + '|' + t) < chance) { livre = false; motivo = 'ocupado'; }
      }
      lista.push({ hora: hhmm(m), livre: livre, motivo: motivo });
    }
    return lista;
  }

  function diasDaAgenda(salao, agora) {
    var hoje = agoraNoSalao(salao.fusoHorario, agora);
    var dias = [];
    for (var i = 0; i < salao.diasNaAgenda; i++) {
      var chave = somarDias(hoje.data, i);
      var h = horarioDoDia(salao, chave);
      var aberto = !!h;
      // hoje, se já fechou (ou fecha em menos de uma antecedência), conta como fechado
      if (aberto && i === 0 && hoje.min + salao.antecedenciaMin + salao.intervaloMin > h.fecha) aberto = false;
      var p = partes(chave);
      dias.push({ chave: chave, dia: p.d, mes: p.m, semana: diaSemana(chave), aberto: aberto, hoje: i === 0, amanha: i === 1 });
    }
    return dias;
  }

  function reais(v) {
    var inteiro = Math.round(v * 100) % 100 === 0;
    return 'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: inteiro ? 0 : 2, maximumFractionDigits: 2 });
  }
  function textoDuracao(min) {
    if (!min) return '—';
    var h = Math.floor(min / 60), m = min % 60;
    if (!h) return m + ' min';
    return h + 'h' + (m ? dois(m) : '');
  }
  function textoData(chave, agora, fuso) {
    var p = partes(chave);
    var base = DIAS[diaSemana(chave)] + ', ' + p.d + ' de ' + MESES[p.m - 1];
    var hoje = agoraNoSalao(fuso || 'America/Sao_Paulo', agora).data;
    if (chave === hoje) return 'hoje, ' + base;
    if (chave === somarDias(hoje, 1)) return 'amanhã, ' + base;
    return base;
  }

  function mensagem(salao, pedido, agora) {
    var lista = servicosDe(salao, pedido.servicos);
    var t = total(salao, pedido.servicos);
    var pessoa = pedido.prof && pedido.prof !== 'equipe' ? acharPessoa(salao, pedido.prof) : null;
    var linhas = ['Olá, ' + salao.nome + '! Quero agendar um horário:', ''];
    lista.forEach(function (s) { linhas.push('• ' + s.nome + ' — ' + (s.aPartir ? 'a partir de ' : '') + reais(s.preco)); });
    linhas.push('');
    linhas.push('Com: ' + (pessoa ? pessoa.nome : 'quem estiver livre'));
    if (pedido.data) linhas.push('Dia: ' + textoData(pedido.data, agora, salao.fusoHorario) + (pedido.hora ? ', às ' + pedido.hora : ''));
    linhas.push('Duração: cerca de ' + textoDuracao(duracao(salao, pedido.servicos)));
    linhas.push('Total: ' + (t.aPartir ? 'a partir de ' : '') + reais(t.valor));
    if (pedido.obs && pedido.obs.trim()) { linhas.push(''); linhas.push('Obs.: ' + pedido.obs.trim()); }
    linhas.push('');
    linhas.push('Me chamo ' + (pedido.nome || '').trim() + '.');
    return linhas.join('\n');
  }

  function linkWhatsApp(salao, texto) {
    return 'https://wa.me/' + String(salao.whatsapp).replace(/\D/g, '') + '?text=' + encodeURIComponent(texto);
  }

  // o que ainda falta para confirmar (null = nada)
  function falta(pedido) {
    if (!pedido.servicos || !pedido.servicos.length) return 'Escolha pelo menos um serviço.';
    if (!pedido.data) return 'Escolha o dia.';
    if (!pedido.hora) return 'Escolha o horário.';
    if (!pedido.nome || pedido.nome.trim().length < 2) return 'Diga como podemos te chamar.';
    return null;
  }

  var api = {
    DIAS: DIAS, DIAS_CURTOS: DIAS_CURTOS, MESES: MESES,
    minutos: minutos, hhmm: hhmm, somarDias: somarDias, diaSemana: diaSemana,
    agoraNoSalao: agoraNoSalao, horarioDoDia: horarioDoDia,
    acharServico: acharServico, acharPessoa: acharPessoa, servicosDe: servicosDe,
    duracao: duracao, total: total, categorias: categorias, pessoaAtende: pessoaAtende,
    horarios: horarios, diasDaAgenda: diasDaAgenda,
    reais: reais, textoDuracao: textoDuracao, textoData: textoData,
    mensagem: mensagem, linkWhatsApp: linkWhatsApp, falta: falta
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  raiz.SEDA_AGENDA = api;
})(typeof window !== 'undefined' ? window : globalThis);
