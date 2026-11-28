/*
 * Servidor da Seda (Cloudflare Worker): serve o site e a API da agenda.
 *
 *   GET  /api/ocupados?data=AAAA-MM-DD  → { data, reservas: [{ prof, ini, fim }] }  (sem nomes)
 *   POST /api/reservas                  → segura o horário; { ok, id, prof } ou { erro } (409 se ocupado)
 *
 * As regras (grade do dia, quem atende o quê, validação) vêm do mesmo js/agenda.js do site,
 * então navegador e servidor nunca discordam sobre o que é um horário válido.
 */
import './ambiente.js';
import '../config/salao.js';
import '../js/agenda.js';

const S = globalThis.SALAO;
const A = globalThis.SEDA_AGENDA;
const LIMITE_POR_HORA = 5; // reservas por conexão (IP) por hora

const json = (corpo, status = 200) =>
  new Response(JSON.stringify(corpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });

async function reservasDoDia(env, data) {
  const { results } = await env.DB.prepare(
    "SELECT prof, ini, fim FROM reservas WHERE data = ? AND status != 'cancelada'"
  ).bind(data).all();
  return results;
}

async function ocupados(url, env) {
  const data = url.searchParams.get('data') || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return json({ erro: 'dia inválido' }, 400);
  return json({ data, reservas: await reservasDoDia(env, data) });
}

async function reservar(req, env) {
  let corpo;
  try {
    corpo = await req.json();
  } catch {
    return json({ erro: 'pedido inválido' }, 400);
  }
  const v = A.validarPedido(S, corpo);
  if (v.erro) return json({ erro: v.erro }, 400);

  const ip = req.headers.get('cf-connecting-ip') || '';
  const { n } = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM reservas WHERE ip = ? AND criado_em > datetime('now', '-1 hour')"
  ).bind(ip).first();
  if (n >= LIMITE_POR_HORA) return json({ erro: 'muitas reservas seguidas' }, 429);

  // tenta cada profissional possível, na ordem; a primeira que estiver livre fica com o horário
  const reservas = await reservasDoDia(env, corpo.data);
  for (const prof of A.candidatos(S, v.servicos, v.prof)) {
    if (!A.pessoaLivre(S, corpo.data, prof, v.ini, v.fim, reservas)) continue;
    // INSERT condicional: o SQLite do D1 executa um comando por vez, então duas pessoas
    // no mesmo horário nunca entram juntas; a segunda não insere nada (changes = 0).
    const r = await env.DB.prepare(
      `INSERT INTO reservas (data, ini, fim, prof, servicos, nome, obs, ip)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8
       WHERE NOT EXISTS (
         SELECT 1 FROM reservas
         WHERE data = ?1 AND prof = ?4 AND status != 'cancelada' AND ini < ?3 AND fim > ?2
       )`
    ).bind(corpo.data, v.ini, v.fim, prof, v.servicos.join(','), v.nome, v.obs, ip).run();
    if (r.meta.changes === 1) return json({ ok: true, id: r.meta.last_row_id, prof });
  }
  return json({ erro: 'ocupado' }, 409);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      if (url.pathname === '/api/ocupados' && req.method === 'GET') return await ocupados(url, env);
      if (url.pathname === '/api/reservas' && req.method === 'POST') return await reservar(req, env);
      if (url.pathname.startsWith('/api/')) return json({ erro: 'não encontrado' }, 404);
    } catch (e) {
      console.error(e);
      return json({ erro: 'falha no servidor' }, 500);
    }
    return env.ASSETS.fetch(req);
  }
};
