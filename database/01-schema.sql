-- 01-schema.sql
-- Criação da estrutura relacional do Marketplace Universitário (UFOPA)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS alunos (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  cpf VARCHAR(14) NOT NULL UNIQUE,
  email VARCHAR(160) NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  curso VARCHAR(100) NOT NULL,
  campus VARCHAR(100) NOT NULL,
  foto_perfil_url TEXT,
  dias_universidade TEXT[] NOT NULL DEFAULT '{}',
  horario_aula VARCHAR(80),
  verificado BOOLEAN NOT NULL DEFAULT TRUE,
  aceite_termos BOOLEAN NOT NULL DEFAULT FALSE,
  aceite_termos_em TIMESTAMP,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categorias (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(80) NOT NULL UNIQUE,
  slug VARCHAR(80) NOT NULL UNIQUE,
  descricao TEXT,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS anuncios (
  id SERIAL PRIMARY KEY,
  aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  categoria_id INTEGER NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
  titulo VARCHAR(140) NOT NULL,
  descricao TEXT NOT NULL,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('venda', 'doacao')),
  valor NUMERIC(10, 2) NOT NULL DEFAULT 0.00 CHECK (valor >= 0),
  curso VARCHAR(100) NOT NULL,
  campus VARCHAR(100) NOT NULL,
  local_entrega VARCHAR(160) NOT NULL,
  dias_disponiveis TEXT[] NOT NULL DEFAULT '{}',
  horario_disponivel VARCHAR(80) NOT NULL,
  midias TEXT[] NOT NULL DEFAULT '{}',
  formas_pagamento TEXT[] NOT NULL DEFAULT ARRAY['pix', 'cartao', 'dinheiro'],
  aceita_parcelamento BOOLEAN NOT NULL DEFAULT FALSE,
  max_parcelas INTEGER NOT NULL DEFAULT 1 CHECK (max_parcelas BETWEEN 1 AND 12),
  parcelamento_com_juros BOOLEAN NOT NULL DEFAULT FALSE,
  taxa_juros_mensal NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (taxa_juros_mensal >= 0 AND taxa_juros_mensal <= 100),
  status VARCHAR(20) NOT NULL DEFAULT 'disponivel'
    CHECK (status IN ('disponivel', 'reservado', 'vendido')),
  criado_em TIMESTAMP NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS favoritos (
  id SERIAL PRIMARY KEY,
  aluno_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  anuncio_id INTEGER NOT NULL REFERENCES anuncios(id) ON DELETE CASCADE,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE (aluno_id, anuncio_id)
);

CREATE TABLE IF NOT EXISTS mensagens (
  id SERIAL PRIMARY KEY,
  anuncio_id INTEGER NOT NULL REFERENCES anuncios(id) ON DELETE CASCADE,
  remetente_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  destinatario_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE CASCADE,
  conteudo TEXT NOT NULL,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW(),
  respondido_em TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transacoes (
  id SERIAL PRIMARY KEY,
  anuncio_id INTEGER NOT NULL REFERENCES anuncios(id) ON DELETE RESTRICT,
  comprador_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE RESTRICT,
  vendedor_id INTEGER NOT NULL REFERENCES alunos(id) ON DELETE RESTRICT,
  forma_pagamento VARCHAR(20) NOT NULL
    CHECK (forma_pagamento IN ('pix', 'cartao', 'dinheiro')),
  tipo_cartao VARCHAR(10) CHECK (tipo_cartao IN ('debito', 'credito')),
  parcelas INTEGER NOT NULL DEFAULT 1 CHECK (parcelas BETWEEN 1 AND 12),
  valor NUMERIC(10, 2) NOT NULL CHECK (valor >= 0),
  codigo_qr VARCHAR(32) NOT NULL UNIQUE,
  status VARCHAR(25) NOT NULL
    CHECK (status IN ('aguardando_entrega', 'retido', 'liberado', 'cancelado')),
  prazo_combinacao TIMESTAMP NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  avaliacao_nota INTEGER CHECK (avaliacao_nota BETWEEN 1 AND 5),
  avaliacao_comentario TEXT,
  criado_em TIMESTAMP NOT NULL DEFAULT NOW(),
  liberado_em TIMESTAMP
);

-- Índices para filtros, ordenação e métricas
CREATE INDEX IF NOT EXISTS idx_anuncios_filtros ON anuncios (status, campus, curso, categoria_id, tipo);
CREATE INDEX IF NOT EXISTS idx_anuncios_dias ON anuncios USING GIN (dias_disponiveis);
CREATE INDEX IF NOT EXISTS idx_mensagens_anuncio ON mensagens (anuncio_id, criado_em);
CREATE INDEX IF NOT EXISTS idx_transacoes_vendedor ON transacoes (vendedor_id, status);
