const db = require('../database/db');

exports.criar = async (req, res) => {
  try {
    const { nome, descricao, etapas } = req.body;

    if (!nome || !etapas || !Array.isArray(etapas) || etapas.length === 0) {
      return res.status(400).json({ error: 'Dados incompletos' });
    }

    const fluxoResult = await db.query(
      'INSERT INTO fluxos (nome, descricao) VALUES ($1, $2) RETURNING *',
      [nome, descricao || '']
    );

    const fluxo = fluxoResult.rows[0];

    for (let i = 0; i < etapas.length; i++) {
      const etapa = etapas[i];
      await db.query(
        'INSERT INTO fluxo_etapas (fluxo_id, ordem, mensagem, delay_minutos) VALUES ($1, $2, $3, $4)',
        [fluxo.id, i + 1, etapa.mensagem, etapa.delay_minutos]
      );
    }

    const etapasResult = await db.query(
      'SELECT * FROM fluxo_etapas WHERE fluxo_id = $1 ORDER BY ordem',
      [fluxo.id]
    );

    res.status(201).json({
      ...fluxo,
      etapas: etapasResult.rows,
    });
  } catch (error) {
    console.error('Erro ao criar fluxo:', error);
    res.status(500).json({ error: 'Erro ao criar fluxo' });
  }
};

exports.listar = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM fluxos ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Erro ao listar fluxos:', error);
    res.status(500).json({ error: 'Erro ao listar fluxos' });
  }
};

exports.detalhes = async (req, res) => {
  try {
    const { id } = req.params;

    const fluxo = await db.query('SELECT * FROM fluxos WHERE id = $1', [id]);
    
    if (fluxo.rows.length === 0) {
      return res.status(404).json({ error: 'Fluxo não encontrado' });
    }

    const etapas = await db.query(
      'SELECT * FROM fluxo_etapas WHERE fluxo_id = $1 ORDER BY ordem',
      [id]
    );

    res.json({
      ...fluxo.rows[0],
      etapas: etapas.rows,
    });
  } catch (error) {
    console.error('Erro ao buscar fluxo:', error);
    res.status(500).json({ error: 'Erro ao buscar fluxo' });
  }
};

exports.adicionarContatos = async (req, res) => {
  try {
    const { id } = req.params;
    const { contatos_ids } = req.body;

    if (!contatos_ids || !Array.isArray(contatos_ids)) {
      return res.status(400).json({ error: 'Lista de contatos inválida' });
    }

    const fluxo = await db.query('SELECT * FROM fluxos WHERE id = $1', [id]);
    
    if (fluxo.rows.length === 0) {
      return res.status(404).json({ error: 'Fluxo não encontrado' });
    }

    const etapas = await db.query(
      'SELECT * FROM fluxo_etapas WHERE fluxo_id = $1 ORDER BY ordem',
      [id]
    );

    if (etapas.rows.length === 0) {
      return res.status(400).json({ error: 'Fluxo sem etapas configuradas' });
    }

    let adicionados = 0;

    for (const contato_id of contatos_ids) {
      const contato = await db.query(
        'SELECT * FROM contatos WHERE id = $1',
        [contato_id]
      );

      if (contato.rows.length === 0) continue;

      const primeiraEtapa = etapas.rows[0];
      const proximaExecucao = new Date(Date.now() + primeiraEtapa.delay_minutos * 60 * 1000);

      try {
        const execucaoResult = await db.query(
          `INSERT INTO execucao_fluxo 
          (fluxo_id, contato_id, etapa_atual, proxima_execucao) 
          VALUES ($1, $2, $3, $4) 
          ON CONFLICT (fluxo_id, contato_id) DO NOTHING
          RETURNING *`,
          [id, contato_id, 1, proximaExecucao]
        );

        if (execucaoResult.rows.length > 0) {
          await db.query(
            `INSERT INTO fila_envio 
            (contato_id, telefone, mensagem, tipo, referencia_id, execucao_fluxo_id, agendado_para) 
            VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
              contato_id,
              contato.rows[0].telefone,
              primeiraEtapa.mensagem,
              'fluxo',
              id,
              execucaoResult.rows[0].id,
              proximaExecucao
            ]
          );

          adicionados++;
        }
      } catch (error) {
        console.error('Erro ao adicionar contato ao fluxo:', error);
      }
    }

    res.json({
      message: 'Contatos adicionados ao fluxo',
      total_adicionados: adicionados,
    });
  } catch (error) {
    console.error('Erro ao adicionar contatos ao fluxo:', error);
    res.status(500).json({ error: 'Erro ao adicionar contatos ao fluxo' });
  }
};
