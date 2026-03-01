const db = require('../database/db');
const csv = require('csv-parse');
const fs = require('fs');

exports.importarCSV = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Arquivo CSV não enviado' });
    }

    const contatos = [];
    const parser = fs
      .createReadStream(req.file.path)
      .pipe(csv.parse({ columns: true, skip_empty_lines: true }));

    for await (const record of parser) {
      if (record.nome && record.telefone) {
        contatos.push({
          nome: record.nome.trim(),
          telefone: record.telefone.replace(/\D/g, ''),
        });
      }
    }

    let importados = 0;
    let erros = 0;

    for (const contato of contatos) {
      try {
        await db.query(
          'INSERT INTO contatos (nome, telefone) VALUES ($1, $2) ON CONFLICT (telefone) DO NOTHING',
          [contato.nome, contato.telefone]
        );
        importados++;
      } catch (error) {
        erros++;
      }
    }

    fs.unlinkSync(req.file.path);

    res.json({
      message: 'Importação concluída',
      importados,
      erros,
      total: contatos.length,
    });
  } catch (error) {
    console.error('Erro ao importar CSV:', error);
    res.status(500).json({ error: 'Erro ao importar contatos' });
  }
};

exports.listar = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM contatos ORDER BY created_at DESC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Erro ao listar contatos:', error);
    res.status(500).json({ error: 'Erro ao listar contatos' });
  }
};

exports.criar = async (req, res) => {
  try {
    const { nome, telefone } = req.body;

    if (!nome || !telefone) {
      return res.status(400).json({ error: 'Nome e telefone são obrigatórios' });
    }

    const result = await db.query(
      'INSERT INTO contatos (nome, telefone) VALUES ($1, $2) RETURNING *',
      [nome, telefone.replace(/\D/g, '')]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error('Erro ao criar contato:', error);
    res.status(500).json({ error: 'Erro ao criar contato' });
  }
};
