const db = require('../database/db');

exports.criar = async (req, res) => {
  try {
    const { nome, mensagem, delay_min, delay_max } = req.body;

    if (!nome || !mensagem || delay_min === undefined || delay_max === undefined) {
      return res.status(400).json({ error: 'Dados incompletos' });
    }

    const result = await db.query(
      'INSERT INTO campanhas (nome, mensagem, delay_min, delay_max) VALUES ($1, $2, $3, $4) RETURNING *',
      [nome, mensagem, delay_min, delay_max]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Erro ao criar campanha:', error);
    res.status(500).json({ error: 'Erro ao criar campanha' });
  }
};

exports.listar = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM campanhas ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Erro ao listar campanhas:', error);
    res.status(500).json({ error: 'Erro ao listar campanhas' });
  }
};

exports.disparar = async (req, res) => {
  try {
    const { id } = req.params;
    const { contatos_ids } = req.body;

    if (!contatos_ids || !Array.isArray(contatos_ids)) {
      return res.status(400).json({ error: 'Lista de contatos inválida' });
    }

    const campanha = await db.query('SELECT * FROM campanhas WHERE id = $1', [id]);
    
    if (campanha.rows.length === 0) {
      return res.status(404).json({ error: 'Campanha não encontrada' });
    }

    const { mensagem, delay_min, delay_max } = campanha.rows[0];

    let acumulado = 0;
    const envios = [];

    for (const contato_id of contatos_ids) {
      const contato = await db.query(
        'SELECT * FROM contatos WHERE id = $1',
        [contato_id]
      );

      if (contato.rows.length === 0) continue;

      const delay = Math.floor(Math.random() * (delay_max - delay_min + 1)) + delay_min;
      acumulado += delay;

      const agendadoPara = new Date(Date.now() + acumulado * 1000);

      const result = await db.query(
        `INSERT INTO fila_envio 
        (contato_id, telefone, mensagem, tipo, referencia_id, agendado_para) 
        VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [contato_id, contato.rows[0].telefone, mensagem, 'campanha', id, agendadoPara]
      );

      envios.push(result.rows[0]);
    }

    res.json({
      message: 'Campanha agendada com sucesso',
      total_envios: envios.length,
    });
  } catch (error) {
    console.error('Erro ao disparar campanha:', error);
    res.status(500).json({ error: 'Erro ao disparar campanha' });
  }
};
