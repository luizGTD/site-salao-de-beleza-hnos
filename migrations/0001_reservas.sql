-- Reservas feitas pelo site. Um horário fica ocupado enquanto a reserva não for cancelada.
CREATE TABLE IF NOT EXISTS reservas (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  data      TEXT    NOT NULL,              -- 'AAAA-MM-DD', no fuso do salão
  ini       INTEGER NOT NULL,              -- minutos desde 0h
  fim       INTEGER NOT NULL,
  prof      TEXT    NOT NULL,              -- quem vai atender (id da equipe)
  servicos  TEXT    NOT NULL,              -- ids separados por vírgula
  nome      TEXT    NOT NULL,
  obs       TEXT    NOT NULL DEFAULT '',
  ip        TEXT    NOT NULL DEFAULT '',   -- só para limitar abuso
  status    TEXT    NOT NULL DEFAULT 'pendente',  -- pendente | confirmada | cancelada
  criado_em TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS reservas_dia ON reservas (data, prof);
CREATE INDEX IF NOT EXISTS reservas_ip ON reservas (ip, criado_em);
