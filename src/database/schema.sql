-- Tabela de contatos
CREATE TABLE IF NOT EXISTS contatos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    telefone VARCHAR(20) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de campanhas simples
CREATE TABLE IF NOT EXISTS campanhas (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    mensagem TEXT NOT NULL,
    delay_min INTEGER NOT NULL,
    delay_max INTEGER NOT NULL,
    status VARCHAR(50) DEFAULT 'ativa',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de fluxos
CREATE TABLE IF NOT EXISTS fluxos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    descricao TEXT,
    status VARCHAR(50) DEFAULT 'ativo',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela de etapas do fluxo
CREATE TABLE IF NOT EXISTS fluxo_etapas (
    id SERIAL PRIMARY KEY,
    fluxo_id INTEGER REFERENCES fluxos(id) ON DELETE CASCADE,
    ordem INTEGER NOT NULL,
    mensagem TEXT NOT NULL,
    delay_minutos INTEGER NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(fluxo_id, ordem)
);

-- Tabela de execução de fluxo por contato
CREATE TABLE IF NOT EXISTS execucao_fluxo (
    id SERIAL PRIMARY KEY,
    fluxo_id INTEGER REFERENCES fluxos(id) ON DELETE CASCADE,
    contato_id INTEGER REFERENCES contatos(id) ON DELETE CASCADE,
    etapa_atual INTEGER DEFAULT 1,
    status VARCHAR(50) DEFAULT 'em_andamento',
    proxima_execucao TIMESTAMP,
    iniciado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    finalizado_em TIMESTAMP,
    UNIQUE(fluxo_id, contato_id)
);

-- Tabela de fila de envio
CREATE TABLE IF NOT EXISTS fila_envio (
    id SERIAL PRIMARY KEY,
    contato_id INTEGER REFERENCES contatos(id) ON DELETE CASCADE,
    telefone VARCHAR(20) NOT NULL,
    mensagem TEXT NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    referencia_id INTEGER,
    execucao_fluxo_id INTEGER REFERENCES execucao_fluxo(id) ON DELETE CASCADE,
    status VARCHAR(50) DEFAULT 'pendente',
    agendado_para TIMESTAMP NOT NULL,
    enviado_em TIMESTAMP,
    erro TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Índices para performance
CREATE INDEX idx_fila_status_agendado ON fila_envio(status, agendado_para);
CREATE INDEX idx_execucao_status_proxima ON execucao_fluxo(status, proxima_execucao);
CREATE INDEX idx_contatos_telefone ON contatos(telefone);
